import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useRoll } from "@/hooks/use-roll";
import { myStampsQuery } from "@/lib/wins-api";
import { yearStats } from "@/lib/yearStats";
import { isWinItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/States";
import { Perf } from "@/components/Paper";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/year")({
  head: () => ({
    meta: [
      { title: "Year in review — Receipts" },
      { name: "description", content: "Your year of work as one tall receipt: top tags, streaks, refunds and stamps." },
      { property: "og:title", content: "Year in review — Receipts" },
      { property: "og:description", content: "Your year of work as one tall receipt: top tags, streaks, refunds and stamps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: YearPage,
});

const OUT_W = 1080, OUT_H = 1920;

/** Receipt → 1080×1920 PNG blob, receipt centred on the page colour, fonts embedded. */
async function renderPng(node: HTMLElement): Promise<Blob> {
  const { toCanvas, getFontEmbedCSS } = await import("html-to-image");
  let fontEmbedCSS: string | undefined;
  try { fontEmbedCSS = await getFontEmbedCSS(node); } catch { /* fall back to default embedding */ }
  const scale = Math.min((OUT_W * 0.86) / node.offsetWidth, (OUT_H * 0.94) / node.offsetHeight);
  const shot = await toCanvas(node, { pixelRatio: scale, ...(fontEmbedCSS ? { fontEmbedCSS } : {}) });
  const c = document.createElement("canvas");
  c.width = OUT_W; c.height = OUT_H;
  const g = c.getContext("2d")!;
  g.fillStyle = getComputedStyle(document.body).backgroundColor || "#F7F5F2";
  g.fillRect(0, 0, OUT_W, OUT_H);
  g.drawImage(shot, (OUT_W - shot.width) / 2, (OUT_H - shot.height) / 2);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("PNG failed"))), "image/png"));
}

function Barcode({ seed }: { seed: string }) {
  const bars = useMemo(() => {
    let h = 7; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return Array.from({ length: 44 }, () => { h = (h * 1103515245 + 12345) >>> 0; return 1 + (h % 3); });
  }, [seed]);
  return (
    <div aria-hidden className="flex h-12 items-stretch justify-center gap-[2px]">
      {bars.map((w, i) => <span key={i} className="bg-foreground" style={{ width: w }} />)}
    </div>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (<div><p className="label-mono text-muted-foreground">{label}</p><div className="mt-1">{children}</div></div>);
}

function YearPage() {
  const roll = useRoll();
  const year = new Date().getFullYear();
  const uid = roll.status === "ready" ? roll.userId : null;
  const sharedIds = useMemo(() => roll.wins.filter((w) => isWinItem(w) && w.visibility === "shared" && w.date.startsWith(`${year}-`)).map((w) => w.id), [roll.wins, year]);
  const stamps = useQuery({ ...myStampsQuery(uid ?? "", sharedIds), enabled: !!uid && sharedIds.length > 0 });
  const s = useMemo(() => yearStats(roll.wins, year, stamps.data?.stamps.length ?? 0), [roll.wins, year, stamps.data]);
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const fileName = `receipts-${year}.png`;

  const download = async (blob?: Blob) => {
    const b = blob ?? await renderPng(ref.current!);
    const url = URL.createObjectURL(b);
    const a = document.createElement("a"); a.href = url; a.download = fileName; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const act = async (share: boolean) => {
    if (!ref.current || busy) return;
    setBusy(true);
    try {
      const blob = await renderPng(ref.current);
      const file = new File([blob], fileName, { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: `My ${year} in receipts` }); }
        catch (e) { if ((e as Error).name !== "AbortError") await download(blob); }
      } else await download(blob);
    } catch { toast.error("Couldn't make the image. Try again."); }
    finally { setBusy(false); }
  };

  if (roll.status === "loading") return <LoadingPanel />;

  return (
    <div className="mx-auto max-w-[420px] space-y-6">
      {roll.status === "demo" && <p className="label-mono text-center text-red">Demo · sample data · <Link to="/auth" search={{ redirect: "/year" }} className="underline">sign in</Link> for yours</p>}
      <div ref={ref} className="rounded-[14px] bg-sheet px-7 py-8 shadow-[var(--receipt-shadow)]">
        <header className="text-center font-mono text-[12px] font-semibold tracking-[0.12em]">RECEIPTS · YEAR IN REVIEW · {year}</header>
        <Perf />
        <Stat label="Total items"><p className="font-headline text-[56px] leading-none">{s.total}</p></Stat>
        <Perf />
        <Stat label="Top tags">
          {s.topTags.length ? (
            <ol className="space-y-1 font-mono text-[13px]">
              {s.topTags.map((t, i) => (
                <li key={t.tag} className="flex items-baseline gap-3"><span>{i + 1}. {t.tag.toUpperCase()}</span><span aria-hidden className="leader" /><span>×{t.count}</span></li>
              ))}
            </ol>
          ) : <p className="font-mono text-[13px]">—</p>}
        </Stat>
        <Perf />
        <div className="grid grid-cols-2 gap-5">
          <Stat label="Biggest month"><p className="serif-accent text-[26px] leading-tight">{s.biggestMonth?.month ?? "—"}</p>{s.biggestMonth && <p className="font-mono text-[12px] text-muted-foreground">{s.biggestMonth.count} items</p>}</Stat>
          <Stat label="Longest streak"><p className="font-headline text-[32px] leading-none">{s.longestStreak}<span className="text-base text-muted-foreground"> wk</span></p></Stat>
        </div>
        <Perf />
        <Stat label="Best refund">
          {s.bestRefund ? (<>
            <p className="font-mono text-[13px]">{s.bestRefund.title}</p>
            {s.bestRefund.learned && <p className="serif-accent mt-1 text-[18px] leading-snug">“{s.bestRefund.learned}”</p>}
          </>) : <p className="font-mono text-[13px] text-muted-foreground">No refunds. Bold.</p>}
        </Stat>
        <Perf />
        <div className="grid grid-cols-2 gap-5">
          <Stat label="Shared to tabs"><p className="font-headline text-[32px] leading-none">{s.shared}</p></Stat>
          <Stat label="Stamps received"><p className="font-headline text-[32px] leading-none">{s.stampsReceived}</p></Stat>
        </div>
        <Perf />
        <Stat label={`${year} · every day`}>
          <div role="img" aria-label={`Calendar of ${year}: ${s.total} items logged`} className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${s.calendar.length}, minmax(0, 1fr))` }}>
            {s.calendar.map((col, ci) => (
              <div key={ci} className="grid grid-rows-7 gap-[2px]">
                {col.map((d) => (
                  <span key={d.date} className={cn("aspect-square rounded-full",
                    !d.inYear ? "bg-transparent" : d.count ? (ci === s.busiestWeek ? "bg-coral" : "bg-foreground") : "bg-rule")} />
                ))}
              </div>
            ))}
          </div>
          {s.busiestWeek !== null && <p className="mt-2 font-mono text-[11px] text-muted-foreground"><span className="mr-1 inline-block size-2 rounded-full bg-coral align-middle" />busiest week</p>}
        </Stat>
        <Perf />
        <p className="text-center font-mono text-[11px] tracking-[0.12em]">THANK YOU FOR SHOPPING AT YOUR CAREER</p>
        <div className="mt-4"><Barcode seed={`${year}-${s.total}-${s.shared}`} /></div>
        <p className="mt-1 text-center font-mono text-[10px] tracking-[0.3em] text-muted-foreground">{year}{String(s.total).padStart(4, "0")}</p>
      </div>
      <div className="no-print flex justify-center gap-2">
        <Button onClick={() => void act(false)} disabled={busy}>{busy ? "Printing…" : "Download image"}</Button>
        <Button variant="outline" onClick={() => void act(true)} disabled={busy}>Share</Button>
      </div>
    </div>
  );
}
