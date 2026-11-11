import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useRoll } from "@/hooks/use-roll";
import { isWinItem } from "@/lib/types";
import { LoadingPanel } from "@/components/States";
import { fmtLong, inRange, rangeFor, today, type RangeKey } from "@/lib/stats";
import { toMarkdown, toPlainText } from "@/lib/receipt-format";
import { Receipt } from "@/components/Receipt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/review")({
  head: () => ({
    meta: [
      { title: "Review — Receipts" },
      { name: "description", content: "Turn your logged wins into a printable receipt for your performance review." },
      { property: "og:title", content: "Review — Receipts" },
      { property: "og:description", content: "Turn your logged wins into a printable receipt for your performance review." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Review,
});

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "quarter", label: "This quarter" },
  { key: "6months", label: "Last 6 months" },
  { key: "year", label: "This year" },
  { key: "custom", label: "Custom" },
];

function Review() {
  const roll = useRoll();
  const wins = roll.wins.filter(isWinItem);
  const [key, setKey] = useState<RangeKey>("quarter");
  const [custom, setCustom] = useState(() => rangeFor("quarter", new Date()));
  const ref = useRef<HTMLDivElement>(null);
  const range = key === "custom" ? custom : rangeFor(key, new Date());
  const selected = inRange(wins, range.from, range.to);
  const label = `${fmtLong(range.from)} – ${fmtLong(range.to)}`;

  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(`Copied as ${what}`); }
    catch { toast.error("Couldn't copy — your browser blocked it."); }
  };
  const download = async () => {
    if (!ref.current) return;
    const { toPng } = await import("html-to-image");
    const url = await toPng(ref.current, { pixelRatio: 2 });
    const a = document.createElement("a");
    a.href = url; a.download = `receipts-${range.from}-to-${range.to}.png`; a.click();
  };
  const btn = "font-mono uppercase text-xs tracking-wider";

  return (
    <div className="space-y-8">
      <header className="no-print">
        <p className="label-mono text-mint">Review time</p>
        <h1 className="font-headline mt-2 text-5xl sm:text-6xl">Print your receipts</h1>
      </header>
      <div className="no-print space-y-4">
        <div role="radiogroup" aria-label="Date range" className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <button key={r.key} role="radio" aria-checked={key === r.key} onClick={() => setKey(r.key)}
              className={cn("rounded-full border px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors",
                key === r.key ? "border-mint bg-mint/15 text-mint" : "border-border text-muted-foreground hover:text-foreground")}>
              {r.label}
            </button>
          ))}
        </div>
        {key === "custom" && (
          <div className="flex flex-wrap gap-3">
            <label className="label-mono text-muted-foreground space-y-1">From
              <Input type="date" value={custom.from} max={custom.to} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, from: e.target.value }))} className="font-mono" />
            </label>
            <label className="label-mono text-muted-foreground space-y-1">To
              <Input type="date" value={custom.to} min={custom.from} max={today()} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, to: e.target.value }))} className="font-mono" />
            </label>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className={btn} onClick={() => copy(toMarkdown(selected, label), "Markdown")}>Copy as Markdown</Button>
          <Button variant="outline" className={btn} onClick={() => copy(toPlainText(selected, label), "plain text")}>Copy as plain text</Button>
          <Button variant="outline" className={btn} onClick={download}>Download PNG</Button>
          <Button className={btn} onClick={() => window.print()}>Print</Button>
        </div>
      </div>
      {roll.status === "demo" && <p className="no-print label-mono text-muted-foreground">Demo receipt from sample data — sign in to print your own.</p>}
      {roll.status === "loading" ? <LoadingPanel /> : <Receipt ref={ref} wins={selected} rangeLabel={label} />}
    </div>
  );
}
