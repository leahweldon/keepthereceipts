import type { Win } from "@/lib/types";
import { biggestTag, longestStreak, quarterStart, toISO, weekBuckets } from "@/lib/stats";

export function StatsCard({ wins }: { wins: Win[] }) {
  const now = new Date();
  const qFrom = toISO(quarterStart(now));
  const mFrom = toISO(new Date(now.getFullYear(), now.getMonth(), 1));
  const quarter = wins.filter((w) => w.date >= qFrom).length;
  const month = wins.filter((w) => w.date >= mFrom).length;
  const buckets = weekBuckets(wins, now);
  const max = Math.max(1, ...buckets.map((b) => b.count));
  const big = biggestTag(wins);
  const streak = longestStreak(wins);
  return (
    <section className="panel p-5" aria-labelledby="stats-h">
      <h2 id="stats-h" className="label-mono text-muted-foreground">This quarter</h2>
      <p className="mt-2 flex items-baseline gap-3">
        <span className="font-headline text-6xl">{quarter}</span>
        <span className="label-mono text-muted-foreground">receipts</span>
      </p>
      <div className="mt-4">
        <div className="flex gap-1" role="img" aria-label={`Last 13 weeks: ${buckets.map((b) => b.count).join(", ")} wins`}>
          {buckets.map((b, i) => (
            <span key={i} title={`Week of ${b.start.toLocaleDateString("en-GB")}: ${b.count}`}
              className="h-7 flex-1 rounded-sm border border-border"
              style={{ backgroundColor: b.count ? `color-mix(in oklab, var(--mint) ${20 + (b.count / max) * 80}%, transparent)` : undefined }} />
          ))}
        </div>
        <div className="mt-1 flex justify-between label-mono text-[0.6rem] text-muted-foreground"><span>13 wks ago</span><span>now</span></div>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
        {[["This month", String(month)], ["Biggest tag", big ?? "—"], ["Longest streak", `${streak} wk`]].map(([k, v]) => (
          <div key={k}>
            <dt className="label-mono text-[0.6rem] text-muted-foreground">{k}</dt>
            <dd className="mt-1 font-mono text-lg uppercase">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
