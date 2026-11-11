# Receipts: small social layer (Tabs + Stamps)

Turns Receipts from browser-only into signed-in accounts on Lovable Cloud, with private-by-default items, small invite-only "tabs", and stamps. Same visual language as today; no new styles.

## Design
Keep the current accent and styles unchanged (restyle comes later). Stamps reuse the existing red token.

## What users get
- **Signed out:** home shows a read-only demo with sample receipts and a "START YOUR OWN ROLL" button. Sign in with email/password or Google.
- **First sign-in:** if this browser has local receipts, a prompt "Import n receipts from this browser" — imports them all as private, then clears the local copy. Can be dismissed.
- **Item sheet:** WIN / REFUND switch (refund relabels Impact as LEARNED and prints a rotated red REFUND stamp) and a "SHARE TO MY TABS" toggle, off by default, with muted mono text below: "Visible to everyone in your tabs."
- **Home:** unchanged stats (own items only), plus a small TO TRY section above the diary.
- **/tabs:** your tabs, OPEN A TAB (name -> invite link /join/<code> with copy), JOIN WITH CODE.
- **/join/<code>:** joins after sign-in, then goes to the tab.
- **/tab/<id>:** one receipt per week (Mon–Sun, your local time). Header "TAB: name · WEEK n", members' shared items grouped by person, refunds included, "SUBTOTAL: n ITEMS ACROSS m PEOPLE", "TAB CLOSES SUNDAY 23:59" or "CLOSED · PAID" for past weeks. Prev/next week arrows, member list, copy invite link.
- **Stamps:** on friends' items, toggle NICE / PAID ✓ / STEAL THIS / SAME; yours show as small rotated red stamps. No totals. Your own items show "stamped by names" in muted mono.
- **STEAL THIS** also copies only the title and tags privately into your roll as "TRY: title" (kind to_try); impact, who and link are not copied. Un-stamping does not delete the copy.
- Nav gains "Tabs" and a sign-in / account menu with sign-out.
- No public profiles, search, follower counts or comments.

## Data
- profiles(id = auth user, display_name, handle unique, created_at) — created automatically on sign-up.
- wins(id, user_id, date, title, impact, who, link, tags text[], size 1–5, kind win|refund|to_try, visibility private|shared default private, source_win_id null, created_at)
- tabs(id, name, invite_code unique 8 chars, created_by, created_at)
- tab_members(tab_id, user_id, joined_at, PK both)
- stamps(win_id, user_id, kind nice|paid|steal|same, created_at, PK all three)
- Check constraints for title length, size range, kinds. to_try items forced private.

## Helper functions (SECURITY DEFINER, fixed search_path)
create_tab, join_tab and steal_win take no user parameter; the acting user is always auth.uid() (reject if null).
- is_tab_member(_tab, _user) -> bool
- shares_a_tab(_a, _b) -> bool
- can_see_win(_win, _user) -> bool: owner, or (shared and shares_a_tab(owner, user))
- create_tab(name) -> tab: generates code, inserts tab + creator as member
- join_tab(code) -> tab_id: validates code, rejects if 20 members, idempotent
- steal_win(win_id): requires can_see_win, inserts 'steal' stamp + private to_try copy (title prefixed, tags only)
- tab_members_profiles(tab): display names of members (only for members)

## RLS policies (for review)
profiles
- SELECT: own row, or shares_a_tab(auth.uid(), id)
- UPDATE: own row only. No INSERT/DELETE from clients (trigger creates).

wins
- SELECT: user_id = auth.uid() OR (visibility = 'shared' AND kind <> 'to_try' AND shares_a_tab(auth.uid(), user_id))
- INSERT / UPDATE / DELETE: user_id = auth.uid() (UPDATE checks both USING and WITH CHECK)

tabs
- SELECT: is_tab_member(id, auth.uid())
- INSERT: none directly (via create_tab). UPDATE (rename): created_by = auth.uid(). DELETE: created_by = auth.uid().

tab_members
- SELECT: is_tab_member(tab_id, auth.uid())
- INSERT: none directly (via join_tab / create_tab)
- DELETE: user_id = auth.uid() (leave a tab)

stamps
- SELECT: can_see_win(win_id, auth.uid())
- INSERT: user_id = auth.uid() AND can_see_win(win_id, auth.uid()) AND win is not your own
- DELETE: user_id = auth.uid()

Grants: authenticated gets SELECT/INSERT/UPDATE/DELETE as above; anon gets nothing; service_role all. Function EXECUTE granted to authenticated only.

## Technical details
- Enable Lovable Cloud, email auth and Google sign-in.
- `src/lib/store.ts` stays as the local-only module for the demo and the import step; a new `src/lib/wins-api.ts` handles Cloud reads/writes with TanStack Query. Update AGENTS.md: rule changes from "frontend-only" to "Cloud is the source of truth; localStorage only for demo/import".
- Signed-in pages under `_authenticated/` (tabs, tab/$id); /join/$code is public and redirects through /auth with a return path.
- Pure `weekBucket(date, now)` in `src/lib/week.ts` (Monday start, local time, ISO week number, closed flag) with unit tests: Sunday 23:59 vs Monday 00:00, year boundary, week number, past/current.
- Tests also for: tab member cap logic message, to_try title prefix.
- Loading skeletons and error states styled as receipt panels.
