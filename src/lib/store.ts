import { TAGS, TITLE_MAX, type Store, type Win } from "./types";

export const STORAGE_KEY = "receipts.v1";
const EMPTY: Store = { version: 1, wins: [] };

function isWin(w: unknown): w is Win {
  if (!w || typeof w !== "object") return false;
  const o = w as { [K in keyof Win]?: unknown };
  const optStr = (v: unknown) => v === undefined || typeof v === "string";
  return (
    typeof o.id === "string" &&
    typeof o.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date) &&
    typeof o.title === "string" && o.title.trim().length > 0 && o.title.length <= TITLE_MAX &&
    Array.isArray(o.tags) && o.tags.every((t) => (TAGS as readonly string[]).includes(t as string)) &&
    typeof o.size === "number" && Number.isInteger(o.size) && o.size >= 1 && o.size <= 5 &&
    typeof o.createdAt === "string" &&
    optStr(o.impact) && optStr(o.who) && optStr(o.link)
  );
}

export function parseStore(raw: unknown): Store | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as { version?: unknown; wins?: unknown };
  if (o.version !== 1 || !Array.isArray(o.wins)) return null;
  if (!o.wins.every(isWin)) return null;
  return { version: 1, wins: o.wins as Win[] };
}

let cache: Store | null = null;
const listeners = new Set<() => void>();

export function load(): Store {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    cache = (s && parseStore(JSON.parse(s))) || EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

export function save(store: Store) {
  cache = store;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage full or blocked */
  }
  listeners.forEach((l) => l());
}

export function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export const getServerSnapshot = () => EMPTY;

export function newId() {
  return crypto.randomUUID();
}

export function upsertWin(win: Win) {
  const s = load();
  const exists = s.wins.some((w) => w.id === win.id);
  save({ version: 1, wins: exists ? s.wins.map((w) => (w.id === win.id ? win : w)) : [win, ...s.wins] });
}
export function deleteWin(id: string) {
  const s = load();
  save({ version: 1, wins: s.wins.filter((w) => w.id !== id) });
}
export function clearAll() {
  save({ version: 1, wins: [] });
}

export function exportJson(store: Store = load()) {
  return JSON.stringify(store, null, 2);
}

/** Merge keeps existing wins; incoming wins with an existing id replace them. */
export function mergeWins(existing: Win[], incoming: Win[]): Win[] {
  const map = new Map(existing.map((w) => [w.id, w]));
  incoming.forEach((w) => map.set(w.id, w));
  return [...map.values()];
}

export function importJson(text: string, mode: "merge" | "replace"): { ok: true; count: number } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't valid JSON." };
  }
  const store = parseStore(parsed);
  if (!store) return { ok: false, error: "That file doesn't look like a Receipts export." };
  const wins = mode === "replace" ? store.wins : mergeWins(load().wins, store.wins);
  save({ version: 1, wins });
  return { ok: true, count: store.wins.length };
}
