import assert from "node:assert/strict";
import test from "node:test";
import {
  deriveSeatMetrics,
  getCameraPose,
  getEyeHeightM,
  getRowDistanceM,
  getScreenEdgePoints,
} from "./geometry.ts";
import type { Auditorium, Seat } from "../types/cinema.ts";

function fixture(curved = false): Auditorium {
  return {
    id: "fixture",
    theatreId: "theatre",
    name: "Fixture room",
    slug: "fixture",
    formatLabel: "Test",
    geometryStatus: "concept",
    screen: {
      widthM: 10,
      heightM: 4,
      aspectRatio: "2.5:1",
      bottomHeightM: 1,
      curvature: curved ? { type: "curved", radiusM: 12 } : { type: "flat" },
      projectionFormat: "Test",
      soundFormat: "Test",
    },
    room: {
      firstRowDistanceM: 5,
      rowSpacingM: 1.2,
      rowRiseM: 0.18,
      seatWidthM: 0.56,
      seatSpacingM: 0.62,
      defaultEyeHeightM: 1.12,
      sideAisleWidthM: 1,
      rearWallDistanceM: 18,
    },
    seatMap: { screenSide: "top", centerlineM: 0, rows: [], note: "Fixture" },
    sourceNotes: "Fixture",
    lastUpdated: "2026-11-10",
    isDemo: true,
  };
}

function seat(xM = 0, rowIndex = 0): Seat {
  return {
    id: `A${xM}`,
    rowLabel: "A",
    rowIndex,
    number: 1,
    category: "standard",
    availability: "available",
    xM,
  };
}

test("row distance and eye elevation use metre-based room geometry", () => {
  const auditorium = fixture();
  assert.equal(getRowDistanceM(auditorium, 3), 8.6);
  assert.ok(Math.abs(getEyeHeightM(auditorium, 3) - 1.66) < 0.0001);
});

test("camera position follows the selected seat and faces neutral-forward", () => {
  const auditorium = fixture();
  const pose = getCameraPose(auditorium, seat(2.4, 2));
  assert.deepEqual(pose.position, [2.4, 1.48, 7.4]);
  assert.deepEqual(pose.target, [2.4, 3, 0]);
});

test("flat centre-seat horizontal extent matches the analytic edge angle", () => {
  const metrics = deriveSeatMetrics(fixture(), seat(0, 0));
  const expected = (2 * Math.atan(1)) * (180 / Math.PI);
  assert.ok(Math.abs(metrics.horizontalScreenAngleDeg - expected) < 0.0001);
});

test("off-centre extent uses separate left and right edge bearings", () => {
  const centre = deriveSeatMetrics(fixture(), seat(0, 0));
  const side = deriveSeatMetrics(fixture(), seat(3, 0));
  assert.ok(side.horizontalScreenAngleDeg < centre.horizontalScreenAngleDeg);
  assert.ok(side.horizontalAngleDeg > 0);
});

test("vertical extent uses actual eye height and top/bottom bearings", () => {
  const front = deriveSeatMetrics(fixture(), seat(0, 0));
  const raised = deriveSeatMetrics(fixture(), seat(0, 4));
  assert.notEqual(front.verticalScreenAngleDeg, raised.verticalScreenAngleDeg);
  assert.ok(front.verticalScreenAngleDeg > 0);
});

test("curved screen edges move toward the audience and remain symmetric", () => {
  const points = getScreenEdgePoints(fixture(true));
  assert.equal(points.left.x, -points.right.x);
  assert.equal(points.left.z, points.right.z);
  assert.ok(points.left.z > 0);
});
