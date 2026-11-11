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
    <div className="grid gap-8 lg:grid-cols-[1fr_16rem]">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" className="font-mono text-xs" aria-label="Previous week" onClick={() => setFrom(shiftWeek(from, -1))}>← Prev</Button>
          <span className="label-mono text-muted-foreground">{wk.from} – {wk.to}</span>
          <Button variant="ghost" className="font-mono text-xs" aria-label="Next week" disabled={wk.current} onClick={() => setFrom(shiftWeek(from, 1))}>Next →</Button>
        </div>
        <div className="receipt-paper mx-auto w-full max-w-md px-6 py-10 text-[0.8rem] leading-relaxed">
          <header className="text-center">
            <p className="font-headline text-3xl tracking-tight">Receipts</p>
            <p className="mt-1 tracking-widest uppercase break-words">TAB: {tab.name} · WEEK {wk.week}</p>
          </header>
          <div className="receipt-rule my-4" />
          {w.isError ? <p className="text-center">PAPER JAM — {w.error.message}</p>
            : !w.data ? <p className="text-center animate-pulse">PRINTING…</p>
            : byPerson.length === 0 ? <p className="text-center">NO ITEMS THIS WEEK</p>
            : byPerson.map((g) => <PersonBlock key={g.person.id} person={g.person} wins={g.wins} uid={uid} data={w.data} />)}
          <div className="receipt-rule my-4" />
          <p className="flex justify-between gap-2 font-semibold tracking-widest"><span>SUBTOTAL:</span><span className="text-right">{total} ITEMS ACROSS {byPerson.length} PEOPLE</span></p>
          <div className="receipt-rule my-4" />
          <p className="text-center tracking-widest">{wk.closed ? <InkStamp className="text-sm">Closed · Paid</InkStamp> : "TAB CLOSES SUNDAY 23:59"}</p>
        </div>
      </div>
      <aside className="space-y-3">
        <h2 className="label-mono text-muted-foreground">At this tab · {members.length}</h2>
        <ul className="space-y-1">
          {members.map((m) => <li key={m.id} className="font-mono text-sm">{m.display_name}{m.id === uid && <span className="text-muted-foreground"> (you)</span>}</li>)}
        </ul>
        <Button variant="outline" size="sm" className="font-mono text-xs uppercase tracking-wider" onClick={() => copyInvite(tab.invite_code)}>Copy invite link</Button>
        <p><Link to="/tabs" className="label-mono text-mint hover:underline">All tabs</Link></p>
      </aside>
    </div>
  );
}

function PersonBlock({ person, wins, uid, data }: { person: Profile; wins: Win[]; uid: string; data: { stamps: { win_id: string; user_id: string; kind: "nice" | "paid" | "steal" | "same" }[]; names: Map<string, Profile> } }) {
  const own = person.id === uid;
  return (
    <section className="mb-5">
      <h3 className="mb-1 font-semibold tracking-widest uppercase">{person.display_name}{own && " (YOU)"}</h3>
      <ul className="space-y-2">
        {wins.map((w) => (
          <li key={w.id}>
            <div className="flex items-baseline gap-1">
              <span className="min-w-0 break-words">{w.title}{w.kind === "refund" && <InkStamp className="ml-2">Refund</InkStamp>}</span>
              <span aria-hidden className="mx-1 min-w-4 flex-1 overflow-hidden whitespace-nowrap opacity-50">{".".repeat(80)}</span>
              <span className="shrink-0" aria-label={`size ${w.size}`}>{"★".repeat(w.size)}</span>
            </div>
            {own ? <StampedBy winId={w.id} stamps={data.stamps} names={data.names} /> : <StampRow winId={w.id} userId={uid} stamps={data.stamps} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function NotMember() {
  return (
    <div className="panel p-8 text-center">
      <p className="font-headline text-3xl">No such tab</p>
      <p className="mt-2 text-sm text-muted-foreground">It doesn't exist, or you're not at this tab. Ask a member for the invite link.</p>
      <Link to="/tabs" className="label-mono mt-4 inline-block text-mint hover:underline">Your tabs</Link>
    </div>
  );
}
