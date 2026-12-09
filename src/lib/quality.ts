/**
 * Rendering quality tiers for the POV scene.
 *
 * A tier is picked once per browser session: a heuristic from device signals,
 * refined by a one-time 30-frame FPS probe on the scene's first mount, then
 * persisted in sessionStorage. Every cinematic feature documents its tier
 * behaviour in `QUALITY_SETTINGS`.
 */

export type QualityTier = "high" | "medium" | "low";

export const QUALITY_TIERS: readonly QualityTier[] = ["high", "medium", "low"];

export type QualitySignals = {
  hardwareConcurrency?: number;
  /** navigator.deviceMemory in GiB (Chromium only). */
  deviceMemory?: number;
  saveData?: boolean;
  reducedMotion?: boolean;
};

export type QualitySettings = {
  /** Canvas device-pixel-ratio range. */
  dpr: [number, number];
  /** Projector beam flickers ±3 %; otherwise static. */
  beamFlicker: boolean;
  /** Dust motes inside the beam (0 = off). */
  dustMotes: number;
  /** Audience silhouettes: every row, or only the 3 rows ahead of the seat. */
  audience: "all" | "rows-ahead";
  /** MeshPhysicalMaterial sheen on seat upholstery. */
  seatSheen: boolean;
  /** CSS film-grain overlay. */
  filmGrain: boolean;
  /** Optional haze video overlay. */
  hazeVideo: boolean;
};

export const QUALITY_SETTINGS: Record<QualityTier, QualitySettings> = {
  high: {
    dpr: [1, 1.5],
    beamFlicker: true,
    dustMotes: 400,
    audience: "all",
    seatSheen: true,
    filmGrain: true,
    hazeVideo: true,
  },
  medium: {
    dpr: [1, 1.25],
    beamFlicker: true,
    dustMotes: 200,
    audience: "all",
    seatSheen: false,
    filmGrain: true,
    hazeVideo: true,
  },
  low: {
    dpr: [1, 1],
    beamFlicker: false,
    dustMotes: 0,
    audience: "rows-ahead",
    seatSheen: false,
    filmGrain: false,
    hazeVideo: false,
  },
};

const ORDER: Record<QualityTier, number> = { high: 0, medium: 1, low: 2 };

function lower(tier: QualityTier, steps = 1): QualityTier {
  return QUALITY_TIERS[Math.min(QUALITY_TIERS.length - 1, ORDER[tier] + steps)];
}

/** Tier from device signals alone (before any FPS probe). */
export function heuristicTier(signals: QualitySignals): QualityTier {
  const { hardwareConcurrency: cores, deviceMemory: memory } = signals;
  if (signals.saveData) return "low";
  if ((cores !== undefined && cores <= 2) || (memory !== undefined && memory <= 2)) {
    return "low";
  }
  if (
    signals.reducedMotion ||
    (cores !== undefined && cores <= 4) ||
    (memory !== undefined && memory <= 4)
  ) {
    return "medium";
  }
  return "high";
}

/**
 * Refine a tier with the average frame time of the probe. The probe can only
 * lower the tier, never raise it above the heuristic.
 */
export function tierFromProbe(base: QualityTier, averageFrameMs: number): QualityTier {
  if (!Number.isFinite(averageFrameMs) || averageFrameMs <= 0) return base;
  if (averageFrameMs > 66) return "low"; // < ~15 FPS
  if (averageFrameMs > 34) return lower(base); // < ~30 FPS
  return base;
}

export function parseTier(value: unknown): QualityTier | null {
  return value === "high" || value === "medium" || value === "low" ? value : null;
}

/** `?quality=low|medium|high`. Callers only honour this in development. */
export function readQualityOverride(search: string): QualityTier | null {
  try {
    return parseTier(new URLSearchParams(search).get("quality"));
  } catch {
    return null;
  }
}

export const QUALITY_STORAGE_KEY = "cinema-pov-quality";

type StoredQuality = { tier: QualityTier; source: "probe" | "heuristic" | "override" | "qa" };

export function readStoredQuality(storage: Pick<Storage, "getItem"> | undefined): StoredQuality | null {
  try {
    const raw = storage?.getItem(QUALITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredQuality>;
    const tier = parseTier(parsed.tier);
    return tier ? { tier, source: parsed.source ?? "heuristic" } : null;
  } catch {
    return null;
  }
}

export function writeStoredQuality(
  storage: Pick<Storage, "setItem"> | undefined,
  value: StoredQuality,
) {
  try {
    storage?.setItem(QUALITY_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Private mode / disabled storage: keep the in-memory tier only.
  }
}

/* ---------- Tiny external store shared by the DOM overlays and the scene. ---------- */

type Listener = () => void;
const listeners = new Set<Listener>();
let current: { tier: QualityTier; probed: boolean } | null = null;

function browserSignals(): QualitySignals {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return {
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    saveData: nav.connection?.saveData === true,
    reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  };
}

function storage(): Storage | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

function initialise() {
  if (current) return current;
  if (typeof window === "undefined") return { tier: "medium" as QualityTier, probed: true };
  const override =
    process.env.NODE_ENV !== "production" ? readQualityOverride(window.location.search) : null;
  if (override) {
    current = { tier: override, probed: true };
    return current;
  }
  const stored = readStoredQuality(storage());
  current = stored
    ? { tier: stored.tier, probed: true }
    : { tier: heuristicTier(browserSignals()), probed: false };
  return current;
}

export function getQualityTier(): QualityTier {
  return initialise().tier;
}

/** True until the one-time FPS probe has run (or a stored/overridden tier exists). */
export function needsQualityProbe(): boolean {
  return !initialise().probed;
}

export function completeQualityProbe(averageFrameMs: number) {
  const state = initialise();
  if (state.probed) return;
  const tier = tierFromProbe(state.tier, averageFrameMs);
  current = { tier, probed: true };
  writeStoredQuality(storage(), { tier, source: "probe" });
  listeners.forEach((listener) => listener());
}

export function subscribeQuality(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
