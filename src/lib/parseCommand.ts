import { TAGS, TITLE_MAX, type Kind, type Size, type Tag } from "./types";

export const COMMANDS = ["diary", "tabs", "review", "year", "theme", "print"] as const;
export type CommandName = (typeof COMMANDS)[number];

export type ParsedItem = { title: string; tags: Tag[]; size: Size; who?: string; shared: boolean; kind: Kind };
export type ParseResult =
  | { type: "empty" }
  | { type: "command"; command: CommandName }
  | { type: "item"; item: ParsedItem }
  | { type: "error"; errors: string[] };

/** Pure parser for the ⌘K palette. */
export function parseCommand(raw: string): ParseResult {
  let s = raw.trim();
  if (!s) return { type: "empty" };
  if (s.startsWith("/")) {
    const c = s.slice(1).toLowerCase();
    return (COMMANDS as readonly string[]).includes(c)
      ? { type: "command", command: c as CommandName }
      : { type: "error", errors: [`Unknown command /${c}. Try ${COMMANDS.map((x) => "/" + x).join(" ")}`] };
  }
  let kind: Kind = "win";
  if (/^refund:/i.test(s)) { kind = "refund"; s = s.replace(/^refund:/i, "").trim(); }
  const errors: string[] = [];
  const tags: Tag[] = [];
  const words: string[] = [];
  let size: Size = 3, shared = false, who: string | undefined;
  for (const tok of s.split(/\s+/)) {
    if (tok.startsWith("#") && tok.length > 1) {
      const t = tok.slice(1).toLowerCase();
      if ((TAGS as readonly string[]).includes(t)) { if (!tags.includes(t as Tag)) tags.push(t as Tag); }
      else errors.push(`Unknown tag #${t}. Use ${TAGS.map((x) => "#" + x).join(" ")}`);
    } else if (tok.startsWith("!") && tok.length > 1) {
      const n = Number(tok.slice(1));
      if (Number.isInteger(n) && n >= 1 && n <= 5) size = n as Size;
      else errors.push(`Size must be !1 to !5 (got ${tok}).`);
    } else if (tok.startsWith("@") && tok.length > 1) {
      who = who ? `${who}, ${tok.slice(1)}` : tok.slice(1);
    } else if (tok.toLowerCase() === "+share") {
      shared = true;
    } else words.push(tok);
  }
  let title = words.join(" ").slice(0, TITLE_MAX);
  if (title) title = title[0]!.toUpperCase() + title.slice(1);
  if (!title) errors.push("Add a title.");
  if (errors.length) return { type: "error", errors };
  const item: ParsedItem = { title, tags, size, shared, kind };
  if (who) item.who = who;
  return { type: "item", item };
}

export function previewLine(i: ParsedItem): string {
  return [
    i.kind === "refund" ? `Refund: ${i.title}` : i.title,
    i.tags.length ? i.tags.map((t) => t.toUpperCase()).join(", ") : "no tag",
    "★".repeat(i.size),
    i.who ? `with ${i.who}` : null,
    i.shared ? "shared" : "private",
  ].filter(Boolean).join(" · ");
}
