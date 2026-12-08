import { createFileRoute } from "@tanstack/react-router";
import { PageHead } from "@/components/Paper";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Receipts" },
      { name: "description", content: "Why Receipts exists, how it works, and how tabs and privacy work." },
      { property: "og:title", content: "About — Receipts" },
      { property: "og:description", content: "Why Receipts exists, how it works, and how tabs and privacy work." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const SECTIONS = [
  ["Why", "Review season arrives and suddenly you can't remember what you did in March. Receipts is a tiny habit that fixes that: write down the win when it happens."],
  ["How it works", "Press N, type what you did, tag it, size it. At review time, pick a date range and print your receipt — or copy it straight into your self-review."],
  ["Tabs", "Open a tab with a few colleagues or friends. Each week, the items you choose to share print on one receipt, and people can stamp them: NICE, PAID ✓, STEAL THIS or SAME."],
  ["Privacy", "Your items are stored in your account and are private by default. Only items you mark 'Share to my tabs' are visible, and only to people in your tabs. No public profiles, no follower counts."],
  ["Who made it", "I'm Leah, a software engineer at IBM in Dublin. I built Receipts during SheBuilds, Lovable's learning programme, because I'd just started a new job and knew I'd forget half of what I did by review time. It's also an experiment in a quieter kind of social app: small circles, nothing to perform. More of my work is at leahweldon.com."],
];

function About() {
  return (
    <div className="mx-auto max-w-[600px] space-y-8">
      <PageHead>Keep the <em>receipts.</em></PageHead>
      {SECTIONS.map(([h, p]) => (
        <section key={h}>
          <h2 className="label-mono text-muted-foreground">{h}</h2>
          <p className="mt-2 text-[15px]">{p}</p>
        </section>
      ))}
    </div>
  );
}
