export const TAGS = ["shipped", "fixed", "led", "mentored", "learned", "spoke", "helped"] as const;
export type Tag = (typeof TAGS)[number];
export type Size = 1 | 2 | 3 | 4 | 5;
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
};
export type Store = { version: 1; wins: Win[] };
export const TITLE_MAX = 80;
