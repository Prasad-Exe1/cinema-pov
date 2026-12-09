import { cinemaDatasetSchema } from "@/types/cinema";
import type { Auditorium, CinemaDataset, Theatre } from "@/types/cinema";
import { buildSeatMap, type RowDefinition } from "./seat-layout";

const DEMO_NOTE =
  "Demonstration dataset. Geometry, formats, and seat positions are approximate illustrations, not venue-verified information.";

export const theatres: Theatre[] = [
  {
    id: "th_amb",
    name: "AMB Cinemas",
    slug: "amb-cinemas-gachibowli",
    city: "Hyderabad",
    area: "Gachibowli",
    district: "Rangareddy",
    description:
      "A large-format multiplex in the city's western tech corridor, with a mix of premium screens and Atmos-equipped auditoriums.",
    sourceNotes:
      "Demo listing. Screen names and technical formats should be confirmed with the venue.",
    isDemo: true,
  },
  {
    id: "th_prasads",
    name: "Prasads Multiplex",
    slug: "prasads-multiplex-abids",
    city: "Hyderabad",
    area: "Abids",
    district: "Hyderabad",
    description:
      "One of central Hyderabad's best-known cinema destinations, including a very large main screen and several smaller auditoriums.",
    sourceNotes:
      "Demo listing. The large-format geometry is an illustrative approximation, not a measured survey.",
    isDemo: true,
  },
  {
    id: "th_pvr_icon",
    name: "PVR ICON, Inorbit Mall",
    slug: "pvr-icon-inorbit-mall",
    city: "Hyderabad",
    area: "Madhapur",
    district: "Rangareddy",
    description:
      "A premium multiplex inside Inorbit Mall, serving the Madhapur and HITEC City audience with multiple formats.",
    sourceNotes:
      "Demo listing. Auditorium geometry and seat count are approximations for product demonstration.",
    isDemo: true,
  },
  {
    id: "th_inox_gvk",
    name: "INOX, GVK One",
    slug: "inox-gvk-one-banjara-hills",
    city: "Hyderabad",
    area: "Banjara Hills",
    district: "Hyderabad",
    description:
      "A central Hyderabad multiplex with a compact footprint, approached here as an example of a smaller urban auditorium.",
    sourceNotes:
      "Demo listing. The auditorium shown is a concept layout, not a representation of a specific screen.",
    isDemo: true,
  },
];

const ambRows: RowDefinition[] = [
  { label: "A", blocks: [5, 5], category: "standard" },
  { label: "B", blocks: [6, 6], category: "standard" },
  {
    label: "C",
    blocks: [7, 7],
    category: "standard",
    overrides: { 7: { availability: "unavailable" } },
  },
  { label: "D", blocks: [8, 8], category: "standard" },
  { label: "E", blocks: [9, 9], category: "standard" },
  { label: "F", blocks: [9, 9], category: "standard" },
  { label: "G", blocks: [10, 10], category: "standard" },
  {
    label: "H",
    blocks: [10, 10],
    category: "premium",
    overrides: { 14: { availability: "unavailable" } },
  },
  { label: "I", blocks: [9, 9], category: "premium" },
  { label: "J", blocks: [9, 9], category: "premium" },
  { label: "K", blocks: [8, 8], category: "recliner" },
  { label: "L", blocks: [7, 7], category: "recliner" },
  {
    label: "M",
    blocks: [6, 6],
    category: "recliner",
    overrides: {
      1: { category: "wheelchair" },
      12: { category: "wheelchair" },
    },
  },
];

const prasadsRows: RowDefinition[] = [
  { label: "A", blocks: [6, 6], category: "standard" },
  { label: "B", blocks: [7, 7], category: "standard" },
  { label: "C", blocks: [8, 8], category: "standard" },
  { label: "D", blocks: [9, 9], category: "standard" },
  { label: "E", blocks: [9, 9], category: "standard" },
  { label: "F", blocks: [10, 10], category: "standard" },
  { label: "G", blocks: [10, 10], category: "standard" },
  { label: "H", blocks: [10, 10], category: "standard" },
  { label: "I", blocks: [10, 10], category: "premium" },
  { label: "J", blocks: [10, 10], category: "premium" },
  { label: "K", blocks: [9, 9], category: "premium" },
  { label: "L", blocks: [9, 9], category: "premium" },
  { label: "M", blocks: [8, 8], category: "premium" },
  { label: "N", blocks: [8, 8], category: "recliner" },
  { label: "O", blocks: [7, 7], category: "recliner" },
  {
    label: "P",
    blocks: [6, 6],
    category: "recliner",
    overrides: { 4: { availability: "unavailable" } },
  },
  {
    label: "Q",
    blocks: [5, 5],
    category: "recliner",
    overrides: {
      1: { category: "wheelchair" },
      10: { category: "wheelchair" },
    },
  },
];

const pvrRows: RowDefinition[] = [
  { label: "A", blocks: [4, 4], category: "standard" },
  { label: "B", blocks: [5, 5], category: "standard" },
  { label: "C", blocks: [6, 6], category: "standard" },
  { label: "D", blocks: [7, 7], category: "standard" },
  { label: "E", blocks: [7, 7], category: "standard" },
  { label: "F", blocks: [6, 6], category: "premium" },
  { label: "G", blocks: [6, 6], category: "premium" },
  {
    label: "H",
    blocks: [5, 5],
    category: "recliner",
    overrides: { 3: { availability: "unavailable" } },
  },
  {
    label: "I",
    blocks: [4, 4],
    category: "recliner",
    overrides: {
      1: { category: "wheelchair" },
      8: { category: "wheelchair" },
    },
  },
];

const gvkRows: RowDefinition[] = [
  { label: "A", blocks: [4, 4], category: "standard" },
  { label: "B", blocks: [5, 5], category: "standard" },
  { label: "C", blocks: [6, 6], category: "standard" },
  { label: "D", blocks: [6, 6], category: "standard" },
  { label: "E", blocks: [6, 6], category: "premium" },
  {
    label: "F",
    blocks: [5, 5],
    category: "premium",
    overrides: { 5: { availability: "unavailable" } },
  },
  { label: "G", blocks: [5, 5], category: "recliner" },
  {
    label: "H",
    blocks: [4, 4],
    category: "recliner",
    overrides: {
      1: { category: "wheelchair" },
      8: { category: "wheelchair" },
    },
  },
];

export const auditoriums: Auditorium[] = [
  {
    id: "aud_amb_1",
    theatreId: "th_amb",
    name: "Screen 1 · Dolby",
    slug: "screen-1-dolby",
    formatLabel: "Large format · Dolby Atmos",
    geometryStatus: "estimated",
    screen: {
      widthM: 18.6,
      heightM: 7.8,
      aspectRatio: "2.39:1",
      bottomHeightM: 1.1,
      curvature: { type: "flat" },
      projectionFormat: "4K laser · HFR",
      soundFormat: "Dolby Atmos",
    },
    room: {
      firstRowDistanceM: 7.2,
      rowSpacingM: 1.05,
      rowRiseM: 0.28,
      seatWidthM: 0.55,
      seatSpacingM: 0.6,
      defaultEyeHeightM: 1.14,
      sideAisleWidthM: 1.1,
      rearWallDistanceM: 23.8,
    },
    seatMap: buildSeatMap({
      rows: ambRows,
      seatSpacingM: 0.6,
      aisleWidthM: 0.82,
      note: "Illustrative 13-row layout. Unavailable seats demonstrate map states and are not live inventory.",
    }),
    sourceNotes:
      "Estimated from the venue's large-format positioning. Screen and room dimensions are assumptions for the demo.",
    lastUpdated: "2026-11-01",
    isDemo: true,
  },
  {
    id: "aud_prasads_4",
    theatreId: "th_prasads",
    name: "Screen 4 · Large Screen",
    slug: "screen-4-large-screen",
    formatLabel: "Large screen · 2K",
    geometryStatus: "concept",
    screen: {
      widthM: 22.4,
      heightM: 9.4,
      aspectRatio: "2.38:1",
      bottomHeightM: 1.4,
      curvature: { type: "flat" },
      projectionFormat: "2K digital",
      soundFormat: "Dolby 7.1",
    },
    room: {
      firstRowDistanceM: 9.0,
      rowSpacingM: 1.15,
      rowRiseM: 0.25,
      seatWidthM: 0.56,
      seatSpacingM: 0.6,
      defaultEyeHeightM: 1.15,
      sideAisleWidthM: 1.2,
      rearWallDistanceM: 32.5,
    },
    seatMap: buildSeatMap({
      rows: prasadsRows,
      seatSpacingM: 0.6,
      aisleWidthM: 0.9,
      note: "Concept 17-row layout for a large auditorium. Not a survey of the venue.",
    }),
    sourceNotes:
      "Concept geometry. The real auditorium is larger and more complex than this simplified model.",
    lastUpdated: "2026-11-01",
    isDemo: true,
  },
  {
    id: "aud_pvr_6",
    theatreId: "th_pvr_icon",
    name: "Audi 6",
    slug: "audi-6",
    formatLabel: "Premium · 4K",
    geometryStatus: "estimated",
    screen: {
      widthM: 13.4,
      heightM: 5.9,
      aspectRatio: "2.27:1",
      bottomHeightM: 0.9,
      curvature: { type: "flat" },
      projectionFormat: "4K laser",
      soundFormat: "Dolby Atmos",
    },
    room: {
      firstRowDistanceM: 6.0,
      rowSpacingM: 0.95,
      rowRiseM: 0.3,
      seatWidthM: 0.54,
      seatSpacingM: 0.58,
      defaultEyeHeightM: 1.12,
      sideAisleWidthM: 0.9,
      rearWallDistanceM: 17.8,
    },
    seatMap: buildSeatMap({
      rows: pvrRows,
      seatSpacingM: 0.58,
      aisleWidthM: 0.76,
      note: "Illustrative 9-row premium layout. Availability states are sample data.",
    }),
    sourceNotes:
      "Estimated from typical premium multiplex proportions. Not a measured floor plan.",
    lastUpdated: "2026-11-01",
    isDemo: true,
  },
  {
    id: "aud_gvk_2",
    theatreId: "th_inox_gvk",
    name: "Screen 2 · Compact",
    slug: "screen-2-compact",
    formatLabel: "Standard · 2K",
    geometryStatus: "concept",
    screen: {
      widthM: 10.8,
      heightM: 5.2,
      aspectRatio: "2.08:1",
      bottomHeightM: 0.8,
      curvature: { type: "flat" },
      projectionFormat: "2K digital",
      soundFormat: "7.1 surround",
    },
    room: {
      firstRowDistanceM: 5.2,
      rowSpacingM: 0.9,
      rowRiseM: 0.26,
      seatWidthM: 0.52,
      seatSpacingM: 0.56,
      defaultEyeHeightM: 1.12,
      sideAisleWidthM: 0.8,
      rearWallDistanceM: 14.8,
    },
    seatMap: buildSeatMap({
      rows: gvkRows,
      seatSpacingM: 0.56,
      aisleWidthM: 0.72,
      note: "Concept compact eight-row auditorium. Not tied to a specific screen.",
    }),
    sourceNotes:
      "Concept data created to show how a compact urban screen compares with a large-format room.",
    lastUpdated: "2026-11-01",
    isDemo: true,
  },
];

const parsed = cinemaDatasetSchema.parse({
  theatres,
  auditoriums,
});

function assertDatasetIntegrity(dataset: CinemaDataset) {
  const theatreIds = new Set(dataset.theatres.map((theatre) => theatre.id));

  for (const auditorium of dataset.auditoriums) {
    if (!theatreIds.has(auditorium.theatreId)) {
      throw new Error(
        `Auditorium ${auditorium.id} references missing theatre ${auditorium.theatreId}`,
      );
    }

    const ids = new Set<string>();
    for (const row of auditorium.seatMap.rows) {
      for (const cell of row.cells) {
        if (cell.type === "seat") {
          if (ids.has(cell.seat.id)) {
            throw new Error(
              `Duplicate seat ${cell.seat.id} in ${auditorium.id}`,
            );
          }
          ids.add(cell.seat.id);
        }
      }
    }
  }
}

assertDatasetIntegrity(parsed);

export const cinemaDataset: CinemaDataset = parsed;
export const seedTheatres = cinemaDataset.theatres;
export const seedAuditoriums = cinemaDataset.auditoriums;
export { DEMO_NOTE };
