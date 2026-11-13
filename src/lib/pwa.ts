/** The only service-worker registrar. Never registers in dev, preview or iframes. */
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PREVIEW_ROOTS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];

export function swBlocked(hostname: string, search: string, inIframe: boolean, prod: boolean): boolean {
  const h = hostname.toLowerCase();
  const label = h.split(".")[0] ?? "";
  if (!prod || inIframe) return true;
  if (new URLSearchParams(search).get("sw") === "off") return true;
  if (PREVIEW_ROOTS.some((r) => h.endsWith(r)) && (PREVIEW_LABEL.test(label) || /^project--.+-dev$/.test(label))) return true;
  if (h === "lovableproject.com" || h.endsWith(".lovableproject.com")) return true;
  if (h === "lovableproject-dev.com" || h.endsWith(".lovableproject-dev.com")) return true;
  if (h === "beta.lovable.dev" || h.endsWith(".beta.lovable.dev")) return true;
  return false;
}

async function unregisterAppSw() {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.filter((r) => (r.active ?? r.installing ?? r.waiting)?.scriptURL.endsWith("/sw.js")).map((r) => r.unregister()));
}

export function registerPwa() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  let iframe = true;
  try { iframe = window.self !== window.top; } catch { /* cross-origin → iframe */ }
  if (swBlocked(window.location.hostname, window.location.search, iframe, import.meta.env.PROD)) {
    void unregisterAppSw().catch(() => {});
    return;
  }
  void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
}
