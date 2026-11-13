import { z } from "zod";

export const AI_DAILY_LIMIT = 10;
export const FORMATS = [
  { key: "star", label: "STAR bullets" },
  { key: "cv", label: "CV bullets" },
  { key: "promo", label: "Promo case" },
] as const;
export type DraftFormat = (typeof FORMATS)[number]["key"];

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const draftRequest = z
  .object({ from: iso, to: iso, format: z.enum(["star", "cv", "promo"]) })
  .strict()
  .refine((v) => v.from <= v.to, { message: "from must be on or before to" });

export type DraftItem = { date: string; title: string; tags: string[]; size: number; impact: string | null; who: string | null; kind: string };

export const SYSTEM_PROMPT = [
  "You help someone write their own performance review from a log of their work.",
  "Write in the first person, plainly and specifically. Use British/Irish spelling (e.g. organised, prioritised, colour).",
  'Never use hype words such as "passionate", "spearheaded", "leveraged", "synergy", "rockstar", "game-changing".',
  "Never invent numbers, metrics, names or outcomes. Use only facts in the items given.",
  'Where a metric would strengthen a point but none is given, write "[add number]" in its place.',
  "Output plain text only, no markdown headings, no preamble, no sign-off.",
].join("\n");

const FORMAT_INSTRUCTION: Record<DraftFormat, string> = {
  star: "Write 4–8 bullets, each starting with \"- \". Each bullet follows STAR: Situation, Task, Action, Result, in one or two sentences.",
  cv: "Write 4–8 concise CV bullets, each starting with \"- \" and a past-tense verb. One line each.",
  promo: "Write a single paragraph (120–200 words) making the case for promotion. Items marked REFUND are mistakes; mention them only briefly as growth or learning points.",
};

export function buildPrompt(items: DraftItem[], format: DraftFormat, from: string, to: string) {
  const used = format === "promo" ? items : items.filter((i) => i.kind !== "refund");
  const lines = used.map((i) => {
    const extra = [i.impact && (i.kind === "refund" ? `learned: ${i.impact}` : `impact: ${i.impact}`), i.who && `with: ${i.who}`].filter(Boolean).join("; ");
    return `- ${i.date}${i.kind === "refund" ? " REFUND" : ""} [${i.tags.join(", ")}] size ${i.size}/5: ${i.title}${extra ? ` (${extra})` : ""}`;
  });
  return { system: SYSTEM_PROMPT, user: `${FORMAT_INSTRUCTION[format]}\n\nPeriod: ${from} to ${to}.\nItems:\n${lines.join("\n")}`, count: used.length };
}

export const SHARPEN_TITLE_MAX = 80;
export const sharpenRequest = z.object({ mode: z.literal("sharpen"), id: z.string().uuid() }).strict();
export const sharpenResult = z.object({
  title: z.string().min(1).transform((s) => s.trim().slice(0, SHARPEN_TITLE_MAX)),
  impact: z.string().transform((s) => s.trim().slice(0, 280)),
  question: z.string().transform((s) => s.trim().slice(0, 160)),
});
export type Sharpened = z.infer<typeof sharpenResult>;

export const SHARPEN_SYSTEM = [
  "You help someone tighten one entry in their work log.",
  "Use British/Irish spelling. Plain and specific, no hype words.",
  "Never invent numbers, metrics, names or outcomes. Use only facts given.",
  'Where a metric would help but none is given, write "[add number]".',
  `Reply with JSON only: {"title": string, "impact": string, "question": string}.`,
  `title: a clearer, impact-first, past-tense title, at most ${SHARPEN_TITLE_MAX} characters.`,
  "impact: one suggested impact line.",
  'question: one short question that would help them add a missing fact, e.g. "Roughly how many users did this affect?"',
].join("\n");

export function buildSharpenPrompt(i: DraftItem) {
  return `Item (${i.kind}${i.kind === "refund" ? ", a mistake and what was learned" : ""}), tags [${i.tags.join(", ")}], size ${i.size}/5\nTitle: ${i.title}\nImpact: ${i.impact ?? "(none)"}\nWith: ${i.who ?? "(none)"}`;
}

/** Pulls the first JSON object out of model text. */
export function parseSharpen(text: string): Sharpened | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { const r = sharpenResult.safeParse(JSON.parse(m[0])); return r.success ? r.data : null; } catch { return null; }
}
