import { useEffect, useState } from "react";
import { registerPwa } from "@/lib/pwa";
import { Button } from "@/components/ui/button";

const KEY = "receipts.installHint";
type Platform = "ios" | "android" | null;

export function detectPlatform(ua: string): Platform {
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  return null;
}

export function InstallHint() {
  const [platform, setPlatform] = useState<Platform>(null);
  useEffect(() => {
    registerPwa();
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    let seen = false;
    try { seen = !!localStorage.getItem(KEY); } catch { /* ignore */ }
    if (!standalone && !seen) setPlatform(detectPlatform(navigator.userAgent));
  }, []);
  if (!platform) return null;
  const close = () => { try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ } setPlatform(null); };
  return (
    <div role="dialog" aria-label="Add Receipts to your home screen" className="no-print fixed inset-x-3 bottom-3 z-40 rounded-[16px] bg-sheet p-4 shadow-[var(--receipt-shadow)]">
      <p className="text-[15px] font-semibold tracking-[-0.01em]">Add Receipts to your home screen</p>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {platform === "ios"
          ? "In Safari, tap the Share button, then “Add to Home Screen”."
          : "Open your browser menu (⋮), then tap “Install app” or “Add to Home screen”."}
      </p>
      <div className="mt-3 flex justify-end"><Button size="sm" variant="outline" onClick={close}>Got it</Button></div>
    </div>
  );
}
