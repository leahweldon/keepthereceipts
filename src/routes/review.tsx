import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useRoll } from "@/hooks/use-roll";
import { isWinItem } from "@/lib/types";
import { LoadingPanel } from "@/components/States";
import { fmtLong, inRange, rangeFor, today, type RangeKey } from "@/lib/stats";
import { toMarkdown, toPlainText } from "@/lib/receipt-format";
import { Receipt } from "@/components/Receipt";
import { AiDraftControls, AiDraftOutput, useAiDraft } from "@/components/AiDraft";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHead, Perf, TextToggle } from "@/components/Paper";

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
  validateSearch: (s: Record<string, unknown>): { range?: "year" } => (s["range"] === "year" ? { range: "year" } : {}),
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
  const { range: searchRange } = Route.useSearch();
  const [key, setKey] = useState<RangeKey>(searchRange === "year" ? "year" : "quarter");
  useEffect(() => { if (searchRange === "year") setKey("year"); }, [searchRange]);
  const [custom, setCustom] = useState(() => rangeFor("quarter", new Date()));
  const ref = useRef<HTMLDivElement>(null);
  const range = key === "custom" ? custom : rangeFor(key, new Date());
  const selected = inRange(wins, range.from, range.to);
  const ai = useAiDraft(roll.status === "demo" ? null : roll.userId ?? null, range.from, range.to);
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

  return (
    <div className="mx-auto max-w-[600px] space-y-6">
      <div className="no-print"><PageHead align="center">Print your <em>review.</em></PageHead></div>
      <div className="no-print space-y-4">
        <div role="radiogroup" aria-label="Date range" className="flex flex-wrap justify-center gap-1.5">
          {RANGES.map((r) => <TextToggle key={r.key} role="radio" on={key === r.key} onClick={() => setKey(r.key)}>{r.label}</TextToggle>)}
        </div>
        {key === "custom" && (
          <div className="flex flex-wrap justify-center gap-3">
            <label className="label-mono text-muted-foreground space-y-1">From
              <Input type="date" value={custom.from} max={custom.to} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, from: e.target.value }))} className="font-mono" />
            </label>
            <label className="label-mono text-muted-foreground space-y-1">To
              <Input type="date" value={custom.to} min={custom.from} max={today()} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, to: e.target.value }))} className="font-mono" />
            </label>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => copy(toMarkdown(selected, label), "Markdown")}>Copy as Markdown</Button>
          <Button variant="outline" onClick={() => copy(toPlainText(selected, label), "plain text")}>Copy as plain text</Button>
          <Button variant="outline" onClick={download}>Download PNG</Button>
          <Button onClick={() => window.print()}>Print</Button>
        </div>
        <AiDraftControls d={ai} />
      </div>
      {roll.status === "demo" && <p className="no-print label-mono text-center text-red">Demo receipt from sample data — sign in to print your own.</p>}
      {roll.status === "loading" ? <LoadingPanel /> : <Receipt ref={ref} wins={selected} rangeLabel={label} />}
      <AiDraftOutput d={ai} />
    </div>
  );
}
