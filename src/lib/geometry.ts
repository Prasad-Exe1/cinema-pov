import type {
  Auditorium,
  CameraPose,
  PreviewMetrics,
  Recommendation,
  Seat,
} from "@/types/cinema";

const RAD_TO_DEG = 180 / Math.PI;

/**
 * The preview uses a fixed vertical field of view so the same seat always
 * produces the same frame across viewports. The canvas aspect ratio then
 * determines horizontal coverage.
 */
export const PREVIEW_CAMERA_FOV = 58;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function getAllSeats(auditorium: Auditorium): Seat[] {
  return auditorium.seatMap.rows.flatMap((row) =>
    row.cells.flatMap((cell) => (cell.type === "seat" ? [cell.seat] : [])),
  );
}

export function getSeatById(
  auditorium: Auditorium,
  seatId: string | null | undefined,
): Seat | null {
  if (!seatId) return null;
  return getAllSeats(auditorium).find((seat) => seat.id === seatId) ?? null;
}

export function getSelectableSeats(auditorium: Auditorium): Seat[] {
  return getAllSeats(auditorium).filter(
    (seat) => seat.availability === "available",
  );
}

export function getRowDistanceM(auditorium: Auditorium, rowIndex: number) {
  return (
    auditorium.room.firstRowDistanceM +
    rowIndex * auditorium.room.rowSpacingM
  );
}

export function getEyeHeightM(auditorium: Auditorium, rowIndex: number) {
  return auditorium.room.defaultEyeHeightM + rowIndex * auditorium.room.rowRiseM;
}

export function getScreenCenterHeightM(auditorium: Auditorium) {
  return (
    auditorium.screen.bottomHeightM + auditorium.screen.heightM / 2
  );
}

export interface ScreenPoint {
  x: number;
  y: number;
  z: number;
}

export function getScreenEdgePoints(auditorium: Auditorium) {
  const { screen } = auditorium;
  const centerY = getScreenCenterHeightM(auditorium);
  let halfWidth = screen.widthM / 2;
  let edgeZ = 0;

  if (screen.curvature.type === "curved") {
    const halfArc = Math.min(
      screen.widthM / (2 * screen.curvature.radiusM),
      Math.PI * 0.45,
    );
    halfWidth = screen.curvature.radiusM * Math.sin(halfArc);
    edgeZ = screen.curvature.radiusM * (1 - Math.cos(halfArc));
  }

  return {
    left: { x: -halfWidth, y: centerY, z: edgeZ },
    right: { x: halfWidth, y: centerY, z: edgeZ },
    top: {
      x: 0,
      y: screen.bottomHeightM + screen.heightM,
      z: 0,
    },
    bottom: { x: 0, y: screen.bottomHeightM, z: 0 },
    center: { x: 0, y: centerY, z: 0 },
  } satisfies Record<string, ScreenPoint>;
}

function angularSeparationDeg(a: ScreenPoint, b: ScreenPoint, eye: ScreenPoint) {
  const ax = a.x - eye.x;
  const ay = a.y - eye.y;
  const az = a.z - eye.z;
  const bx = b.x - eye.x;
  const by = b.y - eye.y;
  const bz = b.z - eye.z;
  const dot = ax * bx + ay * by + az * bz;
  const magnitudeA = Math.hypot(ax, ay, az);
  const magnitudeB = Math.hypot(bx, by, bz);
  const cosine = clamp(dot / Math.max(magnitudeA * magnitudeB, 0.0001), -1, 1);
  return Math.acos(cosine) * RAD_TO_DEG;
}

function horizontalAngularSeparationDeg(
  a: ScreenPoint,
  b: ScreenPoint,
  eye: ScreenPoint,
) {
  const bearingA = Math.atan2(a.x - eye.x, eye.z - a.z);
  const bearingB = Math.atan2(b.x - eye.x, eye.z - b.z);
  return Math.abs(bearingB - bearingA) * RAD_TO_DEG;
}

/**
 * Geometry-led viewing model.
 *
 * It assumes:
 * - one eye point at the seat centre,
 * - uniform row spacing and rise.
 *
 * This is deliberately more useful than a decorative "random camera": every
 * visible value and the 3D camera derive from the same geometry.
 */
export function deriveSeatMetrics(
  auditorium: Auditorium,
  seat: Seat,
): PreviewMetrics {
  const distanceToScreenM = getRowDistanceM(auditorium, seat.rowIndex);
  const eyeHeightM = getEyeHeightM(auditorium, seat.rowIndex);
  const screenCenterHeightM = getScreenCenterHeightM(auditorium);
  const horizontalOffsetM = seat.xM;
  const screenPoints = getScreenEdgePoints(auditorium);
  const eye = {
    x: horizontalOffsetM,
    y: eyeHeightM,
    z: distanceToScreenM,
  };

  const horizontalAngleDeg =
    Math.atan2(Math.abs(horizontalOffsetM), distanceToScreenM) * RAD_TO_DEG;

  const horizontalScreenAngleDeg = horizontalAngularSeparationDeg(
    screenPoints.left,
    screenPoints.right,
    eye,
  );

  const verticalScreenAngleDeg = angularSeparationDeg(
    screenPoints.top,
    screenPoints.bottom,
    eye,
  );

  const verticalPitchDeg =
    Math.atan2(
      screenCenterHeightM - eyeHeightM,
      Math.max(distanceToScreenM, 0.1),
    ) * RAD_TO_DEG;

  const distanceToWidthRatio =
    distanceToScreenM / auditorium.screen.widthM;

  // A forgiving "good viewing cone" model for v1. It intentionally favours
  // centreline, a screen angle around ~42°, and a mild upward sightline.
  const angleFit = clamp(
    1 - Math.abs(horizontalScreenAngleDeg - 42) / 48,
    0,
    1,
  );
  const centringFit = clamp(1 - horizontalAngleDeg / 28, 0, 1);
  const pitchFit = clamp(1 - Math.abs(verticalPitchDeg - 8) / 22, 0, 1);
  const depthFit = clamp(
    1 - Math.abs(distanceToWidthRatio - 1.35) / 1.7,
    0.1,
    1,
  );

  const immersionScore = Math.round(
    100 *
      (angleFit * 0.36 +
        centringFit * 0.34 +
        pitchFit * 0.16 +
        depthFit * 0.14),
  );

  return {
    seat,
    distanceToScreenM,
    eyeHeightM,
    screenCenterHeightM,
    horizontalOffsetM,
    horizontalAngleDeg,
    horizontalScreenAngleDeg,
    verticalScreenAngleDeg,
    verticalPitchDeg,
    distanceToWidthRatio,
    immersionScore,
    recommendation: buildRecommendation({
      score: immersionScore,
      distanceToWidthRatio,
      horizontalAngleDeg,
      horizontalScreenAngleDeg,
      verticalPitchDeg,
      category: seat.category,
    }),
    tags: buildTags({
      horizontalAngleDeg,
      horizontalScreenAngleDeg,
      distanceToWidthRatio,
      verticalPitchDeg,
      score: immersionScore,
    }),
  };
}

function buildRecommendation(input: {
  score: number;
  distanceToWidthRatio: number;
  horizontalAngleDeg: number;
  horizontalScreenAngleDeg: number;
  verticalPitchDeg: number;
  category: Seat["category"];
}): Recommendation {
  const {
    score,
    distanceToWidthRatio,
    horizontalAngleDeg,
    horizontalScreenAngleDeg,
    verticalPitchDeg,
  } = input;

  if (horizontalScreenAngleDeg > 72) {
    return {
      label: "Immersive, but close",
      summary:
        "The screen fills most of your vision and the sightline tilts upward. Expect a physical, edge-to-edge viewing experience.",
      tone: score >= 65 ? "good" : "mixed",
    };
  }

  if (horizontalAngleDeg > 18) {
    return {
      label: "Off-centre angle",
      summary:
        "The screen sits noticeably to one side. Perspective and the opposite wall will be more present in the frame.",
      tone: "mixed",
    };
  }

  if (distanceToWidthRatio > 1.8) {
    return {
      label: "Farther, fuller frame",
      summary:
        "A rear perspective: a smaller image, more of the auditorium in view, and a comfortable overview of the whole screen.",
      tone: score >= 70 ? "good" : "mixed",
    };
  }

  if (verticalPitchDeg > 15) {
    return {
      label: "High sightline",
      summary:
        "The screen centre sits above your eye line. You will look up for much of the film.",
      tone: "mixed",
    };
  }

  if (score >= 85) {
    return {
      label: "Excellent sightline",
      summary:
        "Near-centre and comfortably distanced, with the full screen in a balanced frame.",
      tone: "excellent",
    };
  }

  if (score >= 68) {
    return {
      label: "Balanced view",
      summary:
        "A composed sightline with only minor trade-offs in angle, distance, or elevation.",
      tone: "good",
    };
  }

  return {
    label: "Workable trade-offs",
    summary:
      "Usable, but the view gives up some balance. Compare it with a centre seat before choosing.",
    tone: "mixed",
  };
}

function buildTags(input: {
  horizontalAngleDeg: number;
  horizontalScreenAngleDeg: number;
  distanceToWidthRatio: number;
  verticalPitchDeg: number;
  score: number;
}): string[] {
  const tags: string[] = [];
  const {
    horizontalAngleDeg,
    horizontalScreenAngleDeg,
    distanceToWidthRatio,
    verticalPitchDeg,
    score,
  } = input;

  if (horizontalAngleDeg <= 5) tags.push("Near centre");
  if (horizontalAngleDeg > 14) tags.push("Angled view");
  if (horizontalScreenAngleDeg >= 65) tags.push("Immersive scale");
  if (horizontalScreenAngleDeg < 35) tags.push("Full-room frame");
  if (distanceToWidthRatio < 0.85) tags.push("Close to screen");
  if (distanceToWidthRatio > 1.75) tags.push("Rear section");
  if (verticalPitchDeg > 16) tags.push("Steep sightline");
  if (score >= 82) tags.push("Prime range");

  return tags.slice(0, 3);
}

export function getRecommendedSeat(auditorium: Auditorium): Seat {
  const seats = getSelectableSeats(auditorium);
  if (seats.length === 0) {
    return getAllSeats(auditorium)[0];
  }

  return seats.reduce((best, seat) => {
    const bestScore = deriveSeatMetrics(auditorium, best).immersionScore;
    const score = deriveSeatMetrics(auditorium, seat).immersionScore;
    return score > bestScore ? seat : best;
  });
}

/** Single source of truth shared by the camera and scene geometry. */
export function getCameraPose(
  auditorium: Auditorium,
  seat: Seat,
): CameraPose {
  const distance = getRowDistanceM(auditorium, seat.rowIndex);
  const eyeHeight = getEyeHeightM(auditorium, seat.rowIndex);
  const screenCenter = getScreenCenterHeightM(auditorium);

  return {
    position: [seat.xM, eyeHeight, distance],
    // The default seated orientation faces straight ahead. Side seats therefore
    // retain their real off-axis screen position instead of being secretly
    // rotated toward an idealised centre view.
    target: [seat.xM, screenCenter, 0],
  };
}

export function getRoomBounds(auditorium: Auditorium) {
  const seats = getAllSeats(auditorium);
  const maxSeatX = Math.max(0, ...seats.map((seat) => Math.abs(seat.xM)));
  const maxRowIndex = Math.max(0, ...seats.map((seat) => seat.rowIndex));
  const lastRowDistance =
    getRowDistanceM(auditorium, maxRowIndex) + auditorium.room.rowSpacingM;

  return {
    widthM: Math.max(maxSeatX * 2 + 6, auditorium.screen.widthM + 4),
    depthM: Math.max(
      lastRowDistance + 3.5,
      auditorium.room.rearWallDistanceM,
    ),
    heightM: Math.max(
      auditorium.screen.bottomHeightM +
        auditorium.screen.heightM +
        3,
      8,
    ),
    lastRowDistanceM: lastRowDistance,
  };
}

export function formatMetres(value: number, digits = 1) {
  return `${value.toFixed(digits)} m`;
}

export function formatDegrees(value: number) {
  return `${Math.round(value)}°`;
}

export const geometryStatusMeta = {
  verified: {
    label: "Verified",
    shortLabel: "Verified",
    description:
      "Dimensions and seat positions have been checked against a venue source.",
  },
  estimated: {
    label: "Estimated",
    shortLabel: "Estimated",
    description:
      "Based on approximate public information and reasonable assumptions. Not field-verified.",
  },
  concept: {
    label: "Concept",
    shortLabel: "Concept",
    description:
      "An illustrative layout built to demonstrate the viewing engine. Do not treat as venue data.",
  },
} as const;
