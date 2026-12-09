"use client";

import type { Seat, SeatRow } from "@/types/cinema";
import { SeatNode } from "./seat-node";

export function SeatRowView({
  row,
  seatSpacingM,
  primarySeatId,
  compareSeatId,
  onSelect,
}: {
  row: SeatRow;
  seatSpacingM: number;
  primarySeatId: string | null;
  compareSeatId: string | null;
  onSelect: (seat: Seat) => void;
}) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={`Row ${row.label}`}>
      <span className="w-4 shrink-0 text-right font-mono text-[9px] text-faint">
        {row.label}
      </span>
      <div className="flex items-center gap-[var(--seat-gap)]">
        {row.cells.map((cell, index) => {
          if (cell.type === "aisle") {
            const width = cell.widthM / seatSpacingM;
            return (
              <span
                key={`aisle-${index}`}
                aria-hidden="true"
                className="seat-aisle"
                style={{
                  width: `calc(${width} * (var(--seat-size) + var(--seat-gap)))`,
                }}
              />
            );
          }

          const { seat } = cell;
          const state =
            seat.availability === "unavailable"
              ? "unavailable"
              : seat.id === primarySeatId
                ? "primary"
                : seat.id === compareSeatId
                  ? "secondary"
                  : "available";

          return (
            <SeatNode
              key={seat.id}
              seat={seat}
              state={state}
              onSelect={onSelect}
            />
          );
        })}
      </div>
      <span aria-hidden="true" className="invisible w-4 shrink-0 font-mono text-[9px]">
        {row.label}
      </span>
    </div>
  );
}
