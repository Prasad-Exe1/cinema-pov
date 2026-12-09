import type { GeometryStatus, SeatCategory } from "@/types/cinema";

export const seatCategoryMeta: Record<
  SeatCategory,
  { label: string; description: string }
> = {
  standard: {
    label: "Standard",
    description: "Regular auditorium seating.",
  },
  premium: {
    label: "Premium",
    description: "A higher-tier seating section in the sample layout.",
  },
  recliner: {
    label: "Recliner",
    description: "A recliner section, usually with fewer seats per row.",
  },
  wheelchair: {
    label: "Accessible",
    description: "A wheelchair-accessible position in the sample layout.",
  },
};

export const geometryStatusTone: Record<
  GeometryStatus,
  "accent" | "warm" | "neutral"
> = {
  verified: "accent",
  estimated: "warm",
  concept: "neutral",
};

export const compareSlotLabel = {
  primary: "A",
  secondary: "B",
} as const;

export type CompareSlot = keyof typeof compareSlotLabel;
