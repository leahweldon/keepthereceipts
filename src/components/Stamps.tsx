import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { STAMPS, type StampKind } from "@/lib/types";
import { addStamp, removeStamp, type Profile, type StampRow } from "@/lib/wins-api";
import { cn } from "@/lib/utils";

export function InkStamp({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("ink-stamp text-[10px]", className)}>{children}</span>;
}

/** Tap-to-toggle stamps on a friend's item. Shows only what you gave — never totals. */
export function StampRow({ winId, userId, stamps }: { winId: string; userId: string; stamps: StampRow[] }) {
  const qc = useQueryClient();
  const mine = new Set(stamps.filter((s) => s.win_id === winId && s.user_id === userId).map((s) => s.kind));
  const m = useMutation({
    mutationFn: ({ kind, on }: { kind: StampKind; on: boolean }) => (on ? addStamp(winId, kind, userId) : removeStamp(winId, kind, userId)),
    onSuccess: (_d, v) => {
      if (v.on && v.kind === "steal") toast.success("Added to your To try list");
      void qc.invalidateQueries({ queryKey: ["tab"] });
      if (v.kind === "steal") void qc.invalidateQueries({ queryKey: ["wins"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't stamp that"),
  });
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-2" role="group" aria-label="Stamps">
      {STAMPS.map((s) => {
        const on = mine.has(s.kind);
        return (
          <button key={s.kind} type="button" aria-pressed={on} disabled={m.isPending}
            onClick={() => m.mutate({ kind: s.kind, on: !on })}
            className={cn("text-[10px] transition-colors disabled:opacity-50",
              on ? "ink-stamp" : "rounded-full bg-paper px-2 py-0.5 font-mono tracking-[0.08em] text-muted-foreground hover:text-red")}>
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

export function StampedBy({ winId, stamps, names }: { winId: string; stamps: StampRow[]; names: Map<string, Profile> }) {
  const who = [...new Set(stamps.filter((s) => s.win_id === winId).map((s) => names.get(s.user_id)?.display_name ?? "someone"))];
  if (!who.length) return null;
  return <span className="label-mono mt-1 block text-muted-foreground normal-case">stamped by {who.join(", ")}</span>;
}
