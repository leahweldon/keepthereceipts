import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = { ready: boolean; user: User | null };
const SERVER: AuthState = { ready: false, user: null };
let state: AuthState = SERVER;
let started = false;
const listeners = new Set<() => void>();

function set(user: User | null) {
  if (state.ready && state.user?.id === user?.id) return;
  state = { ready: true, user };
  listeners.forEach((l) => l());
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "TOKEN_REFRESHED") return;
    set(session?.user ?? null);
  });
  void supabase.auth.getSession().then(({ data }) => set(data.session?.user ?? null));
}

function subscribe(l: () => void) {
  start();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAuth() {
  return useSyncExternalStore(subscribe, () => state, () => SERVER);
}

const REDIRECT_KEY = "receipts.redirect";
/** Only same-origin relative paths are allowed. */
export const safePath = (p: unknown) => (typeof p === "string" && p.startsWith("/") && !p.startsWith("//") ? p : null);
export function rememberRedirect(path: string) {
  const p = safePath(path);
  if (p) sessionStorage.setItem(REDIRECT_KEY, p);
}
export function takeRedirect() {
  const p = safePath(sessionStorage.getItem(REDIRECT_KEY));
  sessionStorage.removeItem(REDIRECT_KEY);
  return p;
}
