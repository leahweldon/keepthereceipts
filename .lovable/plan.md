# Receipts — win diary (frontend only)

No Cloud, auth, database or AI. All data in localStorage key `receipts.v1` (`{ version: 1, wins: [] }`). Built in one step.

## Screens
- **/ Home**: RECEIPTS hero with mono kicker + tagline; stats card (quarter count, 13-week chip strip shaded by wins, this month / biggest tag / longest weekly streak); glowing "Log a win" card (shortcut N); tag filter chips with counts (live filter); diary grouped by month, tiles with date, title, tag chips, 1–5 dots, click to edit; empty state with "Try it with sample data".
- **Log/Edit sheet**: dialog on desktop, bottom drawer on mobile. Title (autofocus, max 80), date (today), tag multi-select, size 1–5, impact, who, link. Cmd/Ctrl+Enter saves; delete with confirm.
- **/review**: range picker (quarter, 6 months, year, custom). Till receipt on paper with perforated edges, header, dashed separators, grouped by tag, sorted by size, dotted leaders + stars, totals and footer. Copy Markdown, Copy text, Download PNG, Print (print CSS shows receipt only).
- **/settings**: Export JSON, Import JSON (validate, then Merge or Replace), Load sample data (20 junior-engineer wins over 6 months), Clear all (confirm).
- **/about**: Why, How it works, Privacy, Who made it (placeholder copy).

## Style
Dark workbench: #0F1513 bg with faint 32px grid, surfaces #161E1B, borders #26302C, text #E4EBE7, muted #9AABA4, copper #D8935E accent, mint #7FD6A4. Tag colours as specified, always with text. Archivo 800 uppercase tight headlines, Archivo 400 body, IBM Plex Mono for labels/chips/numbers/buttons. 1px borders, 12px radius, mint glow only on Log card. Receipt: paper #F6F3EC, ink #1A1A1A. Visible focus rings, 360px-friendly, reduced-motion respected; chip light-up and slide-in for new wins only.

## Technical details
```text
src/
  lib/store.ts          load/save/import/export, schema validation, merge/replace, version
  lib/types.ts          Tag, Win, Store, TAGS + colour map
  lib/stats.ts          quarter/month counts, 13-week buckets, biggest tag, longest streak, range helpers
  lib/sample-data.ts    20 sample wins (built lazily, no module-scope randomness)
  lib/receipt-format.ts markdown + plain text output
  hooks/use-wins.ts     useSyncExternalStore over store (hydration-safe, cross-tab via storage event)
  components/
    SiteHeader.tsx      nav: Diary, Review, Settings, About
    Hero.tsx  StatsCard.tsx  WeekStrip.tsx  LogWinCard.tsx
    TagFilter.tsx  TagChip.tsx  SizeDots.tsx  Diary.tsx  WinTile.tsx  EmptyState.tsx
    WinSheet.tsx        Dialog (desktop) / Drawer (mobile via useIsMobile) + WinForm
    Receipt.tsx  RangePicker.tsx  ConfirmDialog.tsx
  routes/__root.tsx (fonts link, header, Toaster), index.tsx, review.tsx, settings.tsx, about.tsx
  styles.css            tokens in oklch, grid bg, receipt edges, print + reduced-motion rules
  test/stats.test.ts, store.test.ts  streak, week buckets, schema rejection, merge dedupe
```
- Add `html-to-image`; shadcn dialog/drawer/sonner as needed.
- Each route gets its own head() title/description/og tags.
- Store reads only on client (after hydration) to avoid mismatches.
