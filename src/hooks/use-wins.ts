import { useSyncExternalStore } from "react";
import { getServerSnapshot, load, subscribe } from "@/lib/store";

export function useWins() {
  return useSyncExternalStore(subscribe, load, getServerSnapshot).wins;
}
