import { cn } from "@/lib/utils";
export function SizeDots({ size }: { size: number }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`Size ${size} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cn("size-2 rounded-full border border-mint/60", i <= size ? "bg-mint" : "bg-transparent")} />
      ))}
    </span>
  );
}
