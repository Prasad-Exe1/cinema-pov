import assert from "node:assert/strict";
import test from "node:test";
import {
  heuristicTier,
  QUALITY_SETTINGS,
  readQualityOverride,
  readStoredQuality,
  tierFromProbe,
  writeStoredQuality,
} from "./quality.ts";

test("heuristic tier follows device signals", () => {
  assert.equal(heuristicTier({ hardwareConcurrency: 8, deviceMemory: 8 }), "high");
  assert.equal(heuristicTier({ hardwareConcurrency: 4, deviceMemory: 8 }), "medium");
  assert.equal(heuristicTier({ hardwareConcurrency: 8, deviceMemory: 4 }), "medium");
  assert.equal(heuristicTier({ hardwareConcurrency: 8, reducedMotion: true }), "medium");
  assert.equal(heuristicTier({ hardwareConcurrency: 2 }), "low");
  assert.equal(heuristicTier({ hardwareConcurrency: 12, saveData: true }), "low");
  assert.equal(heuristicTier({}), "high");
});

test("FPS probe can only lower the tier", () => {
  assert.equal(tierFromProbe("high", 16), "high");
  assert.equal(tierFromProbe("medium", 12), "medium");
  assert.equal(tierFromProbe("high", 40), "medium");
  assert.equal(tierFromProbe("medium", 40), "low");
  assert.equal(tierFromProbe("high", 90), "low");
  assert.equal(tierFromProbe("high", Number.NaN), "high");
});

test("quality override and storage parsing are defensive", () => {
  assert.equal(readQualityOverride("?quality=low"), "low");
  assert.equal(readQualityOverride("?seat=G10&quality=HIGH"), null);
  assert.equal(readQualityOverride(""), null);

  const memory = new Map<string, string>();
  const store = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => void memory.set(key, value),
  };
  assert.equal(readStoredQuality(store), null);
  writeStoredQuality(store, { tier: "medium", source: "probe" });
  assert.deepEqual(readStoredQuality(store), { tier: "medium", source: "probe" });
  memory.set("cinema-pov-quality", "{not json");
  assert.equal(readStoredQuality(store), null);
  const throwing = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
  assert.equal(readStoredQuality(throwing), null);
  assert.doesNotThrow(() => writeStoredQuality(throwing, { tier: "low", source: "probe" }));
});

test("tier settings stay within the documented budgets", () => {
  assert.equal(QUALITY_SETTINGS.high.dustMotes, 400);
  assert.equal(QUALITY_SETTINGS.medium.dustMotes, 200);
  assert.equal(QUALITY_SETTINGS.low.dustMotes, 0);
  assert.equal(QUALITY_SETTINGS.low.beamFlicker, false);
  assert.equal(QUALITY_SETTINGS.low.audience, "rows-ahead");
  assert.equal(QUALITY_SETTINGS.low.filmGrain, false);
});
