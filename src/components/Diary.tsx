import type { Win } from "@/lib/types";
import { fmtShort, groupByMonth } from "@/lib/stats";
import { TagChip } from "./TagChip";
import { SizeDots } from "./SizeDots";

export function Diary({ wins, onEdit, freshId }: { wins: Win[]; onEdit: (w: Win) => void; freshId?: string | null }) {
  return (
    <div className="space-y-8">
      {groupByMonth(wins).map((g) => (
        <section key={g.key} aria-labelledby={`m-${g.key}`}>
          <h3 id={`m-${g.key}`} className="label-mono mb-3 flex items-center gap-3 text-muted-foreground">
            {g.label} <span className="h-px flex-1 bg-border" /> {g.wins.length}
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {g.wins.map((w) => (
              <li key={w.id} className={w.id === freshId ? "animate-slide-in" : undefined}>
                <button type="button" onClick={() => onEdit(w)}
                  className="panel group flex h-full w-full flex-col gap-3 p-4 text-left transition-colors hover:border-mint/50">
                  <div className="flex items-center justify-between">
                    <time dateTime={w.date} className="label-mono text-muted-foreground">{fmtShort(w.date)}</time>
                    <SizeDots size={w.size} />
                  </div>
                  <p className="font-medium leading-snug">{w.title}</p>
                  {w.impact && <p className="text-sm text-muted-foreground line-clamp-2">{w.impact}</p>}
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {w.tags.map((t) => <TagChip key={t} tag={t} small />)}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
