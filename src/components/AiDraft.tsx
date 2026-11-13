import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { aiUsageQuery } from "@/lib/wins-api";
import { AI_DAILY_LIMIT, FORMATS, type DraftFormat } from "@/lib/review-draft";
import { Button } from "@/components/ui/button";
import { TextToggle } from "./Paper";

const MESSAGES: Record<string, string> = {
  daily_limit: "That's 10 drafts for today. Fresh ones tomorrow.",
  busy: "The AI is busy, try again in a minute.",
  credits: "AI credits have run out for this workspace.",
  empty: "No items in this range to draft from.",
  auth: "Sign in again to draft with AI.",
};

/** Controls (format + button + remaining). Output renders via <AiDraftOutput>. */
export function useAiDraft(uid: string | null, from: string, to: string) {
  const qc = useQueryClient();
  const usage = useQuery({ ...aiUsageQuery(uid ?? ""), enabled: !!uid });
  const [format, setFormat] = useState<DraftFormat>("star");
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "streaming" | "done">("idle");
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const left = Math.max(0, AI_DAILY_LIMIT - (usage.data ?? 0));

  const run = async () => {
    abort.current?.abort();
    const ac = new AbortController(); abort.current = ac;
    setText(""); setError(""); setState("loading");
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/review-draft", {
        method: "POST", signal: ac.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ from, to, format }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({})) as { code?: string };
        setError(MESSAGES[j.code ?? ""] ?? "Couldn't write a draft. Try again."); setState("idle");
        return;
      }
      void qc.invalidateQueries({ queryKey: ["ai_usage"] });
      const reader = res.body.getReader(); const dec = new TextDecoder();
      setState("streaming");
      for (;;) { const { done, value } = await reader.read(); if (done) break; setText((t) => t + dec.decode(value, { stream: true })); }
      setState("done");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError("Couldn't write a draft. Try again."); setState("idle");
    } finally { void qc.invalidateQueries({ queryKey: ["ai_usage"] }); }
  };
  return { uid, format, setFormat, text, state, error, left, run, usageReady: usage.isSuccess };
}
type Draft = ReturnType<typeof useAiDraft>;

export function AiDraftControls({ d }: { d: Draft }) {
  if (!d.uid) return (
    <div className="flex justify-center"><Button asChild variant="outline"><Link to="/auth" search={{ redirect: "/review" }}>Sign in to draft with AI</Link></Button></div>
  );
  const busy = d.state === "loading" || d.state === "streaming";
  return (
    <div className="flex flex-col items-center gap-2">
      <div role="radiogroup" aria-label="Draft format" className="flex flex-wrap justify-center gap-1.5">
        {FORMATS.map((f) => <TextToggle key={f.key} role="radio" on={d.format === f.key} onClick={() => d.setFormat(f.key)}>{f.label}</TextToggle>)}
      </div>
      <Button onClick={() => void d.run()} disabled={busy || d.left === 0}>{busy ? "Drafting…" : "Draft with AI"}</Button>
      <p className="text-[12px] text-muted-foreground" aria-live="polite">
        {d.left === 0 ? MESSAGES["daily_limit"] : d.usageReady ? `${d.left} of ${AI_DAILY_LIMIT} drafts left today` : "\u00a0"}
      </p>
      {d.error && <p role="alert" className="text-[13px] text-red">{d.error}</p>}
    </div>
  );
}

export function AiDraftOutput({ d }: { d: Draft }) {
  if (d.state === "idle" && !d.text) return null;
  if (d.state === "loading") return (
    <div role="status" aria-label="Drafting" className="mx-auto w-full max-w-[460px] overflow-hidden">
      <div className="printing mx-auto w-3/4 space-y-2 rounded-[4px] bg-sheet px-5 py-4 shadow-[var(--receipt-shadow)]">
        {[90, 70, 85, 60].map((w, i) => <div key={i} className="h-2 rounded-full bg-rule" style={{ width: `${w}%` }} />)}
      </div>
      <p className="label-mono mt-3 text-center text-muted-foreground">Printing your draft…</p>
    </div>
  );
  const copy = async () => { try { await navigator.clipboard.writeText(d.text); toast.success("Draft copied"); } catch { toast.error("Couldn't copy — your browser blocked it."); } };
  return (
    <section aria-label="AI draft" className="no-print mx-auto w-full max-w-[600px] rounded-[16px] bg-sheet p-6 shadow-[var(--receipt-shadow)]">
      <p className="label-mono mb-3 text-muted-foreground">Draft · check every line before you use it</p>
      <div className="whitespace-pre-wrap text-[14px] leading-relaxed" aria-live="polite">{d.text}{d.state === "streaming" && <span className="animate-pulse">▍</span>}</div>
      <div className="mt-5 flex gap-2">
        <Button variant="outline" size="sm" onClick={copy} disabled={!d.text}>Copy</Button>
        <Button variant="outline" size="sm" onClick={() => void d.run()} disabled={d.state === "streaming" || d.left === 0}>Regenerate</Button>
      </div>
    </section>
  );
}
