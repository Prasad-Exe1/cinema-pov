import { z } from "zod";

/**
 * Domain schemas are the source of truth for both runtime validation and
 * TypeScript types. Demo data is validated against these at module load.
 */

export const geometryStatusSchema = z.enum(["verified", "estimated", "concept"]);
export type GeometryStatus = z.infer<typeof geometryStatusSchema>;

export const seatCategorySchema = z.enum([
  "standard",
  "premium",
  "recliner",
  "wheelchair",
]);
export type SeatCategory = z.infer<typeof seatCategorySchema>;

export const seatAvailabilitySchema = z.enum(["available", "unavailable"]);
export type SeatAvailability = z.infer<typeof seatAvailabilitySchema>;

export const seatSchema = z.object({
  /** Stable within an auditorium, e.g. "G12". */
  id: z.string().min(1),
  rowLabel: z.string().min(1),
  rowIndex: z.number().int().nonnegative(),
  number: z.number().int().positive(),
  category: seatCategorySchema,
  /** Demo only. This product does not track live sales inventory. */
  availability: seatAvailabilitySchema,
  /** Seat centre measured from the auditorium centreline, in metres. */
  xM: z.number(),
});
export type Seat = z.infer<typeof seatSchema>;

export const seatRowCellSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("seat"),
    seat: seatSchema,
  }),
  z.object({
    type: z.literal("aisle"),
    widthM: z.number().positive(),
  }),
]);
export type SeatRowCell = z.infer<typeof seatRowCellSchema>;

export const seatRowSchema = z.object({
  label: z.string().min(1),
  index: z.number().int().nonnegative(),
  cells: z.array(seatRowCellSchema).min(1),
});
export type SeatRow = z.infer<typeof seatRowSchema>;

export const seatMapSchema = z.object({
  /** Seats face this edge of the map. Kept explicit for future layouts. */
  screenSide: z.literal("top"),
  centerlineM: z.number().default(0),
  rows: z.array(seatRowSchema).min(1),
  note: z.string(),
});
export type SeatMap = z.infer<typeof seatMapSchema>;

export const screenCurvatureSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("flat") }),
  z.object({
    type: z.literal("curved"),
    radiusM: z.number().positive(),
  }),
]);
export type ScreenCurvature = z.infer<typeof screenCurvatureSchema>;

export const screenSpecSchema = z.object({
  widthM: z.number().positive(),
  heightM: z.number().positive(),
  aspectRatio: z.string().min(1),
  bottomHeightM: z.number().nonnegative(),
  curvature: screenCurvatureSchema,
  projectionFormat: z.string().min(1),
  soundFormat: z.string().min(1),
});
export type ScreenSpec = z.infer<typeof screenSpecSchema>;

export const roomGeometrySchema = z.object({
  firstRowDistanceM: z.number().positive(),
  rowSpacingM: z.number().positive(),
  rowRiseM: z.number().nonnegative(),
  seatWidthM: z.number().positive(),
  /** Centre-to-centre seat pitch. */
  seatSpacingM: z.number().positive(),
  defaultEyeHeightM: z.number().positive(),
  sideAisleWidthM: z.number().nonnegative(),
  rearWallDistanceM: z.number().positive(),
});
export type RoomGeometry = z.infer<typeof roomGeometrySchema>;

export const theatreSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  city: z.string().min(1),
  area: z.string().min(1),
  district: z.string().min(1),
  description: z.string().min(1),
  sourceNotes: z.string().min(1),
  /** All seed records are demonstration data unless explicitly replaced. */
  isDemo: z.boolean(),
});
export type Theatre = z.infer<typeof theatreSchema>;

export const auditoriumSchema = z.object({
  id: z.string().min(1),
  theatreId: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  formatLabel: z.string().min(1),
  geometryStatus: geometryStatusSchema,
  screen: screenSpecSchema,
  room: roomGeometrySchema,
  seatMap: seatMapSchema,
  sourceNotes: z.string().min(1),
  lastUpdated: z.string().min(1),
  isDemo: z.boolean(),
});
export type Auditorium = z.infer<typeof auditoriumSchema>;

export const cinemaDatasetSchema = z.object({
  theatres: z.array(theatreSchema),
  auditoriums: z.array(auditoriumSchema),
});
export type CinemaDataset = z.infer<typeof cinemaDatasetSchema>;

export interface PreviewMetrics {
  seat: Seat;
  distanceToScreenM: number;
  eyeHeightM: number;
  screenCenterHeightM: number;
  horizontalOffsetM: number;
  /** Angle between the seat's sightline and the auditorium centreline. */
  horizontalAngleDeg: number;
  /** Angular width of the screen from this seat. */
  horizontalScreenAngleDeg: number;
  verticalScreenAngleDeg: number;
  /** Positive values mean the screen centre is above eye level. */
  verticalPitchDeg: number;
  /** Distance relative to screen width; useful for visual scale labels. */
  distanceToWidthRatio: number;
  immersionScore: number;
  recommendation: Recommendation;
  tags: string[];
}

export interface Recommendation {
  label: string;
  summary: string;
  tone: "excellent" | "good" | "mixed";
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}
