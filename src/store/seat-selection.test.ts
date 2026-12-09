import assert from "node:assert/strict";
import test from "node:test";
import { getActiveSeatId, useSeatSelection } from "./seat-selection.ts";

test("a seat can be staged on the map before entering its viewpoint", () => {
  useSeatSelection.getState().initialize("staged-room");
  useSeatSelection.getState().selectSeat("G10");
  const state = useSeatSelection.getState();
  assert.equal(state.primarySeatId, "G10");
  assert.equal(state.phase, "map");
});

test("selection follows a deterministic map-to-preview lifecycle", () => {
  const store = useSeatSelection.getState();
  store.initialize("lifecycle-room");
  useSeatSelection.getState().previewSeat("F8");
  assert.equal(useSeatSelection.getState().phase, "selecting");
  assert.equal(useSeatSelection.getState().primarySeatId, "F8");

  useSeatSelection.getState().beginEntering();
  assert.equal(useSeatSelection.getState().phase, "entering");
  useSeatSelection.getState().finishTransition();
  assert.equal(useSeatSelection.getState().phase, "preview");
});

test("rapid seat changes keep only the latest destination", () => {
  useSeatSelection.getState().initialize("rapid-room");
  useSeatSelection.getState().previewSeat("B4");
  const firstToken = useSeatSelection.getState().transitionToken;
  useSeatSelection.getState().previewSeat("F8");
  useSeatSelection.getState().previewSeat("I12");
  const state = useSeatSelection.getState();
  assert.equal(state.primarySeatId, "I12");
  assert.equal(state.phase, "switchingSeat");
  assert.ok(state.transitionToken > firstToken);
});

test("comparison preserves A, selects B, and switches active viewpoint", () => {
  useSeatSelection.getState().initialize("compare-room");
  useSeatSelection.getState().previewSeat("F8");
  useSeatSelection.getState().finishTransition();
  useSeatSelection.getState().startCompare();
  assert.equal(useSeatSelection.getState().phase, "map");
  assert.equal(useSeatSelection.getState().activeSlot, "secondary");

  useSeatSelection.getState().selectCompareSeat("I12");
  useSeatSelection.getState().finishTransition();
  assert.equal(useSeatSelection.getState().phase, "comparing");
  assert.equal(getActiveSeatId(useSeatSelection.getState()), "I12");

  useSeatSelection.getState().setActiveSlot("primary");
  assert.equal(getActiveSeatId(useSeatSelection.getState()), "F8");
  assert.equal(useSeatSelection.getState().phase, "switchingSeat");
});

test("returning to the map preserves the selected seats", () => {
  useSeatSelection.getState().initialize("return-room");
  useSeatSelection.getState().previewSeat("F8");
  useSeatSelection.getState().returnToMap();
  assert.equal(useSeatSelection.getState().phase, "exiting");
  useSeatSelection.getState().finishTransition();
  const state = useSeatSelection.getState();
  assert.equal(state.phase, "map");
  assert.equal(state.primarySeatId, "F8");
});
