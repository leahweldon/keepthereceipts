import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-store";
import { toggleTheme } from "@/lib/theme";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const NAV = [
  { to: "/", label: "diary" },
  { to: "/tabs", label: "tabs" },
  { to: "/review", label: "review" },
  { to: "/about", label: "about" },
] as const;

const linkCls = "label-mono text-muted-foreground hover:text-red underline-offset-[6px] decoration-2 data-[status=active]:text-foreground data-[status=active]:underline data-[status=active]:decoration-red";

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
  const links = (cls = "") => NAV.map((n, i) => (
    <li key={n.to} className={cls}>
      {i > 0 && <span aria-hidden className="mr-3 hidden text-muted-foreground sm:inline">·</span>}
      <Link to={n.to} activeOptions={{ exact: true }} className={linkCls} onClick={() => setMenu(false)}>{n.label}</Link>
    </li>
  ));
  return (
    <header className="no-print border-b-2 border-dashed border-rule">
      <div className="mx-auto flex max-w-[960px] items-center justify-between gap-4 px-4 py-4">
        <Link to="/" className="font-mono text-sm font-bold tracking-[0.06em]">RECEIPTS</Link>
        <nav aria-label="Main" className="hidden sm:block">
          <ul className="flex items-center gap-3">{links()}</ul>
        </nav>
        <div className="flex items-center gap-4">
          <button type="button" onClick={toggleTheme} aria-label="Toggle dark mode" className="font-mono text-base hover:text-red">◐</button>
          <button type="button" className="label-mono hover:text-red sm:hidden" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>Menu</button>
          {ready && (user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="label-mono hover:text-red">Account ▾</DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-[4px] border-[1.5px] border-rule bg-sheet font-mono">
                <DropdownMenuLabel className="label-mono max-w-56 truncate text-muted-foreground normal-case">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-rule" />
                <DropdownMenuItem asChild className="label-mono cursor-pointer focus:text-red"><Link to="/settings">Settings</Link></DropdownMenuItem>
                <DropdownMenuItem className="label-mono cursor-pointer focus:text-red" onSelect={() => void signOut()}>Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : <Link to="/auth" search={{ redirect: undefined }} className="label-mono font-bold hover:text-red">Sign in</Link>)}
        </div>
      </div>
      {menu && (
        <nav aria-label="Main mobile" className="border-t-2 border-dashed border-rule px-4 py-3 sm:hidden">
          <ul className="flex flex-col gap-2">{links()}</ul>
        </nav>
      )}
    </header>
  );
}
