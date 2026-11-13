import { isoWeek } from "./week";

export const SPECIALS = [
  "Something you learned",
  "A small win you nearly didn't log",
  "Someone who helped you",
  "A refund: something that didn't work",
  "A question you finally asked",
  "A bug you squashed",
  "Something you made simpler",
  "A thing you taught someone",
  "A decision you're glad you made",
  "Something you shipped, however tiny",
  "A meeting you made better",
  "Something you'd do again",
] as const;

/** Same prompt for everyone all ISO week; rotates every Monday. */
export function specialFor(d: Date): string {
  const { week, year } = isoWeek(d);
  return SPECIALS[(year * 53 + week) % SPECIALS.length]!;
}
