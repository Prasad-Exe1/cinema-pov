import assert from "node:assert/strict";
import test from "node:test";
import { AUDIENCE_OCCUPANCY, getAudienceSeats, hashUnit } from "./audience.ts";
import { buildSeatMap } from "../data/seat-layout.ts";
import type { Auditorium } from "../types/cinema.ts";

function fixture(): Auditorium {
  const room = {
    firstRowDistanceM: 5,
    rowSpacingM: 1.1,
    rowRiseM: 0.16,
    seatWidthM: 0.55,
    seatSpacingM: 0.6,
    defaultEyeHeightM: 1.15,
    sideAisleWidthM: 1,
    rearWallDistanceM: 20,
  };
  const rows = "ABCDEFGHIJ".split("").map((label) => ({ label, blocks: [8, 8], category: "standard" as const }));
  return {
    id: "aud_fixture",
    theatreId: "th_fixture",
    name: "Fixture",
    slug: "fixture",
    formatLabel: "Test",
    geometryStatus: "concept",
    screen: { widthM: 12, heightM: 5, aspectRatio: "2.39:1", bottomHeightM: 1, curvature: { type: "flat" }, projectionFormat: "Test", soundFormat: "Test" },
    room,
    seatMap: buildSeatMap({ rows, seatSpacingM: room.seatSpacingM, aisleWidthM: 1.1, note: "Fixture" }),
    sourceNotes: "Fixture",
    lastUpdated: "2026-12-09",
    isDemo: true,
  } as Auditorium;
}

test("hashUnit is deterministic and within [0, 1)", () => {
  assert.equal(hashUnit("G10"), hashUnit("G10"));
  assert.notEqual(hashUnit("G10"), hashUnit("G11"));
  for (const id of ["A1", "B2", "Z99"]) {
    const value = hashUnit(id);
    assert.ok(value >= 0 && value < 1);
  }
});

test("audience keeps two seats either side and the seats ahead clear", () => {
  const auditorium = fixture();
  const seats = auditorium.seatMap.rows.flatMap((row) => row.cells.flatMap((cell) => (cell.type === "seat" ? [cell.seat] : [])));
  const selected = seats.find((seat) => seat.id === "F5")!;
  const occupied = new Set(getAudienceSeats(auditorium, selected, "all").map((seat) => seat.id));
  for (const id of ["F3", "F4", "F5", "F6", "F7", "E3", "E4", "E5", "E6", "E7"]) {
    assert.ok(!occupied.has(id), `${id} should stay empty`);
  }
  const ratio = occupied.size / seats.length;
  assert.ok(Math.abs(ratio - AUDIENCE_OCCUPANCY) < 0.12, `occupancy ${ratio.toFixed(2)} near ${AUDIENCE_OCCUPANCY}`);
});

test("rows-ahead mode only fills the three rows in front", () => {
  const auditorium = fixture();
  const seats = auditorium.seatMap.rows.flatMap((row) => row.cells.flatMap((cell) => (cell.type === "seat" ? [cell.seat] : [])));
  const selected = seats.find((seat) => seat.id === "H8")!;
  const occupied = getAudienceSeats(auditorium, selected, "rows-ahead");
  assert.ok(occupied.length > 0);
  for (const seat of occupied) {
    assert.ok(seat.rowIndex < selected.rowIndex && seat.rowIndex >= selected.rowIndex - 3);
  }
});
