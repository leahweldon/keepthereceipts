import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { parseCommand, previewLine, type CommandName } from "@/lib/parseCommand";
import { useAuth } from "@/lib/auth-store";
import { saveCloudWin } from "@/lib/wins-api";
import { newId } from "@/lib/store";
import { today } from "@/lib/stats";
import { toggleTheme } from "@/lib/theme";
import { announcePrinted } from "@/lib/printer";

export const OPEN_PALETTE = "receipts:palette";
const LAST_KEY = "receipts.lastCommand";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const parsed = useMemo(() => parseCommand(v), [v]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE, onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener(OPEN_PALETTE, onOpen); };
  }, []);
  useEffect(() => { if (open) { setV(""); setSubmitted(false); } }, [open]);

  const run = async (c: CommandName) => {
    setOpen(false);
    if (c === "diary") void navigate({ to: "/" });
    else if (c === "tabs") void navigate({ to: "/tabs" });
    else if (c === "review") void navigate({ to: "/review" });
    else if (c === "year") void navigate({ to: "/year" });
    else if (c === "theme") toggleTheme();
    else if (c === "print") setTimeout(() => window.print(), 200);
  };

  const submit = async () => {
    setSubmitted(true);
    if (busy) return;
    if (parsed.type === "empty" || parsed.type === "error") return;
    try { localStorage.setItem(LAST_KEY, v.trim()); } catch { /* ignore */ }
    if (parsed.type === "command") return run(parsed.command);
    if (!user) { toast.error("Sign in to log items."); return; }
    const i = parsed.item;
    if (!i.tags.length) return;
    setBusy(true);
    try {
      const id = newId();
      await saveCloudWin({
        id, date: today(), title: i.title, tags: i.tags, size: i.size, who: i.who,
        createdAt: new Date().toISOString(), kind: i.kind, visibility: i.shared ? "shared" : "private",
      }, user.id, true);
      await qc.invalidateQueries({ queryKey: ["wins"] });
      announcePrinted(id);
      toast.success(i.kind === "refund" ? "Refund logged" : "Receipt logged");
      setOpen(false);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save. Try again."); }
    finally { setBusy(false); }
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); void submit(); }
    else if (e.key === "ArrowUp" && !v) {
      e.preventDefault();
      try { const last = localStorage.getItem(LAST_KEY); if (last) setV(last); } catch { /* ignore */ }
    }
  };

  const needsTag = parsed.type === "item" && parsed.item.tags.length === 0;
  const errors = parsed.type === "error" ? parsed.errors : needsTag ? ["Add at least one #tag."] : [];
  const showErr = errors.length > 0 && (submitted || parsed.type !== "error" || !errors.every((x) => x === "Add a title."));

  return (
    <>
    <button type="button" onClick={() => setOpen(true)} aria-label="Open command palette to log an item"
      className="no-print fixed bottom-5 right-5 z-30 grid size-14 place-items-center rounded-full bg-foreground text-[28px] leading-none text-background shadow-[var(--receipt-shadow)] sm:hidden">+</button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="top-3 w-[calc(100%-1.5rem)] max-w-xl translate-y-0 sm:top-[22%] gap-0 rounded-[16px] border-0 bg-sheet p-0 shadow-[var(--receipt-shadow)] sm:rounded-[16px] [&>button]:hidden"
        onOpenAutoFocus={(e) => { e.preventDefault(); ref.current?.focus(); }}>
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">Log an item or type a slash command.</DialogDescription>
        <input ref={ref} value={v} onChange={(e) => { setV(e.target.value); setSubmitted(false); }} onKeyDown={onKey}
          aria-label="Command" placeholder="shipped auth refactor #shipped !4 +share   or  /review"
          className="w-full rounded-t-[16px] bg-transparent px-5 py-4 font-mono text-[15px] outline-none placeholder:text-muted-foreground" />
        <div className="border-t border-rule px-5 py-3 font-mono text-[12px]" aria-live="polite">
          {parsed.type === "empty" && <p className="text-muted-foreground">#tag · !1–!5 · @name · +share · refund: · /diary /tabs /review /year /theme /print · ↑ last</p>}
          {parsed.type === "command" && <p>Will run: /{parsed.command}</p>}
          {parsed.type === "item" && <p>Will log: {previewLine(parsed.item)}</p>}
          {showErr && errors.map((er) => <p key={er} role="alert" className="text-red">{er}</p>)}
          {busy && <p className="text-muted-foreground">Logging…</p>}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
