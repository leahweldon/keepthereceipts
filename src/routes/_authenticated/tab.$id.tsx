import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { tabQuery, tabWeekQuery, type Profile } from "@/lib/wins-api";
import { shiftWeek, weekBucket } from "@/lib/week";
import { copyInvite } from "@/lib/invite";
import type { Win } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ErrorPanel, LoadingPanel } from "@/components/States";
import { InkStamp, StampRow, StampedBy } from "@/components/Stamps";
import { Perf, ReceiptLine, Stars } from "@/components/Paper";
import { tabSubtotal } from "@/lib/receipt-format";
import { ddmm } from "@/components/Diary";

export const Route = createFileRoute("/_authenticated/tab/$id")({
  head: () => ({
    meta: [
      { title: "Weekly tab — Receipts" },
      { name: "description", content: "This week's shared receipt for your tab." },
      { property: "og:title", content: "Weekly tab — Receipts" },
      { property: "og:description", content: "This week's shared receipt for your tab." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TabPage,
});

function TabPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const uid = user?.id ?? "";
  const [from, setFrom] = useState(() => weekBucket(new Date(), new Date()).from);
  const wk = weekBucket(from, new Date());
  const t = useQuery(tabQuery(id));
  const members = t.data?.members ?? [];
  const w = useQuery({ ...tabWeekQuery(id, members.map((m) => m.id), wk.from, wk.to), enabled: !!t.data });

  if (t.isError) return <ErrorPanel message={t.error.message} onRetry={() => void t.refetch()} />;
  if (!t.data) return t.isSuccess ? <NotMember /> : <LoadingPanel />;
  const { tab } = t.data;

  const byPerson = members
    .map((m) => ({ person: m, wins: (w.data?.wins ?? []).filter((x) => x.userId === m.id) }))
    .filter((g) => g.wins.length);
  const total = byPerson.reduce((n, g) => n + g.wins.length, 0);

  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" className="label-mono hover:text-red" aria-label="Previous week" onClick={() => setFrom(shiftWeek(from, -1))}>← Prev</button>
        <Link to="/tabs" className="label-mono text-muted-foreground hover:text-red">All tabs</Link>
        <button type="button" className="label-mono hover:text-red disabled:opacity-30 disabled:hover:text-foreground" aria-label="Next week" disabled={wk.current} onClick={() => setFrom(shiftWeek(from, 1))}>Next →</button>
      </div>
      <div className="zigzag mt-4 px-6 sm:px-10">
        <header className="text-center">
          <p className="font-mono text-sm font-bold tracking-[0.06em] break-words">TAB: {tab.name.toUpperCase()}</p>
          <p className="label-mono mt-1 text-muted-foreground">Week {wk.week} · {ddmm(wk.from)} – {ddmm(wk.to)}</p>
        </header>
        <Perf />
        {w.isError ? <p className="label-mono text-center text-red">Paper jam — {w.error.message}</p>
          : !w.data ? <p className="label-mono animate-pulse text-center">Printing…</p>
          : byPerson.length === 0 ? <p className="label-mono text-center">No items this week</p>
          : byPerson.map((g) => <PersonBlock key={g.person.id} person={g.person} wins={g.wins} uid={uid} data={w.data} />)}
        <Perf />
        <div className="flex items-baseline gap-3 font-mono text-sm font-bold tracking-[0.06em]">
          <span>SUBTOTAL</span><span aria-hidden className="leader" /><span className="text-right">{tabSubtotal(total, byPerson.length)}</span>
        </div>
        <Perf />
        <div className="text-center">
          {wk.closed ? <InkStamp className="px-3 py-1 text-2xl">Closed · Paid</InkStamp> : <p className="label-mono text-muted-foreground">Tab closes Sunday 23:59</p>}
        </div>
      </div>
      <section className="mt-10" aria-labelledby="members-h">
        <h2 id="members-h" className="label-mono mb-2 text-muted-foreground">At this tab · {members.length}</h2>
        <ul className="mb-4">
          {members.map((m) => <li key={m.id}>{m.display_name}{m.id === uid && <span className="text-muted-foreground"> (you)</span>}</li>)}
        </ul>
        <Button variant="outline" onClick={() => copyInvite(tab.invite_code)}>Copy invite link</Button>
      </section>
    </div>
  );
}

function PersonBlock({ person, wins, uid, data }: { person: Profile; wins: Win[]; uid: string; data: { stamps: { win_id: string; user_id: string; kind: "nice" | "paid" | "steal" | "same" }[]; names: Map<string, Profile> } }) {
  const own = person.id === uid;
  return (
    <section className="mb-6">
      <h3 className="label-mono mb-1 font-bold">{person.display_name}{own && " (you)"}</h3>
      <ul>
        {wins.map((w) => (
          <li key={w.id} className="py-1.5">
            <ReceiptLine title={<>{w.title}{w.kind === "refund" && <InkStamp className="ml-2 align-middle">Refund</InkStamp>}</>} right={<Stars n={w.size} />} />
            {own ? <StampedBy winId={w.id} stamps={data.stamps} names={data.names} /> : <StampRow winId={w.id} userId={uid} stamps={data.stamps} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function NotMember() {
  return (
    <div className="py-10 text-center">
      <p className="label-mono">No such tab</p>
      <p className="mt-2 text-muted-foreground">It doesn't exist, or you're not at this tab. Ask a member for the invite link.</p>
      <Link to="/tabs" className="label-mono mt-4 inline-block underline decoration-red underline-offset-4 hover:text-red">Your tabs</Link>
    </div>
  );
}
