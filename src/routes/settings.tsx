import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { playPrinter, printerSoundOn, setPrinterSound } from "@/lib/printer";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { exportJson, parseStore } from "@/lib/store";
import { makeSampleWins } from "@/lib/sample-data";
import { useRoll } from "@/hooks/use-roll";
import { deleteAllMine, insertPrivate, myProfileQuery, NAME_MAX, setDisplayName } from "@/lib/wins-api";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { LoadingPanel } from "@/components/States";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { today } from "@/lib/stats";
import { PageHead } from "@/components/Paper";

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
    <section className="panel flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="text-[15px] font-medium">{title}</h2><p className="mt-0.5 text-[13px] text-muted-foreground">{desc}</p></div>
      <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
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
    <div className="py-10 text-center">
      <p className="label-mono">Sign in to manage your roll</p>
      <p className="mt-2 text-muted-foreground">Export, import and clearing work on your own account.</p>
      <Button asChild className="mt-5"><Link to="/auth" search={{ redirect: "/settings" }}>Sign in</Link></Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[720px] space-y-3">
      <div className="mb-8"><PageHead sub={`${wins.length} items in your account. Everything is private unless you share it to your tabs.`}>Your <em>data.</em></PageHead></div>
      <NameRow uid={uid} />
      <SoundRow />
      <Row title="Export" desc="Download everything as a JSON file — your backup.">
        <Button variant="outline" onClick={doExport}>Export JSON</Button>
      </Row>
      <Row title="Import" desc="Load a Receipts JSON file. You'll choose merge or replace.">
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" id="import-file" onChange={(e) => onFile(e.target.files?.[0])} />
        {pending ? (
          <>
            <Button onClick={() => apply("merge")}>Merge</Button>
            <Button variant="outline" onClick={() => apply("replace")}>Replace all</Button>
            <Button variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => fileRef.current?.click()}>Import JSON</Button>
        )}
      </Row>
      <Row title="Sample data" desc="Add 20 example wins from a junior engineer's last six months.">
        <Button variant="outline" onClick={() => guard(() => insertPrivate(makeSampleWins(), uid), "Sample data loaded")}>Load sample data</Button>
      </Row>
      <Row title="Clear all" desc="Delete every item from your account. Export first if you want a copy.">
        <Button variant="destructive" onClick={() => setConfirmClear(true)}>Clear all</Button>
      </Row>
      <ConfirmDialog open={confirmClear} onOpenChange={setConfirmClear} title="Clear everything?" description={`All ${wins.length} wins will be deleted. This can't be undone.`}
        confirmLabel="Clear all" onConfirm={() => guard(() => deleteAllMine(uid), "All items cleared")} />
    </div>
  );
}

function NameRow({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const p = useQuery(myProfileQuery(uid));
  const [name, setName] = useState<string | null>(null);
  const value = name ?? p.data?.display_name ?? "";
  const save = async () => {
    try { await setDisplayName(uid, value); setName(null); await qc.invalidateQueries(); toast.success("Name saved"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save"); }
  };
  return (
    <Row title="Display name" desc="What friends see on your tabs and stamps.">
      <Input value={value} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} aria-label="Display name" className="w-44" />
      <Button onClick={save} disabled={name === null}>Save</Button>
    </Row>
  );
}

function SoundRow() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(printerSoundOn()), []);
  return (
    <Row title="Printer sound" desc="A soft print sound when you save an item. Off when your device asks for reduced motion.">
      <Switch aria-label="Printer sound" checked={on} onCheckedChange={(v) => { setOn(v); setPrinterSound(v); if (v) playPrinter(); }} />
    </Row>
  );
}
