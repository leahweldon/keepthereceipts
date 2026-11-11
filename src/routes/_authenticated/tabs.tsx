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

const btn = "font-mono text-xs uppercase tracking-wider";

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
    <div className="space-y-8">
      <header>
        <p className="label-mono text-mint">Small circles · Nothing to perform</p>
        <h1 className="font-headline mt-2 text-5xl sm:text-6xl">Your tabs</h1>
        <p className="mt-3 max-w-prose text-muted-foreground">A tab is a private weekly receipt you share with up to {TAB_MAX_MEMBERS} people. Only items you mark "Share to my tabs" show up.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <form className="panel space-y-3 p-5" onSubmit={(e: FormEvent) => { e.preventDefault(); if (name.trim()) open.mutate(name); }}>
          <h2 className="font-headline text-2xl">Open a tab</h2>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Frontend crew" aria-label="Tab name" />
          {open.error && <p role="alert" className="text-sm text-destructive">{open.error.message}</p>}
          <Button type="submit" disabled={open.isPending || !name.trim()} className={btn}>Open a tab</Button>
          {created && (
            <div className="rounded-md border border-dashed border-mint/50 p-3">
              <p className="label-mono text-mint">Tab "{created.name}" is open</p>
              <p className="mt-1 break-all font-mono text-xs text-muted-foreground">/join/{created.invite_code}</p>
              <div className="mt-2 flex gap-2">
                <Button type="button" size="sm" variant="outline" className={btn} onClick={() => copyInvite(created.invite_code)}>Copy invite link</Button>
                <Button type="button" size="sm" variant="ghost" className={btn} asChild><Link to="/tab/$id" params={{ id: created.id }}>Open</Link></Button>
              </div>
            </div>
          )}
        </form>
        <form className="panel space-y-3 p-5" onSubmit={(e: FormEvent) => { e.preventDefault(); if (code.trim()) join.mutate(code); }}>
          <h2 className="font-headline text-2xl">Join with code</h2>
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="8-character code or invite link" aria-label="Invite code" className="font-mono" />
          {join.error && <p role="alert" className="text-sm text-destructive">{join.error.message}</p>}
          <Button type="submit" disabled={join.isPending || !code.trim()} className={btn}>Join</Button>
        </form>
      </div>

      <section aria-labelledby="list-h" className="space-y-3">
        <h2 id="list-h" className="label-mono text-muted-foreground">Open tabs</h2>
        {q.isError ? <ErrorPanel message={q.error.message} onRetry={() => void q.refetch()} />
          : !q.data ? <LoadingPanel />
          : q.data.length === 0 ? <p className="text-muted-foreground">No tabs yet. Open one and send the link to a couple of friends.</p>
          : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {q.data.map((t) => (
                <li key={t.id}>
                  <Link to="/tab/$id" params={{ id: t.id }} className="panel flex items-center justify-between p-4 transition-colors hover:border-mint/50">
                    <span className="font-medium">{t.name}</span>
                    <span className="label-mono text-muted-foreground">{t.members} {t.members === 1 ? "person" : "people"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  );
}
