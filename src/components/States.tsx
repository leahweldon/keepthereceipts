import { Button } from "@/components/ui/button";

export function LoadingPanel({ label = "Printing…" }: { label?: string }) {
  return (
    <div className="animate-pulse py-10 text-center" role="status" aria-live="polite">
      <p className="label-mono text-muted-foreground">{label}</p>
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="py-10 text-center" role="alert">
      <p className="label-mono text-red">Something jammed</p>
      <p className="mx-auto mt-2 max-w-sm text-muted-foreground">{message}</p>
      {onRetry && <Button variant="outline" className="mt-5" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
