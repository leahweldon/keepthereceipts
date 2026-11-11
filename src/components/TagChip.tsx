import { cn } from "@/lib/utils";
import type { Tag } from "@/lib/types";

const TONE: Record<Tag, string> = {
  shipped: "text-tag-shipped border-tag-shipped/40 data-[on=true]:bg-tag-shipped/15",
  fixed: "text-tag-fixed border-tag-fixed/40 data-[on=true]:bg-tag-fixed/15",
  led: "text-tag-led border-tag-led/40 data-[on=true]:bg-tag-led/15",
  mentored: "text-tag-mentored border-tag-mentored/40 data-[on=true]:bg-tag-mentored/15",
  learned: "text-tag-learned border-tag-learned/40 data-[on=true]:bg-tag-learned/15",
  spoke: "text-tag-spoke border-tag-spoke/40 data-[on=true]:bg-tag-spoke/15",
  helped: "text-tag-helped border-tag-helped/40 data-[on=true]:bg-tag-helped/15",
};
const DOT: Record<Tag, string> = {
  shipped: "bg-tag-shipped", fixed: "bg-tag-fixed", led: "bg-tag-led", mentored: "bg-tag-mentored",
  learned: "bg-tag-learned", spoke: "bg-tag-spoke", helped: "bg-tag-helped",
};

type Props = { tag: Tag; count?: number; pressed?: boolean; onClick?: () => void; small?: boolean };

export function TagChip({ tag, count, pressed, onClick, small }: Props) {
  const cls = cn(
    "inline-flex items-center gap-1.5 rounded-full border font-mono uppercase tracking-wider transition-all duration-200",
    small ? "px-2 py-0.5 text-[0.65rem]" : "px-3 py-1.5 text-xs",
    TONE[tag],
    onClick && "cursor-pointer hover:brightness-125",
    onClick && !pressed && "opacity-70",
    pressed && "opacity-100 shadow-[0_0_16px_-4px_currentColor]",
  );
  const inner = (
    <>
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT[tag])} />
      {tag}
      {count !== undefined && <span className="text-muted-foreground">{count}</span>}
    </>
  );
  if (!onClick) return <span className={cls} data-on="false">{inner}</span>;
  return (
    <button type="button" aria-pressed={pressed} data-on={pressed ? "true" : "false"} onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}
