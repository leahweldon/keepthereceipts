# Write my review with AI

## What you'll get
On the Review page, next to the existing buttons:
- A format switch with three pills: **STAR bullets**, **CV bullets** and **Promo case**. Promo case is a single paragraph.
- A **Draft with AI** pill button, with "3 of 10 drafts left today" in small grey text under it.
- After you click it, a receipt-printing animation appears under the receipt: a narrow white strip that grows line by line.
- The draft then streams into a white card under the receipt, with **Copy** and **Regenerate** buttons.
- When you've used all 10 drafts for the day, the button turns off and a note says: "That's 10 drafts for today. Fresh ones tomorrow."
- Other problems get plain messages:
  - "The AI is busy, try again in a minute."
  - "AI credits have run out for this workspace."
  - "Couldn't write a draft. Try again."
- Signed out (demo): the button reads "Sign in to draft with AI".

## Rules the AI follows
- It writes in first person, plainly and specifically, with British/Irish spelling.
- It never uses hype words such as "passionate", "spearheaded" or "leveraged".
- It never invents numbers or outcomes. Where a figure would help but you didn't give one, it writes "[add number]".
- Refunds appear as growth or learning points only in Promo case. In the other two formats they're left out.
- It only sees your own items, read on the server for the chosen dates. Items marked "To try" are never included, and your browser never sends any item text.

## One change from the brief
This app's setup doesn't use separate "edge functions". The same job runs as a server endpoint inside the app, with exactly the same checks: it signs you in from your session, reads your own items itself, keeps the daily count, and calls Lovable AI with the default model.

## Technical details

**Table `ai_usage`** (migration)
```text
user_id uuid not null, day date not null, count int not null default 0,
primary key (user_id, day)
```
- Read access (SELECT) is granted to `authenticated`. Full access (ALL) is granted to `service_role`.
- Row-level security is on, with a single policy, "read own": `FOR SELECT TO authenticated USING (user_id = auth.uid())`.
- There are no INSERT, UPDATE or DELETE policies, so signed-in users can't write to it.
- New SECURITY DEFINER function `use_ai_draft(_user uuid, _limit int) returns int`:
  - It does an atomic upsert-and-increment for today in Europe/Dublin time.
  - It returns the new count, or -1 when the limit is already reached.
  - EXECUTE is revoked from public, anon and authenticated, and granted to `service_role` only.
  - The `_user` value is always the server-verified id, never a value from the browser.

**Server endpoint** `src/routes/api/review-draft.ts` (TanStack server route, POST, streaming)
1. Read the `Authorization: Bearer` token and verify it with `supabase.auth.getUser(token)`. Without a valid user it returns 401.
2. Validate the body with zod: `{ from, to, format }` only.
   - `from` and `to` must be ISO dates with `from <= to`.
   - `format` must be one of `star`, `cv` or `promo`.
   - Any other fields are rejected.
3. Load the wins with a client that uses the caller's token, so row-level security applies. The query takes `user_id = uid`, `kind in ('win','refund')` and the date range, ordered by date, capped at 200 items. If there are no items it returns 400 "No items in this range".
4. Call `use_ai_draft` through the admin client, loaded inside the handler. On -1 it returns 429 `{ code: "daily_limit" }`.
5. Build the prompt from the system rules above plus one format-specific instruction. Refunds are left out of the user message unless the format is Promo case.
6. Call Lovable AI through `@lovable.dev/ai-gateway` with the workspace default text model, streaming the Responses surface. The stream goes back to the browser as plain text chunks.
7. Map gateway errors to clear JSON before streaming starts:
   - Rate limit becomes 429 `{ code: "busy" }`.
   - Payment required (402) becomes 402 `{ code: "credits" }`.
   - Anything else becomes 500.
8. If the gateway call fails before streaming starts, the count stays used. That way a failed request can't be resent over and over to get past the daily limit.

**Remaining count:** `aiUsageQuery(uid)` in `src/lib/wins-api.ts` reads today's row directly under row-level security. Remaining is 10 minus count, and the query is refreshed after each draft.

**UI** (`src/routes/review.tsx` and new `src/components/AiDraft.tsx`)
- A `fetch` streaming reader with an AbortController, so leaving the page or regenerating stops the old draft.
- The output appears in a white card.
- The printing animation respects reduced motion.
- Copy uses the clipboard. Regenerate repeats the same from, to and format.

**Tests:**
- Prompt builder: refunds included only for Promo case, and `[add number]` present in the instruction.
- Request validation: extra fields rejected, `from > to` rejected.
- Limit constant equals 10.

**AGENTS.md:** add one rule saying AI drafting runs in one server route that reads item data on the server from the verified user, never from client text.
