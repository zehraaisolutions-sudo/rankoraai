import { ArrowUpRight, Search } from "lucide-react";

type BrandMarkProps = { compact?: boolean };

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5" aria-label="Rankora AI">
      <span className="relative grid size-8 place-items-center rounded-md bg-brand text-brand-foreground">
        <Search aria-hidden className="size-4" strokeWidth={2.2} />
        <ArrowUpRight aria-hidden className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-teal text-background" strokeWidth={2.6} />
      </span>
      {!compact && <span className="font-display text-[17px] font-extrabold leading-none">rankora<span className="text-brand">.</span><span className="text-[11px] font-bold">AI</span></span>}
    </span>
  );
}