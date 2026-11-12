import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { myTabsQuery, tabQuery, tabWeekQuery } from "@/lib/wins-api";
import { weekBucket } from "@/lib/week";
import { tabSubtotal } from "@/lib/receipt-format";
import { ddmm } from "./Diary";
import { Perf, ReceiptLine, Stars } from "./Paper";

/** Compact white receipt of the user's first tab, current week. */
export function TabPreview({ uid }: { uid: string }) {
  const tabs = useQuery({ ...myTabsQuery(uid), enabled: !!uid });
  const first = tabs.data?.[0];
  const t = useQuery({ ...tabQuery(first?.id ?? ""), enabled: !!first });
  const wk = weekBucket(new Date(), new Date());
  const members = t.data?.members ?? [];
  const w = useQuery({ ...tabWeekQuery(first?.id ?? "", members.map((m) => m.id), wk.from, wk.to), enabled: !!t.data });
  if (!tabs.data) return null;
  if (!first) return (
    <div className="panel p-5">
      <p className="label-mono text-muted-foreground">Tabs</p>
      <p className="mt-2 text-[13px]">Share a weekly receipt with a small circle.</p>
      <Link to="/tabs" className="mt-3 inline-block text-[13px] font-medium hover:text-red">Open a tab →</Link>
    </div>
  );
  const wins = w.data?.wins ?? [];
  const people = new Set(wins.map((x) => x.userId)).size;
  const name = (id?: string) => members.find((m) => m.id === id)?.display_name ?? "";
  return (
    <div>
      <div className="zigzag px-5 py-6">
        <p className="text-center text-[12px] font-semibold tracking-[0.08em] break-words">TAB: {first.name.toUpperCase()}</p>
        <p className="label-mono mt-1 text-center text-muted-foreground">Week {wk.week} · {ddmm(wk.from)} – {ddmm(wk.to)}</p>
        <Perf className="my-4" />
        {!w.data ? <p className="label-mono animate-pulse text-center">Printing…</p>
          : wins.length === 0 ? <p className="label-mono text-center text-muted-foreground">No items this week</p>
          : <ul className="space-y-1.5">{wins.slice(0, 5).map((x) => (
              <li key={x.id}><ReceiptLine title={<><span className="text-muted-foreground">{name(x.userId).split(" ")[0]} · </span>{x.title}</>} right={<Stars n={x.size} />} /></li>
            ))}</ul>}
        <Perf className="my-4" />
        <p className="flex justify-between text-[11px] font-semibold tracking-[0.08em]"><span>SUBTOTAL</span><span>{tabSubtotal(wins.length, people)}</span></p>
      </div>
      <Link to="/tab/$id" params={{ id: first.id }} className="mt-3 inline-block text-[13px] font-medium hover:text-red">Open tab →</Link>
    </div>
  );
}
