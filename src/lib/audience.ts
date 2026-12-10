import { getAllSeats } from "./geometry.ts";
import type { QualitySettings } from "./quality.ts";
import type { Auditorium, Seat } from "../types/cinema.ts";

/** FNV-1a hash of a string to [0, 1). Deterministic across sessions. */
export function hashUnit(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 4294967296;
}

export const AUDIENCE_OCCUPANCY = 0.35;

/**
 * Seats that get a silhouette: ~35 % of non-selected available seats, chosen
 * by hash of seat id. The selected seat, its two neighbours and the seat
 * directly in front are always kept empty so the view is never blocked.
 */
export function getAudienceSeats(
  auditorium: Auditorium,
  selected: Seat,
  mode: QualitySettings["audience"],
) {
  const seats = getAllSeats(auditorium);
  const sameRow = seats
    .filter((seat) => seat.rowIndex === selected.rowIndex)
    .sort((a, b) => a.xM - b.xM);
  const position = sameRow.findIndex((seat) => seat.id === selected.id);
  const keepClear = new Set<string>([selected.id]);
  if (position > 0) keepClear.add(sameRow[position - 1].id);
  if (position >= 0 && position < sameRow.length - 1) keepClear.add(sameRow[position + 1].id);
  const rowAhead = seats.filter((seat) => seat.rowIndex === selected.rowIndex - 1);
  if (rowAhead.length) {
    const inFront = rowAhead.reduce((best, seat) =>
      Math.abs(seat.xM - selected.xM) < Math.abs(best.xM - selected.xM) ? seat : best,
    );
    keepClear.add(inFront.id);
  }

  return seats.filter((seat) => {
    if (keepClear.has(seat.id)) return false;
    if (seat.category === "wheelchair" || seat.availability !== "available") return false;
    if (
      mode === "rows-ahead" &&
      !(seat.rowIndex < selected.rowIndex && seat.rowIndex >= selected.rowIndex - 3)
    ) {
      return false;
    }
    return hashUnit(`${auditorium.id}:${seat.id}`) < AUDIENCE_OCCUPANCY;
  });
}
