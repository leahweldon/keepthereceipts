import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoll } from "@/hooks/use-roll";
import { useAuth } from "@/lib/auth-store";
import { PRINTED_EVENT } from "@/lib/printer";
import { isWinItem, type Tag, type Win } from "@/lib/types";
import { deleteCloudWin, insertPrivate, myStampsQuery, saveCloudWin } from "@/lib/wins-api";
import { makeSampleWins } from "@/lib/sample-data";
import { orderLine } from "@/lib/receipt-format";
import { StatsCard } from "@/components/StatsCard";
import { Diary, WinLine } from "@/components/Diary";
import { WinSheet, type WinActions } from "@/components/WinSheet";
import { ImportPrompt } from "@/components/ImportPrompt";
import { ErrorPanel, LoadingPanel } from "@/components/States";
import { TabPreview } from "@/components/TabPreview";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Receipts — every win, itemised" },
      { name: "description", content: "A quiet diary for the things you did at work. Private unless you share it." },
      { property: "og:title", content: "Receipts — every win, itemised" },
      { property: "og:description", content: "A quiet diary for the things you did at work. Private unless you share it." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const roll = useRoll();
  const { user } = useAuth();
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const uid = roll.userId;
  const demo = roll.status === "demo";
  const wins = useMemo(() => roll.wins.filter(isWinItem), [roll.wins]);
  const toTry = useMemo(() => roll.wins.filter((w) => !isWinItem(w)), [roll.wins]);
  const sharedIds = useMemo(() => wins.filter((w) => w.visibility === "shared").map((w) => w.id), [wins]);
  const stamps = useQuery({ ...myStampsQuery(uid ?? "", sharedIds), enabled: !!uid && sharedIds.length > 0 });
  const actions = useMemo<WinActions>(() => ({
    save: async (w, isNew) => { if (!uid) throw new Error("Sign in first"); await saveCloudWin(w, uid, isNew); await qc.invalidateQueries({ queryKey: ["wins"] }); },
    remove: async (id) => { await deleteCloudWin(id); await qc.invalidateQueries({ queryKey: ["wins"] }); },
  }), [uid, qc]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Win | null>(null);
  const [filter, setFilter] = useState<Tag | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (id) setFresh(id); };
    window.addEventListener(PRINTED_EVENT, on);
    return () => window.removeEventListener(PRINTED_EVENT, on);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input,textarea,select,[contenteditable=true],[role=dialog]")) return;
      if (!uid) return;
      if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setEditing(null);
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [uid]);

  const openNew = () => { setEditing(null); setOpen(true); };
  const edit = demo ? undefined : (w: Win) => { setEditing(w); setOpen(true); };
  const cashier = demo ? "Guest" : (user?.user_metadata?.["full_name"] as string | undefined) ?? user?.email?.split("@")[0] ?? "—";
  const loadSample = async () => { if (uid) { await insertPrivate(makeSampleWins(), uid); await qc.invalidateQueries({ queryKey: ["wins"] }); } };
  const addBtn = demo
    ? <Button asChild><Link to="/auth" search={{ redirect: undefined }}>Start your own roll</Link></Button>
    : <Button onClick={openNew} aria-keyshortcuts="N">+ Log item <kbd className="ml-1 font-mono text-[10px] opacity-60">N</kbd></Button>;
  const reviewBtn = <Button asChild variant="outline"><Link to="/review">Print review</Link></Button>;

  return (
    <div className="space-y-10">
      <section className="grid items-center gap-4 md:grid-cols-[1.2fr_1fr] md:gap-8">
        <div className="order-2 md:order-1">
          {demo && <p className="label-mono mb-3 text-red">Demo · sample data</p>}
          <p className="label-mono text-muted-foreground">No. 001 — a private log of work</p>
          <h1 className="font-headline mt-4 text-[44px] sm:text-[56px]">Keep the<br /><em>receipts.</em></h1>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">Log the small things you did. Share some with a small circle. Print them when review season comes.</p>
          <p className="sr-only">{hydrated ? orderLine(roll.wins.length, new Date(), cashier) : ""}</p>
          <div className="mt-6 flex flex-wrap gap-2">{addBtn}{reviewBtn}</div>
        </div>
        <div id="hero-mark" aria-hidden className="order-1 h-[96px] md:order-2 md:h-[240px]" />
      </section>
      {uid && <ImportPrompt userId={uid} />}

      {roll.status === "loading" ? <LoadingPanel /> : roll.status === "error" ? <ErrorPanel message={roll.error?.message ?? "Couldn't load your receipts."} onRetry={roll.refetch} /> : wins.length === 0 && toTry.length === 0 ? (
        <section className="py-10 text-center">
          <p className="serif-accent text-[32px]">Nothing logged yet.</p>
          <p className="mt-2 text-sm text-muted-foreground">You've done more than you think.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={openNew}>+ Log item</Button>
            {reviewBtn}
            <Button variant="ghost" onClick={loadSample}>Try with sample data</Button>
          </div>
        </section>
      ) : (
        <>
          <StatsCard wins={wins} />
          <div className="grid gap-10 md:grid-cols-[1.5fr_1fr]">
            <section aria-label="Diary" aria-live="polite">
              <Diary wins={wins} freshId={fresh} stamps={stamps.data} onEdit={edit} filter={filter} setFilter={setFilter} />
              <p className="label-mono mt-6 flex justify-between px-2 text-muted-foreground"><span>Total</span><span>{wins.length} {wins.length === 1 ? "item" : "items"}</span></p>
            </section>
            <aside className="space-y-8">
              {toTry.length > 0 && (
                <section aria-labelledby="try-h">
                  <h2 id="try-h" className="label-mono mb-1 px-2 text-muted-foreground">To try</h2>
                  <ul>{toTry.map((w, i) => <WinLine key={w.id} w={w} n={i + 1} onEdit={edit} />)}</ul>
                </section>
              )}
              {uid && <TabPreview uid={uid} />}
            </aside>
          </div>
        </>
      )}
      {uid && <WinSheet open={open} onOpenChange={setOpen} win={editing} actions={actions} onSaved={(id) => !editing && setFresh(id)} />}
    </div>
  );
}
