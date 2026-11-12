import { forwardRef } from "react";
import type { Win } from "@/lib/types";
import { groupForReceipt } from "@/lib/receipt-format";
import { Perf, ReceiptLine, Stars } from "./Paper";

export const Receipt = forwardRef<HTMLDivElement, { wins: Win[]; rangeLabel: string }>(function Receipt({ wins, rangeLabel }, ref) {
  const groups = groupForReceipt(wins);
  return (
    <div ref={ref} className="zigzag print-area mx-auto w-full max-w-[460px] px-6 sm:px-8">
      <header className="text-center">
        <p className="font-mono text-sm font-semibold tracking-[0.08em] text-red">RECEIPTS</p>
        <p className="label-mono mt-1">Performance review</p>
        <p className="label-mono text-muted-foreground">{rangeLabel}</p>
      </header>
      <Perf />
      {groups.length === 0 && <p className="label-mono text-center">No items in this range</p>}
      {groups.map((g) => (
        <section key={g.tag} className="mb-5">
          <h3 className="label-mono mb-1 font-bold">{g.tag} ({g.wins.length})</h3>
          <ul>
            {g.wins.map((w) => (
              <li key={w.id} className="py-0.5">
                <ReceiptLine title={<>{w.title}{w.kind === "refund" && <span className="chip chip-refund ml-2 align-middle">refund</span>}</>} right={<Stars n={w.size} />} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Perf />
      <p className="flex justify-between font-mono text-[13px] font-semibold tracking-[0.06em]"><span>TOTAL</span><span>{wins.length} {wins.length === 1 ? "ITEM" : "ITEMS"}</span></p>
      <Perf />
      <p className="label-mono text-center text-muted-foreground">Thank you for shopping<br />at your career</p>
      <p aria-hidden className="mt-4 text-center font-mono text-lg tracking-[0.2em] whitespace-nowrap opacity-70">||| || |||| |</p>
    </div>
  );
});
