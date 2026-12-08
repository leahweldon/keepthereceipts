<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Lovable Cloud is the source of truth for wins, tabs and stamps; all Cloud reads/writes go through `src/lib/wins-api.ts` — one place for row mapping and RLS-aware queries.
- `src/lib/store.ts` (localStorage) is only for the legacy browser roll that gets imported on first sign-in; components read the account roll via `useRoll()` (sample data when signed out).
- Auth state comes from `useAuth()` in `src/lib/auth-store.ts` (the single onAuthStateChange listener) so SSR renders a neutral loading state.
- Social actions (create/join tab, steal) run as SECURITY DEFINER RPCs that take the user only from auth.uid() — never trust a client-supplied user id.
- AI review drafting runs only in the server route src/routes/api/review-draft.ts: it verifies the bearer user, reads that user's items server-side and counts usage via a service-role-only RPC — never accept item text from the client.
- PWA: service worker comes only from vite-plugin-pwa (generateSW, static assets + network-first pages, no API/auth caching) and registers only via src/lib/pwa.ts, which refuses dev/preview/iframes — stale workers in preview break the editor.
- Home canvas sampling, drawing and browser lifecycles live in `src/lib/halftone.ts`; React wrappers start them in effects and dispose observers/frames, keeping SSR browser-safe.
