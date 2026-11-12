import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth-store";
import { createTab, joinTab, myTabsQuery, type TabRow } from "@/lib/wins-api";
import { copyInvite } from "@/lib/invite";
import { TAB_MAX_MEMBERS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorPanel, LoadingPanel } from "@/components/States";
import { PageHead, Perf, ReceiptLine } from "@/components/Paper";

export const Route = createFileRoute("/_authenticated/tabs")({
  head: () => ({
    meta: [
      { title: "Your tabs — Receipts" },
      { name: "description", content: "Small private circles where you share a weekly receipt of wins." },
      { property: "og:title", content: "Your tabs — Receipts" },
      { property: "og:description", content: "Small private circles where you share a weekly receipt of wins." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tabs,
});

const btn = "";

function Tabs() {
  const { user } = useAuth();
  const uid = user?.id ?? "";
  const qc = useQueryClient();
  const navigate = useNavigate();
  const q = useQuery({ ...myTabsQuery(uid), enabled: !!uid });
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [created, setCreated] = useState<TabRow | null>(null);

  const open = useMutation({
    mutationFn: (n: string) => createTab(n),
    onSuccess: (t) => { setCreated(t); setName(""); void qc.invalidateQueries({ queryKey: ["tabs"] }); },
  });
  const join = useMutation({
    mutationFn: (c: string) => joinTab(c.trim().split("/").pop() ?? ""),
    onSuccess: (id) => { void qc.invalidateQueries({ queryKey: ["tabs"] }); void navigate({ to: "/tab/$id", params: { id } }); },
  });

  return (
    <div>
      <PageHead sub={`A tab is a private weekly receipt you share with up to ${TAB_MAX_MEMBERS} people. Only items you mark "Share to my tabs" show up.`}>Your <em>tabs.</em></PageHead>
      <Perf />
      <form className="space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); if (name.trim()) open.mutate(name); }}>
        <h2 className="label-mono font-bold">Open a tab</h2>
        <div className="flex gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Frontend crew" aria-label="Tab name" />
          <Button type="submit" disabled={open.isPending || !name.trim()}>Open</Button>
        </div>
        {open.error && <p role="alert" className="label-mono text-red">{open.error.message}</p>}
        {created && (
          <div className="space-y-2 pt-2">
            <p className="label-mono text-red">Tab "{created.name}" is open</p>
            <p className="break-all font-mono text-xs text-muted-foreground">/join/{created.invite_code}</p>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => copyInvite(created.invite_code)}>Copy invite link</Button>
              <Button type="button" size="sm" variant="ghost" asChild><Link to="/tab/$id" params={{ id: created.id }}>Open →</Link></Button>
            </div>
          </div>
        )}
      </form>
      <Perf />
      <form className="space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); if (code.trim()) join.mutate(code); }}>
        <h2 className="label-mono font-bold">Join with code</h2>
        <div className="flex gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code or invite link" aria-label="Invite code" className="font-mono text-sm" />
          <Button type="submit" disabled={join.isPending || !code.trim()}>Join</Button>
        </div>
        {join.error && <p role="alert" className="label-mono text-red">{join.error.message}</p>}
      </form>
      <Perf />
      <section aria-labelledby="list-h">
        <h2 id="list-h" className="label-mono mb-2 text-muted-foreground">Open tabs</h2>
        {q.isError ? <ErrorPanel message={q.error.message} onRetry={() => void q.refetch()} />
          : !q.data ? <LoadingPanel />
          : q.data.length === 0 ? <p className="text-muted-foreground">No tabs yet. Open one and send the link to a couple of friends.</p>
          : (
            <ul>
              {q.data.map((t) => (
                <li key={t.id}>
                  <Link to="/tab/$id" params={{ id: t.id }} className="group block py-2">
                    <ReceiptLine title={<span className="group-hover:text-red">{t.name}</span>} right={<span className="label-mono shrink-0">{t.members} {t.members === 1 ? "person" : "people"}</span>} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  );
}
