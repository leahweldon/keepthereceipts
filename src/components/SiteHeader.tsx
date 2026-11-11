import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-store";

const NAV = [
  { to: "/", label: "Diary" },
  { to: "/tabs", label: "Tabs" },
  { to: "/review", label: "Review" },
  { to: "/settings", label: "Settings" },
  { to: "/about", label: "About" },
] as const;

const linkCls = "label-mono rounded-md px-2 py-1.5 text-muted-foreground hover:text-foreground data-[status=active]:text-mint";

export function SiteHeader() {
  const { ready, user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };
  return (
    <header className="no-print border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
        <Link to="/" className="font-headline text-lg">Receipts</Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
          <ul className="flex flex-wrap gap-1 sm:gap-3">
            {NAV.map((n) => (
              <li key={n.to}><Link to={n.to} activeOptions={{ exact: true }} className={linkCls}>{n.label}</Link></li>
            ))}
          </ul>
          {ready && (user
            ? <button type="button" onClick={signOut} className={linkCls} title={user.email ?? undefined}>Sign out</button>
            : <Link to="/auth" search={{ redirect: undefined }} className={`${linkCls} text-mint`}>Sign in</Link>)}
        </nav>
      </div>
    </header>
  );
}
