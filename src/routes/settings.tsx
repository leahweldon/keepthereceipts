import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { exportJson, parseStore } from "@/lib/store";
import { makeSampleWins } from "@/lib/sample-data";
import { useRoll } from "@/hooks/use-roll";
import { deleteAllMine, insertPrivate } from "@/lib/wins-api";
import { LoadingPanel } from "@/components/States";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { today } from "@/lib/stats";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Receipts" },
      { name: "description", content: "Export, import, or clear your Receipts win diary." },
      { property: "og:title", content: "Settings — Receipts" },
      { property: "og:description", content: "Export, import, or clear your Receipts win diary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="font-headline text-2xl">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{desc}</p></div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

function Settings() {
  const roll = useRoll();
  const wins = roll.wins;
  const uid = roll.userId;
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["wins"] });
  const guard = async (fn: () => Promise<void>, ok: string) => {
    try { await fn(); await refresh(); toast.success(ok); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong"); }
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const btn = "font-mono uppercase text-xs tracking-wider";

  const doExport = () => {
    const blob = new Blob([exportJson({ version: 1, wins })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `receipts-${today()}.json`; a.click();
    URL.revokeObjectURL(a.href);
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    const text = await f.text();
    // validate first without writing
    let check = false;
    try { check = parseStore(JSON.parse(text)) !== null; } catch { check = false; }
    if (!check) { toast.error("That file doesn't look like a Receipts export."); return; }
    setPending(text);
    if (fileRef.current) fileRef.current.value = "";
  };
  const apply = async (mode: "merge" | "replace") => {
    if (!pending || !uid) return;
    const store = parseStore(JSON.parse(pending));
    setPending(null);
    if (!store) return void toast.error("That file doesn't look like a Receipts export.");
    await guard(async () => { if (mode === "replace") await deleteAllMine(uid); await insertPrivate(store.wins, uid); }, `Imported ${store.wins.length} wins as private (${mode})`);
  };

  if (roll.status === "loading") return <LoadingPanel />;
  if (!uid) return (
    <div className="panel p-8 text-center">
      <p className="font-headline text-3xl">Sign in to manage your roll</p>
      <p className="mt-2 text-sm text-muted-foreground">Export, import and clearing work on your own account.</p>
      <Button asChild className={`${btn} mt-5`}><Link to="/auth" search={{ redirect: "/settings" }}>Sign in</Link></Button>
    </div>
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="label-mono text-mint">Settings</p>
        <h1 className="font-headline mt-2 text-5xl sm:text-6xl">Your data</h1>
        <p className="mt-3 text-muted-foreground">{wins.length} items in your account. Everything is private unless you share it to your tabs.</p>
      </header>
      <Row title="Export" desc="Download everything as a JSON file — your backup.">
        <Button variant="outline" className={btn} onClick={doExport}>Export JSON</Button>
      </Row>
      <Row title="Import" desc="Load a Receipts JSON file. You'll choose merge or replace.">
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" id="import-file" onChange={(e) => onFile(e.target.files?.[0])} />
        {pending ? (
          <>
            <Button className={btn} onClick={() => apply("merge")}>Merge</Button>
            <Button variant="outline" className={btn} onClick={() => apply("replace")}>Replace all</Button>
            <Button variant="ghost" className={btn} onClick={() => setPending(null)}>Cancel</Button>
          </>
        ) : (
          <Button variant="outline" className={btn} onClick={() => fileRef.current?.click()}>Import JSON</Button>
        )}
      </Row>
      <Row title="Sample data" desc="Add 20 example wins from a junior engineer's last six months.">
        <Button variant="outline" className={btn} onClick={() => guard(() => insertPrivate(makeSampleWins(), uid), "Sample data loaded")}>Load sample data</Button>
      </Row>
      <Row title="Clear all" desc="Delete every item from your account. Export first if you want a copy.">
        <Button variant="outline" className={`${btn} text-destructive`} onClick={() => setConfirmClear(true)}>Clear all</Button>
      </Row>
      <ConfirmDialog open={confirmClear} onOpenChange={setConfirmClear} title="Clear everything?" description={`All ${wins.length} wins will be deleted. This can't be undone.`}
        confirmLabel="Clear all" onConfirm={() => guard(() => deleteAllMine(uid), "All items cleared")} />
    </div>
  );
}
