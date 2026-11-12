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

export type WinActions = { save: (w: Win, isNew: boolean) => Promise<void>; remove: (id: string) => Promise<void> };
type Props = { open: boolean; onOpenChange: (o: boolean) => void; win?: Win | null; onSaved?: (id: string) => void; actions: WinActions };

export function WinSheet({ open, onOpenChange, win, onSaved, actions }: Props) {
  const isMobile = useIsMobile();
  const title = win ? "Edit item" : "Add item";
  const desc = "What did you do? Keep it short.";
  const body = <WinForm key={win?.id ?? "new" + String(open)} win={win} actions={actions} onDone={(id) => { onOpenChange(false); if (id) onSaved?.(id); }} />;
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92vh] rounded-t-[16px] border-0 bg-sheet pt-4">
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-[17px] font-semibold tracking-[-0.02em]">{title}</DrawerTitle>
            <DrawerDescription className="text-[13px] text-muted-foreground">{desc}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">{body}</div>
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

function WinForm({ win, onDone, actions }: { win?: Win | null | undefined; onDone: (id?: string) => void; actions: WinActions }) {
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
  const [shared, setShared] = useState(win?.visibility === "shared");
  const [busy, setBusy] = useState(false);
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
        <Input id="w-title" autoFocus maxLength={TITLE_MAX} value={t} onChange={(e) => setT(e.target.value)} placeholder="Shipped the new onboarding flow" className="h-12 text-[20px]" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date" htmlFor="w-date">
          <Input id="w-date" type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} className="font-mono text-sm" />
        </Field>
        <fieldset className="space-y-1.5">
          <legend className="label-mono text-muted-foreground mb-1.5">Size</legend>
          <div className="flex gap-1" role="radiogroup" aria-label="Size">
            {([1, 2, 3, 4, 5] as Size[]).map((n) => (
              <button key={n} type="button" role="radio" aria-checked={size === n} aria-label={`Size ${n}`} onClick={() => setSize(n)}
                className={cn("text-2xl leading-none transition-colors", n <= size ? "text-coral" : "text-rule hover:text-coral")}>★</button>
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
      <div className="flex items-center justify-between gap-2">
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
