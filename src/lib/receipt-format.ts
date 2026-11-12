import { TAGS, type Tag, type Win } from "./types";

export function groupForReceipt(wins: Win[]) {
  return TAGS.map((tag) => ({
    tag,
    wins: wins.filter((w) => (w.tags[0] ?? "helped") === tag).sort((a, b) => b.size - a.size || b.date.localeCompare(a.date)),
  })).filter((g) => g.wins.length) as { tag: Tag; wins: Win[] }[];
}

const stars = (n: number) => "★".repeat(n);

export function toMarkdown(wins: Win[], rangeLabel: string) {
  const lines = [`# Performance review — ${rangeLabel}`, "", `**${wins.length} wins**`, ""];
  groupForReceipt(wins).forEach((g) => {
    lines.push(`## ${g.tag.charAt(0).toUpperCase() + g.tag.slice(1)}`, "");
    g.wins.forEach((w) => {
      let l = `- **${w.title}** ${stars(w.size)} (${w.date})`;
      if (w.impact) l += ` — ${w.impact}`;
      if (w.who) l += ` · with ${w.who}`;
      if (w.link) l += ` · [link](${w.link})`;
      lines.push(l);
    });
    lines.push("");
  });
  return lines.join("\n").trim() + "\n";
}

export function toPlainText(wins: Win[], rangeLabel: string, width = 42) {
  const center = (s: string) => " ".repeat(Math.max(0, Math.floor((width - s.length) / 2))) + s;
  const dash = "-".repeat(width);
  const out = [center("RECEIPTS"), center("PERFORMANCE REVIEW"), center(rangeLabel.toUpperCase()), dash];
  groupForReceipt(wins).forEach((g) => {
    out.push(g.tag.toUpperCase());
    g.wins.forEach((w) => {
      const s = stars(w.size);
      const t = w.title.length > width - s.length - 2 ? w.title.slice(0, width - s.length - 3) + "…" : w.title;
      out.push(t + " " + ".".repeat(Math.max(1, width - t.length - s.length - 2)) + " " + s);
    });
    out.push(dash);
  });
  out.push(`TOTAL: ${wins.length} WINS`, dash, center("THANK YOU FOR SHOPPING"), center("AT YOUR CAREER"));
  return out.join("\n");
}

const pad2 = (n: number) => String(n).padStart(2, "0");
/** "ORDER #0042 · 12/11/2026 15:43 · CASHIER: LEAH" */
export function orderLine(total: number, now: Date, cashier: string) {
  const d = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  return `ORDER #${String(total).padStart(4, "0")} · ${d} · CASHIER: ${cashier.toUpperCase()}`;
}
/** "3 ITEMS · 1 PERSON" — singular when exactly one. */
export function tabSubtotal(items: number, people: number) {
  return `${items} ${items === 1 ? "ITEM" : "ITEMS"} · ${people} ${people === 1 ? "PERSON" : "PEOPLE"}`;
}
