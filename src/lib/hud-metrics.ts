import type { PreviewMetrics, SeatMap, Theatre } from "../types/cinema.ts";

const RAD_TO_DEG = 180 / Math.PI;

/** Off-centre angles at or below this many degrees read as "Center". */
export const CENTER_TOLERANCE_DEG = 3;

export type HudPosition = {
  side: "center" | "left" | "right";
  angleDeg: number;
  label: string;
};

/**
 * Seat position relative to the auditorium centreline for the POV HUD.
 * The angle is the bearing from the seat to the centreline at screen depth;
 * the side comes from seat.xM vs seatMap.centerlineM.
 */
export function describeSeatPosition(
  metrics: Pick<PreviewMetrics, "seat" | "distanceToScreenM">,
  seatMap: Pick<SeatMap, "centerlineM">,
): HudPosition {
  const offsetM = metrics.seat.xM - (seatMap.centerlineM ?? 0);
  const angleDeg =
    Math.atan2(Math.abs(offsetM), Math.max(metrics.distanceToScreenM, 0.1)) *
    RAD_TO_DEG;
  if (angleDeg <= CENTER_TOLERANCE_DEG) {
    return { side: "center", angleDeg, label: "Center" };
  }
  const side = offsetM < 0 ? "left" : "right";
  const rounded = Math.round(angleDeg);
  return {
    side,
    angleDeg,
    label: `${side === "left" ? "Left" : "Right"} ${rounded}°`,
  };
}

/** Signed vertical sightline angle, e.g. "+12°" (screen centre above eye). */
export function formatVerticalAngle(pitchDeg: number) {
  const rounded = Math.round(pitchDeg);
  if (rounded === 0) return "0°";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}°`;
}

/** Compact distance for the HUD strip, e.g. "18.5m". */
export function formatHudDistance(distanceM: number) {
  return `${distanceM.toFixed(1)}m`;
}

/**
 * Short venue name for compact UI, e.g. "PVR ICON, Inorbit Mall" -> "PVR ICON".
 * Dataset names are not changed.
 */
export function getTheatreShortName(theatre: Pick<Theatre, "name">) {
  return theatre.name.split(",")[0].trim();
}
