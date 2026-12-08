import { useEffect, useRef } from "react";
import { activityColumns, mountActivity, mountReceipt } from "@/lib/halftone";
import type { Win } from "@/lib/types";
import { Button } from "@/components/ui/button";

export function HeroMark() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { return ref.current ? mountReceipt(ref.current) : undefined; }, []);
  return (
    <Button id="hero-mark" variant="ghost" aria-label="Reprint halftone receipt" title="Reprint receipt"
      className="order-1 h-[156px] w-full rounded-none p-0 hover:bg-transparent md:order-2 md:h-[240px]">
      <canvas ref={ref} aria-hidden="true" className="block h-full w-full" />
    </Button>
  );
}

export function ActivityDots({ wins }: { wins: Win[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { return ref.current ? mountActivity(ref.current, wins, new Date()) : undefined; }, [wins]);
  const description = activityColumns(wins, new Date()).map((week) => `${week.from}: ${week.count}`).join("; ");
  return <canvas id="activity-dots" ref={ref} role="img" aria-label={`Items per week, oldest first. ${description}`} className="block h-[26px] w-full" />;
}