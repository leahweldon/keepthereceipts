import { forwardRef } from "react";
import type { Win } from "@/lib/types";
import { groupForReceipt } from "@/lib/receipt-format";
import { InkStamp } from "./Stamps";

export const Receipt = forwardRef<HTMLDivElement, { wins: Win[]; rangeLabel: string }>(function Receipt({ wins, rangeLabel }, ref) {
  const groups = groupForReceipt(wins);
  return (
    <div ref={ref} className="receipt-paper print-area mx-auto w-full max-w-sm px-6 py-10 text-[0.8rem] leading-relaxed">
      <header className="text-center">
        <p className="font-headline text-3xl tracking-tight">Receipts</p>
        <p className="mt-1 tracking-widest">PERFORMANCE REVIEW</p>
        <p className="tracking-widest uppercase">{rangeLabel}</p>
      </header>
      <div className="receipt-rule my-4" />
      {groups.length === 0 && <p className="text-center">NO ITEMS IN THIS RANGE</p>}
      {groups.map((g) => (
        <section key={g.tag} className="mb-4">
          <h3 className="mb-1 font-semibold tracking-widest uppercase">{g.tag} ({g.wins.length})</h3>
          <ul>
            {g.wins.map((w) => (
              <li key={w.id} className="flex items-baseline gap-1">
                <span className="min-w-0 break-words">{w.title}{w.kind === "refund" && <InkStamp className="ml-2">Refund</InkStamp>}</span>
                <span aria-hidden className="mx-1 min-w-4 flex-1 overflow-hidden whitespace-nowrap opacity-50">{".".repeat(80)}</span>
                <span className="shrink-0" aria-label={`size ${w.size}`}>{"★".repeat(w.size)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="receipt-rule my-4" />
      <p className="flex justify-between font-semibold tracking-widest"><span>TOTAL:</span><span>{wins.length} WINS</span></p>
      <div className="receipt-rule my-4" />
      <p className="text-center tracking-widest">THANK YOU FOR SHOPPING<br />AT YOUR CAREER</p>
      <p aria-hidden className="mt-4 text-center text-lg tracking-[0.2em] whitespace-nowrap opacity-70">||| || |||| |</p>
    </div>
  );
});
