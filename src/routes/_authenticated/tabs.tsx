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
import { PageHead } from "@/components/Paper";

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

function Tabs() {
  const { user } = useAuth();
  const uid = user?.id ?? "";
  const qc = useQueryClient();
  const navigate = useNavigate();
  const q = useQuery({ ...myTabsQuery(uid), enabled: !!uid });
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [nameErr, setNameErr] = useState(false);
  const [codeErr, setCodeErr] = useState(false);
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
    <div className="mx-auto max-w-[720px]">
      <PageHead sub={`A tab is a private weekly receipt you share with up to ${TAB_MAX_MEMBERS} people. Only items you mark "Share to my tabs" show up.`}>Your <em>tabs.</em></PageHead>
      <div className="mt-8 grid gap-3 md:grid-cols-2">
      <form className="panel space-y-3 p-5" onSubmit={(e: FormEvent) => { e.preventDefault(); if (!name.trim()) return setNameErr(true); open.mutate(name); }}>
        <h2 className="text-[15px] font-medium">Open a tab</h2>
        <div className="flex gap-2">
          <Input value={name} onChange={(e) => { setName(e.target.value); setNameErr(false); }} maxLength={40} placeholder="Frontend crew" aria-label="Tab name" aria-invalid={nameErr} aria-describedby={nameErr ? "tab-name-error" : undefined} />
          <Button type="submit" variant="default" disabled={open.isPending}>Open</Button>
        </div>
        {nameErr && <p id="tab-name-error" role="alert" className="text-[13px] text-muted-foreground">Give the tab a name first.</p>}
        {open.error && <p role="alert" className="label-mono text-red">{open.error.message}</p>}
        {created && (
          <div className="space-y-2 pt-2">
            <p className="text-[13px] text-success">Tab "{created.name}" is open</p>
            <p className="break-all font-mono text-xs text-muted-foreground">/join/{created.invite_code}</p>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => copyInvite(created.invite_code)}>Copy invite link</Button>
              <Button type="button" size="sm" variant="ghost" asChild><Link to="/tab/$id" params={{ id: created.id }}>Open →</Link></Button>
            </div>
          </div>
        )}
      </form>
      <form className="panel space-y-3 p-5" onSubmit={(e: FormEvent) => { e.preventDefault(); if (!code.trim()) return setCodeErr(true); join.mutate(code); }}>
        <h2 className="text-[15px] font-medium">Join with code</h2>
        <div className="flex gap-2">
          <Input value={code} onChange={(e) => { setCode(e.target.value); setCodeErr(false); }} placeholder="Code or invite link" aria-label="Invite code" className="font-mono text-sm" aria-invalid={codeErr} aria-describedby={codeErr ? "tab-code-error" : undefined} />
          <Button type="submit" variant="default" disabled={join.isPending}>Join</Button>
        </div>
        {codeErr && <p id="tab-code-error" role="alert" className="text-[13px] text-muted-foreground">Paste a code or invite link first.</p>}
        {join.error && <p role="alert" className="label-mono text-red">{join.error.message}</p>}
      </form>
      </div>
      <section aria-labelledby="list-h" className="mt-10">
        <h2 id="list-h" className="label-mono mb-2 px-2 text-muted-foreground">Open tabs</h2>
        {q.isError ? <ErrorPanel message={q.error.message} onRetry={() => void q.refetch()} />
          : !q.data ? <LoadingPanel />
          : q.data.length === 0 ? <p className="text-muted-foreground">No tabs yet. Open one and send the link to a couple of friends.</p>
          : (
            <ul>
              {q.data.map((t) => (
                <li key={t.id}>
                  <Link to="/tab/$id" params={{ id: t.id }} className="group grid grid-cols-[1fr_auto_auto] items-baseline gap-4 rounded-[8px] px-2 py-2.5 transition-colors hover:bg-sheet/70">
                    <span className="text-[13px] font-medium">{t.name}</span>
                    <span className="label-mono text-muted-foreground">{t.members} {t.members === 1 ? "person" : "people"}</span>
                    <span aria-hidden className="text-muted-foreground group-hover:text-red">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  );
}
