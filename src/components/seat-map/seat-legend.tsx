"use client";

import type { SeatCategory } from "@/types/cinema";
import { cn } from "@/lib/utils";

const swatch = "inline-block size-2.5 rounded-full";

export function SeatLegend({
  categories,
  compareMode,
}: {
  categories: SeatCategory[];
  compareMode: boolean;
}) {
  return (
    <ul
      aria-label="Seat legend"
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-4 text-[10px] text-muted"
    >
      <LegendItem className="bg-seat-available" label="Available" />
      {categories.includes("premium") ? (
        <LegendItem className="bg-seat-premium" label="Premium" />
      ) : null}
      <LegendItem className="border border-[#4a4f51]" label="Excluded" />
      {categories.includes("recliner") ? (
        <LegendItem className="bg-seat-recliner" label="Recliner" />
      ) : null}
      {categories.includes("wheelchair") ? (
        <LegendItem className="bg-seat-accessible" label="Accessible" />
      ) : null}
      <LegendItem className="rounded-[3px] bg-seat-selected" label={compareMode ? "Seat A" : "Selected"} />
      {compareMode ? (
        <LegendItem className="border-[1.5px] border-seat-selected bg-seat-selected/15" label="Seat B" />
      ) : null}
    </ul>
  );
}

function LegendItem({ className, label }: { className: string; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cn(swatch, className)} aria-hidden="true" />
      {label}
    </li>
  );
}
