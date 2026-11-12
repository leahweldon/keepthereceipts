import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Dashed divider. */
export const Perf = ({ className }: { className?: string }) => <hr className={cn("perf", className)} />;

export const Stars = ({ n }: { n: number }) => (
  <span className="shrink-0 font-mono text-[11px] tracking-[0.1em] text-coral" role="img" aria-label={`size ${n} of 5`}>{"★".repeat(n)}</span>
);

/** One receipt line: optional date | title | dotted leader | right side. */
export function ReceiptLine({ date, title, right, className }: { date?: string; title: ReactNode; right: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline gap-3", className)}>
      {date && <span className="label-mono shrink-0 text-muted-foreground">{date}</span>}
      <span className="min-w-0 font-mono text-[13px] leading-snug break-words">{title}</span>
      <span aria-hidden className="leader" />
      {right}
    </div>
  );
}

/** Pill toggle; active = ink fill. */
export function TextToggle({ on, onClick, children, role, className }: { on: boolean; onClick: () => void; children: ReactNode; role?: "radio"; className?: string }) {
  return (
    <button type="button" role={role} aria-pressed={role ? undefined : on} aria-checked={role ? on : undefined} onClick={onClick}
      className={cn("rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors",
        on ? "bg-foreground text-background" : "bg-sheet text-muted-foreground hover:text-red", className)}>
      {children}
    </button>
  );
}

export function PageHead({ children, sub, align = "left" }: { children: ReactNode; sub?: ReactNode; align?: "left" | "center" }) {
  return (
    <header className={align === "center" ? "text-center" : undefined}>
      <h1 className="font-headline text-[40px] sm:text-[48px]">{children}</h1>
      {sub && <p className={cn("mt-3 max-w-md text-sm text-muted-foreground", align === "center" && "mx-auto")}>{sub}</p>}
    </header>
  );
}
