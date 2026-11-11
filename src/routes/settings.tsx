import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { clearAll, exportJson, importJson, load, mergeWins, save } from "@/lib/store";
import { makeSampleWins } from "@/lib/sample-data";
import { useWins } from "@/hooks/use-wins";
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
  const wins = useWins();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const btn = "font-mono uppercase text-xs tracking-wider";

  const doExport = () => {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `receipts-${today()}.json`; a.click();
    URL.revokeObjectURL(a.href);
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    const text = await f.text();
    // validate first without writing
    const check = importJson.length && (() => { try { const p = JSON.parse(text); return p && p.version === 1 && Array.isArray(p.wins); } catch { return false; } })();
    if (!check) { toast.error("That file doesn't look like a Receipts export."); return; }
    setPending(text);
    if (fileRef.current) fileRef.current.value = "";
  };
  const apply = (mode: "merge" | "replace") => {
    if (!pending) return;
    const r = importJson(pending, mode);
    if (r.ok) toast.success(`Imported ${r.count} wins (${mode})`); else toast.error(r.error);
    setPending(null);
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="label-mono text-mint">Settings</p>
        <h1 className="font-headline mt-2 text-5xl sm:text-6xl">Your data</h1>
        <p className="mt-3 text-muted-foreground">{wins.length} wins stored in this browser only.</p>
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
        <Button variant="outline" className={btn} onClick={() => { save({ version: 1, wins: mergeWins(load().wins, makeSampleWins()) }); toast.success("Sample data loaded"); }}>Load sample data</Button>
      </Row>
      <Row title="Clear all" desc="Delete every win from this browser. Export first if you want a copy.">
        <Button variant="outline" className={`${btn} text-destructive`} onClick={() => setConfirmClear(true)}>Clear all</Button>
      </Row>
      <ConfirmDialog open={confirmClear} onOpenChange={setConfirmClear} title="Clear everything?" description={`All ${wins.length} wins will be deleted. This can't be undone.`}
        confirmLabel="Clear all" onConfirm={() => { clearAll(); toast("All wins cleared"); }} />
    </div>
  );
}
