import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { myWinsQuery } from "@/lib/wins-api";
import { makeSampleWins } from "@/lib/sample-data";
import type { Win } from "@/lib/types";

/** The signed-in user's roll from Lovable Cloud, or read-only sample data when signed out. */
export function useRoll(): { status: "loading" | "demo" | "error" | "ready"; wins: Win[]; userId: string | null; error?: Error | undefined; refetch: () => void } {
  const { ready, user } = useAuth();
  const [demo] = useState(() => makeSampleWins());
  const q = useQuery({ ...myWinsQuery(user?.id ?? ""), enabled: !!user });
  if (!ready) return { status: "loading", wins: [], userId: null, refetch: () => {} };
  if (!user) return { status: "demo", wins: demo, userId: null, refetch: () => {} };
  if (q.isError) return { status: "error", wins: [], userId: user.id, error: q.error, refetch: () => void q.refetch() };
  if (!q.data) return { status: "loading", wins: [], userId: user.id, refetch: () => {} };
  return { status: "ready", wins: q.data, userId: user.id, refetch: () => void q.refetch() };
}
