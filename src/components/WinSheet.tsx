import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useIsMobile } from "@/hooks/use-mobile";
import { TAGS, TITLE_MAX, type Kind, type Size, type Tag, type Win } from "@/lib/types";
import { newId } from "@/lib/store";
import { today } from "@/lib/stats";
import { ConfirmDialog } from "./ConfirmDialog";
import { cn } from "@/lib/utils";
import { Perf, TextToggle } from "./Paper";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Sharpened } from "@/lib/review-draft";
import { announcePrinted } from "@/lib/printer";

const SHARPEN_MSG: Record<string, string> = {
  daily_limit: "That's 10 AI uses for today. Fresh ones tomorrow.",
  busy: "The AI is busy, try again in a minute.",
  credits: "AI credits have run out for this workspace.",
  auth: "Sign in again to use AI.",
  not_found: "Save this item first, then sharpen it.",
};

export type WinActions = { save: (w: Win, isNew: boolean) => Promise<void>; remove: (id: string) => Promise<void> };
export type WinPreset = { shared?: boolean; placeholder?: string };
type Props = { open: boolean; onOpenChange: (o: boolean) => void; win?: Win | null; onSaved?: (id: string) => void; actions: WinActions; preset?: WinPreset };

export function WinSheet({ open, onOpenChange, win, onSaved, actions, preset }: Props) {
  const isMobile = useIsMobile();
  const title = win ? "Edit item" : "Add item";
  const desc = "What did you do? Keep it short.";
  const body = <WinForm key={win?.id ?? "new" + String(open)} win={win} actions={actions} preset={preset} onDone={(id) => { onOpenChange(false); if (id) onSaved?.(id); }} />;
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92dvh] rounded-t-[16px] border-0 bg-sheet pt-4">
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-[17px] font-semibold tracking-[-0.02em]">{title}</DrawerTitle>
            <DrawerDescription className="text-[13px] text-muted-foreground">{desc}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto rounded-[16px] border-0 bg-sheet px-7 shadow-[var(--receipt-shadow)] sm:rounded-[16px]">
        <DialogHeader className="text-left">
          <DialogTitle className="text-[17px] font-semibold tracking-[-0.02em]">{title}</DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">{desc}</DialogDescription>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, htmlFor, children, hint }: { label: string; htmlFor?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between">
        <label htmlFor={htmlFor} className="label-mono text-muted-foreground">{label}</label>
        {hint && <span className="label-mono text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function WinForm({ win, onDone, actions, preset }: { win?: Win | null | undefined; onDone: (id?: string) => void; actions: WinActions; preset?: WinPreset | undefined }) {
  const [t, setT] = useState(win?.title ?? "");
  const [date, setDate] = useState(win?.date ?? today());
  const [tags, setTags] = useState<Tag[]>(win?.tags ?? []);
  const [size, setSize] = useState<Size>(win?.size ?? 3);
  const [impact, setImpact] = useState(win?.impact ?? "");
  const [who, setWho] = useState(win?.who ?? "");
  const [link, setLink] = useState(win?.link ?? "");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [kind, setKind] = useState<Kind>(win?.kind ?? "win");
  const [shared, setShared] = useState(win ? win.visibility === "shared" : !!preset?.shared);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const [sharp, setSharp] = useState<Sharpened | null>(null);
  const [sharpBusy, setSharpBusy] = useState(false);
  const [sharpErr, setSharpErr] = useState("");
  const sharpen = async () => {
    if (!win || sharpBusy) return;
    setSharpBusy(true); setSharpErr(""); setSharp(null);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/review-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ mode: "sharpen", id: win.id }),
      });
      const j = await res.json().catch(() => ({})) as Partial<Sharpened> & { code?: string };
      if (!res.ok || !j.title) setSharpErr(SHARPEN_MSG[j.code ?? ""] ?? "Couldn't sharpen this. Try again.");
      else setSharp(j as Sharpened);
    } catch { setSharpErr("Couldn't sharpen this. Try again."); }
    finally { setSharpBusy(false); void qc.invalidateQueries({ queryKey: ["ai_usage"] }); }
  };
  const kinds: Kind[] = win?.kind === "to_try" ? ["to_try", "win", "refund"] : ["win", "refund"];

  useEffect(() => setError(""), [t, tags]);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    if (!t.trim()) return setError("Give it a title.");
    if (!tags.length) return setError("Pick at least one tag.");
    const id = win?.id ?? newId();
    setBusy(true);
    try {
      await actions.save({
        id, date, title: t.trim().slice(0, TITLE_MAX), tags, size,
        impact: impact.trim() || undefined, who: who.trim() || undefined, link: link.trim() || undefined,
        createdAt: win?.createdAt ?? new Date().toISOString(),
        kind, visibility: kind !== "to_try" && shared ? "shared" : "private",
      }, !win);
      if (win) announcePrinted(""); else announcePrinted(id);
      toast.success(win ? "Receipt updated" : "Receipt logged");
      onDone(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void submit();
  };

  return (
    <form onSubmit={submit} onKeyDown={onKey} className="space-y-4">
      <div role="radiogroup" aria-label="Item type" className="inline-flex gap-1 rounded-full bg-paper p-1">
        {kinds.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
            className={cn("h-8 rounded-full px-4 text-[13px] font-medium capitalize transition-colors",
              kind === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-red")}>
            {k === "to_try" ? "To try" : k}
          </button>
        ))}
      </div>
      <Field label="Title" htmlFor="w-title" hint={`${t.length}/${TITLE_MAX}`}>
        <div className="flex items-center gap-2">
          <Input id="w-title" autoFocus maxLength={TITLE_MAX} value={t} onChange={(e) => setT(e.target.value)} placeholder={preset?.placeholder ?? "Shipped the new onboarding flow"} className="h-12 text-[20px]" />
          {win && (
            <Button type="button" variant="outline" size="sm" onClick={() => void sharpen()} disabled={sharpBusy} className="shrink-0" title="Suggest a clearer title with AI">
              {sharpBusy ? "Sharpening…" : "Sharpen ✦"}
            </Button>
          )}
        </div>
      </Field>
      {sharpErr && <p role="alert" className="text-[13px] text-red">{sharpErr}</p>}
      {sharp && (
        <div className="space-y-2 rounded-[12px] bg-card p-4 shadow-[var(--receipt-shadow)]" aria-live="polite">
          <p className="label-mono text-muted-foreground">Suggestion</p>
          <p className="text-[16px] font-semibold tracking-[-0.01em]">{sharp.title}</p>
          {sharp.impact && <p className="text-[14px]">{sharp.impact}</p>}
          {sharp.question && <p className="font-mono text-[12px] text-muted-foreground">{sharp.question}</p>}
          <div className="flex gap-2 pt-1">
            <Button type="button" size="sm" onClick={() => { setT(sharp.title.slice(0, TITLE_MAX)); if (sharp.impact) setImpact(sharp.impact); setSharp(null); }}>Use this</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setSharp(null)}>Dismiss</Button>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date" htmlFor="w-date">
          <Input id="w-date" type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} className="font-mono text-sm" />
        </Field>
        <fieldset className="space-y-1.5">
          <legend className="label-mono text-muted-foreground mb-1.5">Size</legend>
          <div className="flex gap-1" role="radiogroup" aria-label="Size">
            {([1, 2, 3, 4, 5] as Size[]).map((n) => (
              <button key={n} type="button" role="radio" aria-checked={size === n} aria-label={`Size ${n}`} onClick={() => setSize(n)}
                className={cn("min-h-11 min-w-8 text-2xl leading-none transition-colors", n <= size ? "text-red" : "text-muted-foreground/40 hover:text-red")}>★</button>
            ))}
          </div>
        </fieldset>
      </div>
      <fieldset>
        <legend className="label-mono text-muted-foreground mb-1.5">Tags</legend>
        <div className="flex flex-wrap gap-1.5">
          {TAGS.map((tag) => (
            <TextToggle key={tag} on={tags.includes(tag)} onClick={() => setTags((p) => (p.includes(tag) ? p.filter((x) => x !== tag) : [...p, tag]))}>{tag}</TextToggle>
          ))}
        </div>
      </fieldset>
      <Field label={kind === "refund" ? "Learned (optional)" : "Impact (optional)"} htmlFor="w-impact">
        <Textarea id="w-impact" rows={2} value={impact} onChange={(e) => setImpact(e.target.value)} placeholder={kind === "refund" ? "Next time I'd ship behind a flag" : "Cut load time by 40%"} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Who (optional)" htmlFor="w-who">
          <Input id="w-who" value={who} onChange={(e) => setWho(e.target.value)} placeholder="Platform team" />
        </Field>
        <Field label="Link (optional)" htmlFor="w-link">
          <Input id="w-link" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
        </Field>
      </div>
      {kind !== "to_try" && (
        <div className="space-y-1">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-[13px] font-medium">Share to my tabs</span>
            <Switch checked={shared} onCheckedChange={setShared} aria-label="Share to my tabs" />
          </label>
          <p className="label-mono text-muted-foreground normal-case">Visible to everyone in your tabs.</p>
        </div>
      )}
      {error && <p role="alert" className="label-mono text-red">{error}</p>}
      <Perf className="my-4" />
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-2 bg-sheet px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:px-0 sm:pb-0">
        {win ? (
          <Button type="button" variant="ghost" className="text-red" onClick={() => setConfirm(true)}>Delete</Button>
        ) : <span className="label-mono text-muted-foreground hidden sm:inline">⌘/Ctrl + Enter</span>}
        <Button type="submit" disabled={busy} >{busy ? "Saving…" : "Save item"}</Button>
      </div>
      {win && (
        <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Delete this win?" description={`"${win.title}" will be removed from your diary.`}
          confirmLabel="Delete" onConfirm={async () => {
            try { await actions.remove(win.id); toast("Receipt deleted"); onDone(); }
            catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't delete"); }
          }} />
      )}
    </form>
  );
}
