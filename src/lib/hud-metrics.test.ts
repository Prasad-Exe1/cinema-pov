import assert from "node:assert/strict";
import test from "node:test";
import {
  describeSeatPosition,
  formatHudDistance,
  formatVerticalAngle,
  getTheatreShortName,
} from "./hud-metrics.ts";
import type { Seat } from "../types/cinema.ts";

function seat(xM: number): Seat {
  return {
    id: "K12",
    rowLabel: "K",
    rowIndex: 9,
    number: 12,
    category: "standard",
    availability: "available",
    xM,
  };
}

test("position reads Center within the 3 degree tolerance", () => {
  const near = describeSeatPosition({ seat: seat(0.5), distanceToScreenM: 18.5 }, { centerlineM: 0 });
  assert.equal(near.side, "center");
  assert.equal(near.label, "Center");
});

test("position reports side and rounded off-centre angle", () => {
  const left = describeSeatPosition({ seat: seat(-2.3), distanceToScreenM: 18.5 }, { centerlineM: 0 });
  assert.equal(left.side, "left");
  assert.equal(left.label, "Left 7°");
  const right = describeSeatPosition({ seat: seat(2.3), distanceToScreenM: 18.5 }, { centerlineM: 0 });
  assert.equal(right.label, "Right 7°");
});

test("position side is measured against the seat-map centreline", () => {
  const shifted = describeSeatPosition({ seat: seat(1), distanceToScreenM: 10 }, { centerlineM: 2 });
  assert.equal(shifted.side, "left");
  assert.equal(shifted.label, "Left 6°");
});

test("vertical angle is signed and rounded", () => {
  assert.equal(formatVerticalAngle(11.6), "+12°");
  assert.equal(formatVerticalAngle(-3.4), "−3°");
  assert.equal(formatVerticalAngle(0.3), "0°");
});

test("HUD distance and short theatre name formatting", () => {
  assert.equal(formatHudDistance(18.46), "18.5m");
  assert.equal(getTheatreShortName({ name: "PVR ICON, Inorbit Mall" }), "PVR ICON");
  assert.equal(getTheatreShortName({ name: "Prasads Multiplex" }), "Prasads Multiplex");
});
