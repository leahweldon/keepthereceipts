import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Dashed "perforation" divider. */
export const Perf = ({ className }: { className?: string }) => <hr className={cn("perf", className)} />;

export const Stars = ({ n }: { n: number }) => (
  <span className="shrink-0 font-mono text-red" role="img" aria-label={`size ${n} of 5`}>{"★".repeat(n)}</span>
);

/** One receipt line: optional date | title | dotted leader | right side. */
export function ReceiptLine({ date, title, right, className }: { date?: string; title: ReactNode; right: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline gap-3", className)}>
      {date && <span className="label-mono shrink-0 text-muted-foreground">{date}</span>}
      <span className="min-w-0 font-serif text-[19px] leading-snug break-words">{title}</span>
      <span aria-hidden className="leader" />
      {right}
    </div>
  );
}

/** Mono text toggle; active = red + underline. */
export function TextToggle({ on, onClick, children, role, className }: { on: boolean; onClick: () => void; children: ReactNode; role?: "radio"; className?: string }) {
  return (
    <button type="button" role={role} aria-pressed={role ? undefined : on} aria-checked={role ? on : undefined} onClick={onClick}
      className={cn("label-mono py-1 underline-offset-4 decoration-2 transition-colors",
        on ? "text-red underline decoration-red" : "text-muted-foreground hover:text-red", className)}>
      {children}
    </button>
  );
}

export function PageHead({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="text-center">
      <h1 className="font-headline text-[40px]">{children}</h1>
      {sub && <p className="mx-auto mt-3 max-w-md text-muted-foreground">{sub}</p>}
    </header>
  );
}
