import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "accent" | "warm" | "neutral" | "outline";

const tones: Record<BadgeTone, string> = {
  accent: "border-accent/25 bg-accent/[0.08] text-accent",
  warm: "border-warm/25 bg-warm/[0.07] text-warm",
  neutral: "border-line-strong bg-white/[0.035] text-muted",
  outline: "border-line bg-transparent text-faint",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  dot = false,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase leading-none tracking-[0.14em] sm:text-[10px]",
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span className="size-1 rounded-full bg-current opacity-80" />
      ) : null}
      {children}
    </span>
  );
}
