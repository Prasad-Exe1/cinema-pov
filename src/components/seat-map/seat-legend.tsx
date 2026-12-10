import type { CSSProperties } from "react";
import { seatCategoryMeta } from "@/lib/seat-meta";
import type { SeatCategory } from "@/types/cinema";

const ORDER: SeatCategory[] = ["standard", "premium", "recliner", "wheelchair"];

/** One compact muted line: tiny dots that explain the seat colours. */
export function SeatLegend({ categories }: { categories: SeatCategory[] }) {
  const present = ORDER.filter((category) => categories.includes(category));
  return (
    <ul
      aria-label="Seat colours"
      className="flex shrink-0 items-center justify-center gap-x-3.5 px-4 pb-3 pt-2 text-[12px] text-faint"
    >
      {present.map((category) => (
        <li key={category} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="legend-dot"
            data-category={category}
            style={{ "--dot-size": "7px" } as CSSProperties}
          />
          {seatCategoryMeta[category].label}
        </li>
      ))}
    </ul>
  );
}
