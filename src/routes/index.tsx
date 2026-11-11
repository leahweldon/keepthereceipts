import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoll } from "@/hooks/use-roll";
import { TAGS, isWinItem, type Tag, type Win } from "@/lib/types";
import { tagCounts } from "@/lib/stats";
import { deleteCloudWin, insertPrivate, myStampsQuery, saveCloudWin } from "@/lib/wins-api";
import { makeSampleWins } from "@/lib/sample-data";
import { StatsCard } from "@/components/StatsCard";
import { TagChip } from "@/components/TagChip";
import { Diary } from "@/components/Diary";
import { WinSheet, type WinActions } from "@/components/WinSheet";
import { ImportPrompt } from "@/components/ImportPrompt";
import { ErrorPanel, LoadingPanel } from "@/components/States";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Receipts — log your wins at work" },
      { name: "description", content: "A fast win diary: log, tag and look back on your work so review time is easy." },
      { property: "og:title", content: "Receipts — log your wins at work" },
      { property: "og:description", content: "A fast win diary: log, tag and look back on your work so review time is easy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const roll = useRoll();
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
  const [filter, setFilter] = useState<Tag[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);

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

  const counts = useMemo(() => tagCounts(wins), [wins]);
  const shown = filter.length ? wins.filter((w) => w.tags.some((t) => filter.includes(t))) : wins;
  const openNew = () => { setEditing(null); setOpen(true); };

  return (
    <div className="space-y-10">
      <section className="pt-6 text-center sm:pt-10">
        <p className="label-mono text-mint">Win diary · Keep the receipts</p>
        <h1 className="font-headline mt-3 text-[clamp(4rem,17vw,10rem)]">Receipts</h1>
        <p className="label-mono mt-4 text-muted-foreground">Log · Tag · Look back · Get paid</p>
      </section>

      {uid && <ImportPrompt userId={uid} />}
      {demo && <p className="label-mono text-center text-muted-foreground">Demo roll · sample data · read only</p>}
      {roll.status === "loading" ? <LoadingPanel /> : roll.status === "error" ? <ErrorPanel message={roll.error?.message ?? "Couldn't load your receipts."} onRetry={roll.refetch} /> : <>
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <StatsCard wins={wins} />
        <section className="panel glow-mint flex flex-col justify-between gap-6 p-5" aria-labelledby="log-h">
          <div>
            <h2 id="log-h" className="font-headline text-3xl">Log a win</h2>
            <p className="mt-2 text-sm text-muted-foreground">Ten seconds now saves an afternoon of remembering later.</p>
          </div>
          {demo ? (
            <Button asChild size="lg" className="bg-mint text-primary-foreground hover:bg-mint/90 font-mono uppercase tracking-wider">
              <Link to="/auth" search={{ redirect: undefined }}>Start your own roll</Link>
            </Button>
          ) : <div className="flex items-center justify-between gap-3">
            <Button onClick={openNew} size="lg" className="bg-mint text-primary-foreground hover:bg-mint/90 font-mono uppercase tracking-wider">+ Log a win</Button>
            <span className="label-mono text-muted-foreground">Press <kbd className="rounded border border-border px-1.5 py-0.5">N</kbd></span>
          </div>}
        </section>
      </div>

      {wins.length === 0 ? (
        <section className="panel p-8 text-center">
          <p className="font-headline text-3xl">No receipts yet</p>
          <p className="mx-auto mt-3 max-w-sm text-muted-foreground">You've done more than you think. Log your first win, or look around with some examples.</p>
          <Button variant="outline" className="mt-6 font-mono uppercase text-xs tracking-wider" onClick={async () => { if (uid) { await insertPrivate(makeSampleWins(), uid); await qc.invalidateQueries({ queryKey: ["wins"] }); } }}>
            Try it with sample data
          </Button>
        </section>
      ) : (
        <>
          {toTry.length > 0 && (
            <section aria-labelledby="try-h" className="panel p-5">
              <h2 id="try-h" className="label-mono mb-3 text-muted-foreground">To try · {toTry.length}</h2>
              <ul className="space-y-1.5">
                {toTry.map((w) => (
                  <li key={w.id}>
                    <button type="button" onClick={() => { setEditing(w); setOpen(true); }} className="font-mono text-sm hover:text-mint text-left">{w.title}</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="filter-h">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="filter-h" className="label-mono text-muted-foreground">What did you do?</h2>
              {filter.length > 0 && <button className="label-mono text-mint hover:underline" onClick={() => setFilter([])}>Clear</button>}
            </div>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <TagChip key={t} tag={t} count={counts[t]} pressed={filter.includes(t)}
                  onClick={() => setFilter((f) => (f.includes(t) ? f.filter((x) => x !== t) : [...f, t]))} />
              ))}
            </div>
          </section>
          <section aria-label="Diary" aria-live="polite">
            {shown.length ? <Diary wins={shown} freshId={fresh} stamps={stamps.data} onEdit={demo ? undefined : (w) => { setEditing(w); setOpen(true); }} />
              : <p className="text-muted-foreground">No wins with those tags yet.</p>}
          </section>
        </>
      )}

      </>}
      {uid && <WinSheet open={open} onOpenChange={setOpen} win={editing} actions={actions} onSaved={(id) => !editing && setFresh(id)} />}
    </div>
  );
}
