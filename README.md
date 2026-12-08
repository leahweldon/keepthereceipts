# Receipts

**Keep the receipts.** A small diary for your wins at work: log what you did in a few seconds, share some of it with a small circle of friends, and print the lot as a till receipt when review season comes round.

**Live:** [keepthereceipts.lovable.app](https://keepthereceipts.lovable.app)

![Receipts](public/og.png)

## About this project

I built Receipts during [SheBuilds: Learning Edition](https://lovable.dev), a week-long programme run by Lovable in November 2026 for women learning to build with AI. The point of the week was to work the way AI-assisted development is heading: describe and plan the product, let an AI agent (Lovable) write most of the code, and stay responsible for the decisions that matter.

So this repo is deliberately different from my other projects. The code is largely AI-generated. My work was the product and the judgement around it:

- **Product and scope:** the idea, the features, and what to cut to fit a fixed budget of 100 credits.
- **Data model and security:** private-by-default items, the rules for who can see what, and reviewing the row-level security policies before they were built. I sent one plan back because helper functions could have accepted a user ID from the client, and narrowed what "steal this" copies.
- **AI guardrails:** the AI feature loads data server-side only, is rate-limited, and is told never to invent numbers.
- **Design:** about a dozen directions before landing on this one, driven by references I collected.

For hand-written work, see [my other projects](https://leahweldon.com).

## Why

Review season arrives and you can't remember what you did in March. Keeping a brag document is standard advice, but nobody keeps one because a blank doc is a chore. Receipts makes logging a win quick enough to actually do, and makes looking back on them a bit of fun.

## What it does

- **Log a win in seconds.** Title, tags (shipped, fixed, led, mentored, learned, spoke, helped), a 1–5 size and an optional impact line. Or type it from anywhere with ⌘K: `shipped auth refactor #shipped !4 +share`.
- **Refunds.** Things that didn't work out get logged too, with what you learned.
- **Review mode.** Pick a date range and get your wins as a printable till receipt, as Markdown or plain text, or as a PNG.
- **AI drafts.** Turn a date range into STAR bullets, CV bullets or a promotion-case paragraph, or "sharpen" a single vague item into an impact statement. It never invents numbers; it leaves `[add number]` instead.
- **Tabs.** Small invite-only groups (up to 20 people). Each week, members' shared items print onto one shared receipt. Friends can stamp an item (NICE, PAID ✓, SAME, STEAL THIS); "steal this" copies the idea into your own to-try list. No likes, no follower counts, no public profiles.
- **Year in Receipts.** A Wrapped-style summary of your year as one tall receipt, downloadable as an image.
- **Installable.** Works as a home-screen app on phones, with a (toggleable) thermal-printer sound when you log something.

## How it's built

- **Frontend:** React, TypeScript, TanStack Router and Query, Tailwind. Halftone visuals are drawn on canvas.
- **Backend:** Lovable Cloud (Postgres, auth, edge functions). AI features call Lovable's AI gateway from an edge function.
- **Tests:** unit tests for the pure logic (command parser, streaks, week bucketing, year stats, weekly prompts).

### Privacy and security

- Every item is **private by default**. Sharing is per item and opt-in.
- **Row-level security on every table.** A friend can read your item only if it's marked shared *and* you're both members of at least one tab. Joining a tab, creating one and "stealing" an item all go through `SECURITY DEFINER` functions that take the user from `auth.uid()`, never from a parameter, so nobody can act as someone else.
- **"Steal this" copies only the title and tags**, never the impact, people or links, which may contain someone else's private context.
- **The AI never sees text from the browser.** The edge function receives only a date range and loads the signed-in user's own items server-side. Generations are limited to 10 per user per day.

## Status

v1. The core flows work end to end on the live site; the sharing rules have been reviewed but not yet tested at scale.

## Running it locally

```bash
npm install
npm run dev
npm test
```

The app expects a Supabase-compatible backend; set the environment variables listed in `.env` to point at your own project.

## Author

Leah Weldon · [leahweldon.com](https://leahweldon.com)
