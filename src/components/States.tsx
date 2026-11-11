import { Button } from "@/components/ui/button";

export function LoadingPanel({ label = "Printing…" }: { label?: string }) {
  return (
    <div className="panel animate-pulse p-8 text-center" role="status" aria-live="polite">
      <p className="label-mono text-muted-foreground">{label}</p>
      <div className="receipt-rule mx-auto my-4 max-w-xs opacity-40" />
      <div className="mx-auto h-3 w-2/3 max-w-xs rounded bg-muted" />
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="panel p-8 text-center" role="alert">
      <p className="font-headline text-3xl">Paper jam</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{message}</p>
      {onRetry && <Button variant="outline" className="mt-5 font-mono text-xs uppercase tracking-wider" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
