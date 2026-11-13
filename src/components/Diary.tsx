import { useState } from "react";
import { TAGS, type Tag, type Win } from "@/lib/types";
import { groupByMonth, parseISO } from "@/lib/stats";
import { StampedBy } from "./Stamps";
import { TextToggle } from "./Paper";
import type { Profile, StampRow } from "@/lib/wins-api";
import { cn } from "@/lib/utils";

type StampInfo = { stamps: StampRow[]; names: Map<string, Profile> };
export const ddmm = (iso: string) => { const d = parseISO(iso); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`; };
const dotDate = (iso: string) => ddmm(iso).replace("/", ".");

export function WinLine({ w, n, onEdit, stamps, fresh }: { w: Win; n?: number; onEdit?: ((w: Win) => void) | undefined; stamps?: StampInfo | undefined; fresh?: boolean }) {
  const refund = w.kind === "refund";
  return (
    <li className={fresh ? "animate-paper-feed" : undefined}>
      <button type="button" onClick={() => onEdit?.(w)} disabled={!onEdit}
        className="grid w-full grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 rounded-[8px] px-2 py-2 text-left transition-colors enabled:hover:bg-sheet/70 disabled:cursor-default sm:grid-cols-[1.75rem_1fr_auto_auto]">
        <span className={cn("font-mono text-[11px]", refund ? "text-red" : "text-muted-foreground")}>{refund ? "↺" : String(n ?? 0).padStart(2, "0")}</span>
        <span className="min-w-0 text-[13px] leading-snug">
          <span className={refund ? "text-muted-foreground" : undefined}>{w.title}</span>
          {w.visibility === "shared" && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-success align-middle" role="img" aria-label="shared" />}
          {refund && w.impact && <span className="serif-accent ml-1.5 text-[14px]">— {w.impact}</span>}
          {stamps && <StampedBy winId={w.id} stamps={stamps.stamps} names={stamps.names} />}
        </span>
        <span className="col-start-2 flex items-center gap-2 sm:contents">
          <span>{refund ? <span className="chip chip-refund">refund</span> : w.tags[0] && <span className="chip">{w.tags[0]}</span>}</span>
          <span className="font-mono text-[11px] text-muted-foreground">{dotDate(w.date)}</span>
        </span>
      </button>
    </li>
  );
}

export function Diary({ wins, onEdit, freshId, stamps, filter, setFilter }: {
  wins: Win[]; onEdit?: ((w: Win) => void) | undefined; freshId?: string | null; stamps?: StampInfo | undefined;
  filter: Tag | null; setFilter: (t: Tag | null) => void;
}) {
  const [showFilter, setShowFilter] = useState(false);
  const shown = filter ? wins.filter((w) => w.tags.includes(filter)) : wins;
  const groups = groupByMonth(shown);
  let n = 0;
  const filterBtn = (
    <button type="button" aria-expanded={showFilter} onClick={() => setShowFilter((s) => !s)} className="label-mono text-muted-foreground hover:text-red">
      Filter: <span className={filter ? "text-red" : "text-foreground"}>{filter ?? "all"}</span>
    </button>
  );
  return (
    <div className="space-y-6">
      {showFilter && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by tag">
          <TextToggle on={!filter} onClick={() => setFilter(null)}>All</TextToggle>
          {TAGS.map((t) => <TextToggle key={t} on={filter === t} onClick={() => setFilter(filter === t ? null : t)}>{t}</TextToggle>)}
        </div>
      )}
      {groups.length === 0 && <div className="flex justify-between"><span className="label-mono text-muted-foreground">No items with that tag</span>{filterBtn}</div>}
      {groups.map((g, i) => (
        <section key={g.key} aria-labelledby={`m-${g.key}`}>
          <div className="mb-1 flex items-center justify-between px-2">
            <h3 id={`m-${g.key}`} className="label-mono text-muted-foreground">{g.label}</h3>
            {i === 0 && filterBtn}
          </div>
          <ul>{g.wins.map((w) => <WinLine key={w.id} w={w} n={++n} onEdit={onEdit} stamps={stamps} fresh={w.id === freshId} />)}</ul>
        </section>
      ))}
    </div>
  );
}
