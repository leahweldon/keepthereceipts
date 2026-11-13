import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Kind, Size, StampKind, Tag, Visibility, Win } from "./types";

type Row = Database["public"]["Tables"]["wins"]["Row"];
type Insert = Database["public"]["Tables"]["wins"]["Insert"];

export function rowToWin(r: Row): Win {
  return {
    id: r.id, date: r.date, title: r.title, tags: (r.tags ?? []) as Tag[], size: r.size as Size,
    impact: r.impact ?? undefined, who: r.who ?? undefined, link: r.link ?? undefined,
    createdAt: r.created_at, kind: r.kind as Kind, visibility: r.visibility as Visibility,
    userId: r.user_id, sourceWinId: r.source_win_id ?? undefined,
  };
}

function toInsert(w: Win, userId: string): Insert {
  return {
    date: w.date, title: w.title, tags: w.tags, size: w.size,
    impact: w.impact ?? null, who: w.who ?? null, link: w.link ?? null,
    kind: w.kind ?? "win", visibility: w.kind === "to_try" ? "private" : w.visibility ?? "private",
    user_id: userId,
  };
}

const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export const myWinsQuery = (uid: string) =>
  queryOptions({
    queryKey: ["wins", "mine", uid],
    queryFn: async () => {
      const { data, error } = await supabase.from("wins").select("*").eq("user_id", uid)
        .order("date", { ascending: false }).order("created_at", { ascending: false }).limit(1000);
      fail(error);
      return (data ?? []).map(rowToWin);
    },
  });

export async function saveCloudWin(w: Win, userId: string, isNew: boolean) {
  const row = toInsert(w, userId);
  const { error } = isNew
    ? await supabase.from("wins").insert({ ...row, id: w.id })
    : await supabase.from("wins").update(row).eq("id", w.id);
  fail(error);
}
export async function deleteCloudWin(id: string) {
  fail((await supabase.from("wins").delete().eq("id", id)).error);
}
/** Imports always land private, with fresh ids. */
export async function insertPrivate(wins: Win[], userId: string) {
  if (!wins.length) return;
  const rows = wins.map((w) => ({ ...toInsert({ ...w, visibility: "private" }, userId), created_at: w.createdAt }));
  fail((await supabase.from("wins").insert(rows)).error);
}
export async function deleteAllMine(userId: string) {
  fail((await supabase.from("wins").delete().eq("user_id", userId)).error);
}

// ---- tabs ----
export type TabRow = Database["public"]["Tables"]["tabs"]["Row"];
export type Profile = { id: string; display_name: string; handle: string };

export const myTabsQuery = (uid: string) =>
  queryOptions({
    queryKey: ["tabs", uid],
    queryFn: async () => {
      const { data, error } = await supabase.from("tabs").select("*, tab_members(count)").order("created_at", { ascending: false });
      fail(error);
      return (data ?? []).map((t) => ({ ...t, members: (t.tab_members as unknown as { count: number }[])[0]?.count ?? 0 }));
    },
  });

export const tabQuery = (tabId: string) =>
  queryOptions({
    queryKey: ["tab", tabId],
    queryFn: async () => {
      const { data: tab, error } = await supabase.from("tabs").select("*").eq("id", tabId).maybeSingle();
      fail(error);
      if (!tab) return null;
      const { data: m, error: me } = await supabase.from("tab_members").select("user_id, joined_at").eq("tab_id", tabId).order("joined_at");
      fail(me);
      const ids = (m ?? []).map((x) => x.user_id);
      const profiles = await fetchProfiles(ids);
      return { tab, members: ids.map((id) => profiles.get(id) ?? { id, display_name: "Someone", handle: "" }) };
    },
  });

export async function fetchProfiles(ids: string[]) {
  const map = new Map<string, Profile>();
  if (!ids.length) return map;
  const { data, error } = await supabase.from("profiles").select("id, display_name, handle").in("id", [...new Set(ids)]);
  fail(error);
  (data ?? []).forEach((p) => map.set(p.id, p));
  return map;
}

export type StampRow = { win_id: string; user_id: string; kind: StampKind };
export async function fetchStamps(winIds: string[]): Promise<StampRow[]> {
  if (!winIds.length) return [];
  const { data, error } = await supabase.from("stamps").select("win_id, user_id, kind").in("win_id", winIds);
  fail(error);
  return (data ?? []) as StampRow[];
}

export const tabWeekQuery = (tabId: string, memberIds: string[], from: string, to: string) =>
  queryOptions({
    queryKey: ["tab", tabId, "week", from, memberIds.join(",")],
    queryFn: async () => {
      if (!memberIds.length) return { wins: [] as Win[], stamps: [] as StampRow[], names: new Map<string, Profile>() };
      const { data, error } = await supabase.from("wins").select("*").in("user_id", memberIds)
        .eq("visibility", "shared").in("kind", ["win", "refund"]).gte("date", from).lte("date", to)
        .order("date").order("created_at");
      fail(error);
      const wins = (data ?? []).map(rowToWin);
      const stamps = await fetchStamps(wins.map((w) => w.id));
      const names = await fetchProfiles(stamps.map((s) => s.user_id));
      return { wins, stamps, names };
    },
  });

/** Stamps on my own shared items, with stamper names. */
export const myStampsQuery = (uid: string, winIds: string[]) =>
  queryOptions({
    queryKey: ["stamps", "mine", uid, winIds.join(",")],
    queryFn: async () => {
      const stamps = await fetchStamps(winIds);
      return { stamps, names: await fetchProfiles(stamps.map((s) => s.user_id)) };
    },
  });

export async function createTab(name: string) {
  const { data, error } = await supabase.rpc("create_tab", { _name: name });
  fail(error);
  return data as unknown as TabRow;
}
export async function joinTab(code: string) {
  const { data, error } = await supabase.rpc("join_tab", { _code: code });
  fail(error);
  return data as string;
}
export async function addStamp(winId: string, kind: StampKind, userId: string) {
  if (kind === "steal") return void fail((await supabase.rpc("steal_win", { _win: winId })).error);
  fail((await supabase.from("stamps").insert({ win_id: winId, kind, user_id: userId })).error);
}
export async function removeStamp(winId: string, kind: StampKind, userId: string) {
  fail((await supabase.from("stamps").delete().eq("win_id", winId).eq("kind", kind).eq("user_id", userId)).error);
}

export const NAME_MAX = 30;
export const myProfileQuery = (uid: string) =>
  queryOptions({
    queryKey: ["profile", uid],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, display_name, name_set").eq("id", uid).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export async function setDisplayName(uid: string, name: string) {
  const n = name.trim().slice(0, NAME_MAX);
  if (!n) throw new Error("Type a name first.");
  const { error } = await supabase.from("profiles").update({ display_name: n, name_set: true }).eq("id", uid);
  if (error) throw error;
}

export const aiUsageQuery = (uid: string) =>
  queryOptions({
    queryKey: ["ai_usage", uid],
    queryFn: async () => {
      const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin" }).format(new Date());
      const { data, error } = await supabase.from("ai_usage").select("count").eq("user_id", uid).eq("day", day).maybeSingle();
      if (error) throw error;
      return data?.count ?? 0;
    },
  });
