import { Link } from "@tanstack/react-router";
import type { Win } from "@/lib/types";
import { biggestTag, currentStreak, quarterStart, toISO } from "@/lib/stats";
import { ActivityDots } from "./Halftone";

export function StatsCard({ wins }: { wins: Win[] }) {
  const now = new Date();
  const q = Math.floor(now.getMonth() / 3) + 1;
  const quarter = wins.filter((w) => w.date >= toISO(quarterStart(now))).length;
  const big = biggestTag(wins);
  const streak = currentStreak(wins, now);
  const items: [string, React.ReactNode][] = [
    [`Items Q${q}`, quarter],
    ["Streak", <>{streak}<span className="text-base text-muted-foreground"> wk</span></>],
    ["Top tag", <span className="serif-accent">{big ?? "—"}</span>],
    ["13 weeks", <ActivityDots wins={wins} />],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Stats">
      {items.map(([k, v]) => (
        <div key={k} className="panel flex flex-col-reverse justify-end gap-2 p-4">
          <dd className="font-headline text-[32px] leading-none">{v}</dd>
          <dt className="label-mono text-muted-foreground">{k}</dt>
        </div>
      ))}
      <Link to="/year" className="label-mono col-span-2 justify-self-end text-muted-foreground hover:text-red md:col-span-4">Your year in review →</Link>
    </dl>
  );
}
