import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-7", className)}
    >
      <rect
        x="2.5"
        y="4.5"
        width="27"
        height="23"
        rx="5.5"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M7.5 20.5C10.5 15.2 13.4 12.5 16 12.5C18.6 12.5 21.5 15.2 24.5 20.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <circle cx="16" cy="24.5" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark className="size-6 text-ink" />
      <span className="flex flex-col">
        <span className="text-[12px] font-medium uppercase leading-none tracking-[0.16em] text-ink">
          Cinema POV
        </span>
        {compact ? null : (
          <span className="mt-1 font-mono text-[8px] uppercase leading-none tracking-[0.17em] text-faint">
            Hyderabad seat study
          </span>
        )}
      </span>
    </span>
  );
}
