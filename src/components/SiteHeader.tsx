import { Link } from "@tanstack/react-router";

const NAV = [
  { to: "/", label: "Diary" },
  { to: "/review", label: "Review" },
  { to: "/settings", label: "Settings" },
  { to: "/about", label: "About" },
] as const;

export function SiteHeader() {
  return (
    <header className="no-print border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="font-headline text-lg">Receipts</Link>
        <nav aria-label="Main">
          <ul className="flex gap-1 sm:gap-3">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link
                  to={n.to}
                  activeOptions={{ exact: true }}
                  className="label-mono rounded-md px-2 py-1.5 text-muted-foreground hover:text-foreground data-[status=active]:text-mint"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
