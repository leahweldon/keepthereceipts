import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-store";
import { myProfileQuery, NAME_MAX, setDisplayName } from "@/lib/wins-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** First sign-in: ask for a display name before showing the app. */
export function NameGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.id ?? "";
  const p = useQuery({ ...myProfileQuery(uid), enabled: !!uid });
  if (uid && p.data && !p.data.name_set) return <NameCard uid={uid} initial={p.data.display_name} />;
  return <>{children}</>;
}

function NameCard({ uid, initial }: { uid: string; initial: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial.slice(0, NAME_MAX));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await setDisplayName(uid, name); await qc.invalidateQueries(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Couldn't save"); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="mx-auto mt-10 max-w-sm rounded-[16px] bg-sheet px-7 py-8 text-center shadow-[var(--receipt-shadow)]">
      <h1 className="font-headline text-[26px]">What should friends <em>call you?</em></h1>
      <Input autoFocus value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} aria-label="Display name" className="mt-6" placeholder="Your name" />
      {err && <p role="alert" className="mt-2 text-[13px] text-muted-foreground">{err}</p>}
      <Button type="submit" disabled={busy} className="mt-5">{busy ? "Saving…" : "Continue"}</Button>
    </form>
  );
}
