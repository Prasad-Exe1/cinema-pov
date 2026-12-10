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

/** Seats on each side of the selected seat that always stay empty. */
export const AUDIENCE_CLEARANCE_SEATS = 2;

/**
 * Seats that get a silhouette: ~35 % of non-selected available seats, chosen
 * by hash of seat id. Nobody sits within 2 seats of the selected seat, in its
 * own row or in the row directly ahead, so the view is never blocked.
 */
export function getAudienceSeats(
  auditorium: Auditorium,
  selected: Seat,
  mode: QualitySettings["audience"],
) {
  const seats = getAllSeats(auditorium);
  const keepClear = new Set<string>([selected.id]);
  for (const rowIndex of [selected.rowIndex, selected.rowIndex - 1]) {
    const row = seats.filter((seat) => seat.rowIndex === rowIndex).sort((a, b) => a.xM - b.xM);
    if (!row.length) continue;
    // Nearest seat to the selected x in that row is the anchor.
    const anchor = row.reduce(
      (best, seat, index) =>
        Math.abs(seat.xM - selected.xM) < Math.abs(row[best].xM - selected.xM) ? index : best,
      0,
    );
    for (let offset = -AUDIENCE_CLEARANCE_SEATS; offset <= AUDIENCE_CLEARANCE_SEATS; offset += 1) {
      const seat = row[anchor + offset];
      if (seat) keepClear.add(seat.id);
    }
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
