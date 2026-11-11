import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Receipts" },
      { name: "description", content: "Why Receipts exists, how it works, and why your data never leaves your browser." },
      { property: "og:title", content: "About — Receipts" },
      { property: "og:description", content: "Why Receipts exists, how it works, and why your data never leaves your browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const SECTIONS = [
  ["Why", "Review season arrives and suddenly you can't remember what you did in March. Receipts is a tiny habit that fixes that: write down the win when it happens."],
  ["How it works", "Press N, type what you did, tag it, size it. At review time, pick a date range and print your receipt — or copy it straight into your self-review."],
  ["Privacy", "Your data never leaves your browser. There's no account and no server; everything lives in local storage on this device. Export a backup from Settings."],
  ["Who made it", "Placeholder — add a few lines about who built Receipts and why."],
];

function About() {
  return (
    <div className="space-y-6">
      <header>
        <p className="label-mono text-mint">About</p>
        <h1 className="font-headline mt-2 text-5xl sm:text-6xl">Keep the receipts</h1>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map(([h, p]) => (
          <section key={h} className="panel p-5">
            <h2 className="font-headline text-2xl">{h}</h2>
            <p className="mt-2 text-muted-foreground">{p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
