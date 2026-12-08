import { isWinItem, type Win } from "./types";
import { toISO, weekBuckets } from "./stats";

type Dot = { x: number; y: number; radius: number; alpha: number; halo: boolean; dx: number; dy: number; vx: number; vy: number };
type Palette = { ink: string; halo: string; coral: string; empty: string };

/** Sample a zigzag receipt, leaving four blank lines, on a six-pixel grid. */
export function receiptDots(width: number, height: number): Dot[] {
  const scale = Math.min(1, height / 240, width / 240);
  const rw = 138 * scale, rh = 192 * scale;
  const left = (width - rw) / 2, top = (height - rh) / 2;
  const dots: Dot[] = [];
  const haloReach = 32 * scale;
  for (let y = 3; y < height; y += 6) {
    for (let x = 3; x < width; x += 6) {
      const u = (x - left) / scale, v = (y - top) / scale;
      const tooth = 7 * (1 - Math.abs((u % 18) / 9 - 1));
      const body = u >= 0 && u <= 138 && v >= tooth && v <= 192 - tooth;
      const gap = u > 22 && u < 116 && [42, 72, 102, 132].some((line) => Math.abs(v - line) < 5);
      const distance = Math.hypot(Math.max(left - x, 0, x - left - rw), Math.max(top - y, 0, y - top - rh));
      if (body && !gap) {
        dots.push({ x, y, radius: 2.3 * Math.max(.65, scale), alpha: 1, halo: false, dx: 0, dy: 0, vx: 0, vy: 0 });
      } else if (!body && distance > 0 && distance < haloReach) {
        dots.push({ x, y, radius: 1.25 * Math.max(.65, scale), alpha: .55 * (1 - distance / haloReach) ** 2, halo: true, dx: 0, dy: 0, vx: 0, vy: 0 });
      }
    }
  }
  return dots;
}

/** Oldest first; actual counts remain available even when the drawing caps at four. */
export function activityColumns(wins: Win[], now: Date) {
  return weekBuckets(wins.filter(isWinItem), now, 13).map((bucket, i) => ({
    from: toISO(bucket.start), count: bucket.count, filled: Math.min(4, bucket.count), coral: i >= 11,
  }));
}

function palette(canvas: HTMLCanvasElement): Palette {
  const css = getComputedStyle(canvas);
  return {
    ink: css.getPropertyValue("--halftone-ink").trim(),
    halo: css.getPropertyValue("--halftone-halo").trim(),
    coral: css.getPropertyValue("--halftone-coral").trim(),
    empty: css.getPropertyValue("--halftone-empty").trim(),
  };
}

function sizeCanvas(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

/** Browser-only lifecycle: callers start from an effect and dispose on unmount. */
export function mountReceipt(canvas: HTMLCanvasElement) {
  let { ctx, width, height } = sizeCanvas(canvas);
  let dots = receiptDots(width, height);
  let colours = palette(canvas);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = motion.matches, visible = false, frame = 0, lastTime = 0, phase = 0;
  let printY = reduced ? height : 0;
  let pointer: { x: number; y: number } | null = null;
  const draw = (time: number) => {
    frame = 0;
    if (!ctx) return;
    const step = lastTime ? Math.min(2, (time - lastTime) / (1000 / 60)) : 1;
    lastTime = time;
    if (!reduced) { phase += step / 60; printY = Math.min(height, printY + 2 * step); }
    ctx.clearRect(0, 0, width, height);
    const printRow = Math.floor(printY / 6) * 6 + 3;
    for (const dot of dots) {
      if (dot.y > printY) continue;
      if (!reduced) {
        let fx = 0, fy = 0;
        if (pointer) {
          const x = dot.x - pointer.x, y = dot.y - pointer.y, distance = Math.hypot(x, y);
          if (distance < 44) {
            const force = (1 - distance / 44) * 2;
            fx = (distance ? x / distance : 1) * force;
            fy = (distance ? y / distance : 0) * force;
          }
        }
        dot.vx = (dot.vx + fx - dot.dx * .055) * .82;
        dot.vy = (dot.vy + fy - dot.dy * .055) * .82;
        dot.dx += dot.vx; dot.dy += dot.vy;
      }
      ctx.globalAlpha = dot.alpha;
      ctx.fillStyle = !reduced && printY < height && Math.abs(dot.y - printRow) < 3.1
        ? colours.coral : dot.halo ? colours.halo : colours.ink;
      const pulse = reduced ? 1 : 1 + .06 * Math.sin(phase * 1.6 + dot.y * .025 + dot.x * .013);
      ctx.beginPath();
      ctx.arc(dot.x + (reduced ? 0 : dot.dx), dot.y + (reduced ? 0 : dot.dy), dot.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (visible && !document.hidden && !reduced) frame = requestAnimationFrame(draw);
  };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; lastTime = 0; };
  const start = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw); };
  const resize = () => {
    const complete = printY >= height;
    ({ ctx, width, height } = sizeCanvas(canvas));
    dots = receiptDots(width, height);
    printY = reduced || complete ? height : Math.min(printY, height);
    colours = palette(canvas);
    stop(); draw(performance.now());
  };
  const move = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const leave = () => { pointer = null; };
  const reprint = () => { if (!reduced) { printY = 0; start(); } };
  const changeMotion = () => {
    reduced = motion.matches; pointer = null;
    if (reduced) { printY = height; stop(); draw(performance.now()); } else start();
  };
  const visibility = () => { if (document.hidden) stop(); else start(); };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible) start(); else stop();
  });
  const resizeObserver = new ResizeObserver(resize);
  const themeObserver = new MutationObserver(resize);
  observer.observe(canvas); resizeObserver.observe(canvas);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  motion.addEventListener("change", changeMotion);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("resize", resize);
  canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerleave", leave);
  canvas.parentElement?.addEventListener("click", reprint);
  if (reduced) draw(performance.now());
  return () => {
    stop(); observer.disconnect(); resizeObserver.disconnect(); themeObserver.disconnect();
    motion.removeEventListener("change", changeMotion);
    document.removeEventListener("visibilitychange", visibility); window.removeEventListener("resize", resize);
    canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerleave", leave);
    canvas.parentElement?.removeEventListener("click", reprint);
  };
}

export function mountActivity(canvas: HTMLCanvasElement, wins: Win[], now: Date) {
  const columns = activityColumns(wins, now);
  const draw = () => {
    const { ctx, width, height } = sizeCanvas(canvas);
    if (!ctx) return;
    const colours = palette(canvas);
    ctx.clearRect(0, 0, width, height);
    columns.forEach((column, i) => {
      for (let row = 0; row < 4; row++) {
        ctx.fillStyle = row < column.filled ? column.coral ? colours.coral : colours.ink : colours.empty;
        ctx.beginPath();
        ctx.arc((i + .5) * width / 13, height - 4 - row * 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };
  const resize = new ResizeObserver(draw);
  const theme = new MutationObserver(draw);
  resize.observe(canvas);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", draw);
  draw();
  return () => { resize.disconnect(); theme.disconnect(); window.removeEventListener("resize", draw); };
}