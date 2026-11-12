import { useState } from "react";
import { TAGS, type Tag, type Win } from "@/lib/types";
import { groupByMonth, parseISO } from "@/lib/stats";
import { InkStamp, StampedBy } from "./Stamps";
import { ReceiptLine, Stars, TextToggle } from "./Paper";
import type { Profile, StampRow } from "@/lib/wins-api";

type StampInfo = { stamps: StampRow[]; names: Map<string, Profile> };
export const ddmm = (iso: string) => { const d = parseISO(iso); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`; };

export function WinLine({ w, onEdit, stamps, fresh }: { w: Win; onEdit?: ((w: Win) => void) | undefined; stamps?: StampInfo | undefined; fresh?: boolean }) {
  return (
    <li className={fresh ? "animate-slide-in" : undefined}>
      <button type="button" onClick={() => onEdit?.(w)} disabled={!onEdit} className="group block w-full py-2 text-left disabled:cursor-default">
        <ReceiptLine date={ddmm(w.date)} right={<Stars n={w.size} />}
          title={<span className="group-enabled:group-hover:text-red">{w.title}{w.kind === "refund" && <InkStamp className="ml-2 align-middle">Refund</InkStamp>}</span>} />
        <p className="label-mono mt-0.5 pl-[3.6rem] text-muted-foreground">
          {w.tags.join(" · ")}{w.impact && <span className="normal-case"> · {w.impact}</span>}
          {w.visibility === "shared" && <span className="ml-2 border border-rule px-1 text-[0.6rem]">Shared</span>}
        </p>
        {stamps && <div className="pl-[3.6rem]"><StampedBy winId={w.id} stamps={stamps.stamps} names={stamps.names} /></div>}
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
  const filterBtn = (
    <button type="button" aria-expanded={showFilter} onClick={() => setShowFilter((s) => !s)} className="label-mono text-muted-foreground hover:text-red">
      Filter: <span className={filter ? "text-red" : undefined}>{filter ?? "all"}</span>
    </button>
  );
  return (
    <div className="space-y-6">
      {showFilter && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1" role="group" aria-label="Filter by tag">
          <TextToggle on={!filter} onClick={() => setFilter(null)}>All</TextToggle>
          {TAGS.map((t) => <TextToggle key={t} on={filter === t} onClick={() => setFilter(filter === t ? null : t)}>{t}</TextToggle>)}
        </div>
      )}
      {groups.length === 0 && <div className="flex justify-between"><span className="label-mono text-muted-foreground">No items with that tag</span>{filterBtn}</div>}
      {groups.map((g, i) => (
        <section key={g.key} aria-labelledby={`m-${g.key}`}>
          <div className="mb-2 flex items-center justify-between">
            <h3 id={`m-${g.key}`} className="label-mono text-muted-foreground">{g.label}</h3>
            {i === 0 && filterBtn}
          </div>
          <ul>{g.wins.map((w) => <WinLine key={w.id} w={w} onEdit={onEdit} stamps={stamps} fresh={w.id === freshId} />)}</ul>
        </section>
      ))}
    </div>
  );
}
