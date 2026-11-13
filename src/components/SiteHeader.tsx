import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-store";
import { toggleTheme } from "@/lib/theme";
import { OPEN_PALETTE } from "./CommandPalette";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const NAV = [
  { to: "/", label: "Diary" },
  { to: "/tabs", label: "Tabs" },
  { to: "/review", label: "Review" },
  { to: "/about", label: "About" },
] as const;

const linkCls = "text-[13px] text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground data-[status=active]:font-medium";
const dublin = () => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Dublin", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

function DublinClock() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => { setT(dublin()); const i = setInterval(() => setT(dublin()), 15_000); return () => clearInterval(i); }, []);
  return (
    <span className="hidden items-center gap-1.5 sm:inline-flex" title="Dublin time">
      <span aria-hidden className="size-1.5 rounded-full bg-success" />
      <time className="font-mono text-[11px] text-muted-foreground">{t ?? "--:--"}</time>
    </span>
  );
}

export function SiteHeader() {
  const { ready, user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };
  const links = () => NAV.map((n) => (
    <li key={n.to}><Link to={n.to} activeOptions={{ exact: true }} className={linkCls} onClick={() => setMenu(false)}>{n.label}</Link></li>
  ));
  return (
    <header className="no-print">
      <div className="mx-auto grid max-w-[1040px] grid-cols-[1fr_auto] items-center gap-4 px-5 py-5 sm:grid-cols-[1fr_auto_1fr]">
        <Link to="/" className="text-[17px] font-semibold tracking-[-0.03em]">receipts<span className="text-coral">.</span></Link>
        <nav aria-label="Main" className="hidden sm:block">
          <ul className="flex items-center gap-6">{links()}</ul>
        </nav>
        <div className="flex items-center justify-end gap-4">
          <DublinClock />
          <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE))} aria-label="Open command palette"
            className="hidden rounded-full bg-sheet px-2 py-0.5 font-mono text-[11px] text-muted-foreground hover:text-foreground sm:inline-block">⌘K</button>
          <button type="button" onClick={toggleTheme} aria-label="Toggle dark mode" className="grid min-h-11 min-w-11 place-items-center text-[15px] text-muted-foreground hover:text-foreground sm:min-h-0 sm:min-w-0">◐</button>
          <button type="button" className="min-h-11 px-2 text-[13px] sm:hidden" aria-expanded={menu} aria-controls="mobile-nav" onClick={() => setMenu((m) => !m)}>Menu</button>
          {ready && (user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="text-[13px] hover:text-red">Account ▾</DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-[12px] border-0 bg-sheet shadow-[var(--receipt-shadow)]">
                <DropdownMenuLabel className="label-mono max-w-56 truncate text-muted-foreground normal-case">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-rule" />
                <DropdownMenuItem asChild className="cursor-pointer text-[13px] focus:text-red"><Link to="/settings">Settings</Link></DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-[13px] focus:text-red" onSelect={() => void signOut()}>Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : <Link to="/auth" search={{ redirect: undefined }} className="text-[13px] font-medium hover:text-red">Sign in</Link>)}
        </div>
      </div>
      {menu && (
        <nav id="mobile-nav" aria-label="Main mobile" className="mx-5 mb-2 rounded-[14px] bg-sheet px-4 py-3 sm:hidden">
          <ul className="flex flex-col">{NAV.map((n) => (
            <li key={n.to}><Link to={n.to} activeOptions={{ exact: true }} className={`${linkCls} flex min-h-11 items-center`} onClick={() => setMenu(false)}>{n.label}</Link></li>
          ))}</ul>
        </nav>
      )}
    </header>
  );
}
