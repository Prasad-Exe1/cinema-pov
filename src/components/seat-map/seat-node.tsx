"use client";

import type { Seat } from "@/types/cinema";
import { seatCategoryMeta } from "@/lib/seat-meta";
import { cn } from "@/lib/utils";

type SeatVisualState = "available" | "primary" | "secondary" | "unavailable";

export function SeatNode({
  seat,
  state,
  onSelect,
  compact = false,
}: {
  seat: Seat;
  state: SeatVisualState;
  onSelect: (seat: Seat) => void;
  compact?: boolean;
}) {
  const unavailable = state === "unavailable";
  const category = seatCategoryMeta[seat.category];
  const stateDescription =
    state === "primary"
      ? "Selected as seat A"
      : state === "secondary"
        ? "Selected as seat B"
        : unavailable
          ? "Sample excluded position, not live availability"
          : "Selectable viewpoint";

  return (
    <button
      type="button"
      className={cn("seat", compact && "pointer-events-none")}
      data-seat-id={seat.id}
      data-seat-label={seat.id}
      data-category={seat.category}
      data-seat-state={state}
      aria-label={`Row ${seat.rowLabel}, seat ${seat.number}, ${category.label.toLowerCase()}, ${stateDescription}`}
      aria-pressed={state === "primary" || state === "secondary"}
      aria-disabled={unavailable || undefined}
      disabled={unavailable}
      tabIndex={compact ? -1 : 0}
      title={`${seat.rowLabel}${seat.number} · ${category.label}`}
      onClick={() => onSelect(seat)}
    >
      <span className="seat-dot" aria-hidden="true">
        {state === "primary" ? seat.id : null}
      </span>
    </button>
  );
}
