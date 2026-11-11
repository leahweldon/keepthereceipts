import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { rememberRedirect, safePath, takeRedirect, useAuth } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => ({ redirect: safePath(s['redirect']) ?? undefined }),
  head: () => ({
    meta: [
      { title: "Sign in — Receipts" },
      { name: "description", content: "Sign in to keep your receipts and share them with your tabs." },
      { property: "og:title", content: "Sign in — Receipts" },
      { property: "og:description", content: "Sign in to keep your receipts and share them with your tabs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const { redirect } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => { if (redirect) rememberRedirect(redirect); }, [redirect]);
  useEffect(() => {
    if (user) void navigate({ to: takeRedirect() ?? "/", replace: true });
  }, [user, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email, password: pw,
          options: { emailRedirectTo: window.location.origin, data: { full_name: name.trim() || undefined } },
        });
        if (error) throw error;
        if (!data.session) setSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };
  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) toast.error(r.error.message ?? "Google sign-in failed");
  };

  return (
    <div className="mx-auto max-w-sm space-y-6 pt-6">
      <header className="text-center">
        <p className="label-mono text-mint">Start your own roll</p>
        <h1 className="font-headline mt-2 text-5xl">{mode === "in" ? "Sign in" : "Sign up"}</h1>
      </header>
      {sent ? (
        <div className="panel p-6 text-center">
          <p className="font-headline text-2xl">Check your email</p>
          <p className="mt-2 text-sm text-muted-foreground">We sent a confirmation link to {email}. Open it to finish signing up.</p>
        </div>
      ) : (
        <div className="panel space-y-4 p-6">
          <button type="button" onClick={google}
            className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3]">
            <GoogleG /> Continue with Google
          </button>
          <div className="label-mono flex items-center gap-3 text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
          <form onSubmit={submit} className="space-y-3">
            {mode === "up" && (
              <label className="block space-y-1.5"><span className="label-mono text-muted-foreground">Name</span>
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" /></label>
            )}
            <label className="block space-y-1.5"><span className="label-mono text-muted-foreground">Email</span>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            <label className="block space-y-1.5"><span className="label-mono text-muted-foreground">Password</span>
              <Input type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} /></label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full font-mono text-xs uppercase tracking-wider">{busy ? "…" : mode === "in" ? "Sign in" : "Create account"}</Button>
          </form>
          <button type="button" className="label-mono w-full text-center text-muted-foreground hover:text-foreground" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); }}>
            {mode === "in" ? "New here? Sign up" : "Have an account? Sign in"}
          </button>
        </div>
      )}
    </div>
  );
}
