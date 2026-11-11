import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useWins } from "@/hooks/use-wins";
import { clearAll } from "@/lib/store";
import { insertPrivate } from "@/lib/wins-api";
import { Button } from "@/components/ui/button";

const DISMISS = "receipts.import-dismissed";

/** On sign-in, offers to move receipts saved in this browser into the account (always private). */
export function ImportPrompt({ userId }: { userId: string }) {
  const local = useWins();
  const qc = useQueryClient();
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => setHidden(sessionStorage.getItem(DISMISS) === userId), [userId]);
  if (hidden || !local.length) return null;
  const run = async () => {
    setBusy(true);
    try {
      await insertPrivate(local, userId);
      clearAll();
      toast.success(`Imported ${local.length} receipts`);
      await qc.invalidateQueries({ queryKey: ["wins"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel glow-mint flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">You have {local.length} receipts saved in this browser. They'll be imported as private.</p>
      <div className="flex gap-2">
        <Button disabled={busy} onClick={run} className="font-mono text-xs uppercase tracking-wider">Import {local.length} receipts from this browser</Button>
        <Button variant="ghost" className="font-mono text-xs uppercase" onClick={() => { sessionStorage.setItem(DISMISS, userId); setHidden(true); }}>Not now</Button>
      </div>
    </section>
  );
}
