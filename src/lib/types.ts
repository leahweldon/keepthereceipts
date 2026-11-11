export const TAGS = ["shipped", "fixed", "led", "mentored", "learned", "spoke", "helped"] as const;
export type Tag = (typeof TAGS)[number];
export type Size = 1 | 2 | 3 | 4 | 5;
export type Kind = "win" | "refund" | "to_try";
export type Visibility = "private" | "shared";
export type StampKind = "nice" | "paid" | "steal" | "same";
export const STAMPS: { kind: StampKind; label: string }[] = [
  { kind: "nice", label: "NICE" },
  { kind: "paid", label: "PAID ✓" },
  { kind: "steal", label: "STEAL THIS" },
  { kind: "same", label: "SAME" },
];
export type Win = {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  impact?: string | undefined;
  who?: string | undefined;
  link?: string | undefined;
  tags: Tag[];
  size: Size;
  createdAt: string;
  kind?: Kind | undefined;
  visibility?: Visibility | undefined;
  userId?: string | undefined;
  sourceWinId?: string | undefined;
};
export type Store = { version: 1; wins: Win[] };
export const TITLE_MAX = 80;
export const TAB_MAX_MEMBERS = 20;

export const tryTitle = (title: string) => `TRY: ${title}`.slice(0, TITLE_MAX);
export const isWinItem = (w: Win) => (w.kind ?? "win") !== "to_try";
