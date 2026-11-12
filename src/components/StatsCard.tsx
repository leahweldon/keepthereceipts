import type { Win } from "@/lib/types";
import { biggestTag, longestStreak, quarterStart, toISO } from "@/lib/stats";

export function StatsCard({ wins }: { wins: Win[] }) {
  const now = new Date();
  const q = Math.floor(now.getMonth() / 3) + 1;
  const quarter = wins.filter((w) => w.date >= toISO(quarterStart(now))).length;
  const big = biggestTag(wins);
  const streak = longestStreak(wins);
  const items: [string, React.ReactNode][] = [
    [`Subtotal Q${q}`, quarter],
    ["Streak", <>{streak}<span className="text-2xl"> wk</span></>],
    ["Top item", <span className="italic text-red">{big ?? "—"}</span>],
  ];
  return (
    <dl className="grid grid-cols-3 gap-4 text-center" aria-label="Stats">
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col-reverse items-center gap-1">
          <dt className="label-mono text-muted-foreground">{k}</dt>
          <dd className="font-serif text-[2.6rem] leading-none">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
