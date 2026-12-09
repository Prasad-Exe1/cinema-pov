"use client";

import { useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getAllSeats, getEyeHeightM, getRowDistanceM, type getRoomBounds } from "@/lib/geometry";
import type { QualitySettings } from "@/lib/quality";
import type { Auditorium, Seat } from "@/types/cinema";

type RoomBounds = ReturnType<typeof getRoomBounds>;

/* ------------------------------------------------------------------------- */
/* Scene clock: the single ~10 FPS tick that drives every animated feature.    */
/* ------------------------------------------------------------------------- */

export type SceneClock = {
  /** Shared shader uniform, seconds since the projection epoch. */
  time: { value: number };
  /** False whenever the existing pause conditions apply. */
  animated: boolean;
  subscribe: (listener: (timeSeconds: number) => void) => () => void;
};

const CLOCK_EPOCH_MS = typeof performance === "undefined" ? 0 : performance.now();

/**
 * Uniform/clock objects are long-lived Three.js state, mutated outside React's
 * render cycle on purpose (shader uniforms are read by the GPU, not by React).
 */
function setUniformValue<T>(target: { value: T }, value: T) {
  target.value = value;
}
const TICK_MS = 100;

/**
 * Existing pause conditions: inactive scene, reduced motion, low core count
 * and data saver. Animated features render one static frame instead.
 */
export function motionAllowed() {
  if (typeof window === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    navigator.hardwareConcurrency <= 4 ||
    connection?.saveData === true
  );
}

export function useSceneClockSource(active: boolean): SceneClock {
  const { invalidate } = useThree();
  const listeners = useRef(new Set<(timeSeconds: number) => void>());
  const time = useMemo(() => ({ value: 0 }), []);
  const animated = active && motionAllowed();

  useEffect(() => {
    const tick = () => {
      const seconds = (performance.now() - CLOCK_EPOCH_MS) / 1000;
      setUniformValue(time, seconds);
      listeners.current.forEach((listener) => listener(seconds));
      invalidate();
    };
    tick();
    if (!animated) return;
    const interval = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(interval);
  }, [animated, invalidate, time]);

  return useMemo(
    () => ({
      time,
      animated,
      subscribe: (listener) => {
        listeners.current.add(listener);
        listener(time.value);
        return () => listeners.current.delete(listener);
      },
    }),
    [animated, time],
  );
}

export const SceneClockContext = createContext<SceneClock | null>(null);

export function useSceneClock() {
  const clock = useContext(SceneClockContext);
  if (!clock) throw new Error("useSceneClock must be used inside SceneClockContext");
  return clock;
}

/* ------------------------------------------------------------------------- */
/* Projector beam                                                              */
/* ------------------------------------------------------------------------- */

export function getProjectorLens(auditorium: Auditorium, bounds: RoomBounds) {
  return new THREE.Vector3(0, bounds.heightM - 1.05, bounds.depthM - 0.45);
}

function screenCorners(auditorium: Auditorium, inset = 0.985) {
  const { widthM, heightM, bottomHeightM, curvature } = auditorium.screen;
  let halfWidth = (widthM / 2) * inset;
  let edgeZ = 0;
  if (curvature.type === "curved") {
    const halfArc = Math.min(widthM / (2 * curvature.radiusM), Math.PI * 0.45) * inset;
    halfWidth = curvature.radiusM * Math.sin(halfArc);
    edgeZ = curvature.radiusM * (1 - Math.cos(halfArc));
  }
  const top = bottomHeightM + heightM * (1 - (1 - inset) / 2);
  const bottom = bottomHeightM + heightM * ((1 - inset) / 2);
  return {
    topLeft: new THREE.Vector3(-halfWidth, top, edgeZ),
    topRight: new THREE.Vector3(halfWidth, top, edgeZ),
    bottomRight: new THREE.Vector3(halfWidth, bottom, edgeZ),
    bottomLeft: new THREE.Vector3(-halfWidth, bottom, edgeZ),
  };
}

/**
 * Open pyramid frustum from a small lens aperture to the screen rectangle.
 * Attributes: aT (0 at lens, 1 at screen), aU (0..1 across each face).
 */
function createBeamGeometry(lens: THREE.Vector3, auditorium: Auditorium) {
  const corners = screenCorners(auditorium);
  const aperture = 0.08;
  const lensCorners = [
    lens.clone().add(new THREE.Vector3(-aperture, aperture * 0.6, 0)),
    lens.clone().add(new THREE.Vector3(aperture, aperture * 0.6, 0)),
    lens.clone().add(new THREE.Vector3(aperture, -aperture * 0.6, 0)),
    lens.clone().add(new THREE.Vector3(-aperture, -aperture * 0.6, 0)),
  ];
  const screen = [corners.topLeft, corners.topRight, corners.bottomRight, corners.bottomLeft];
  const segmentsT = 10;
  const segmentsU = 6;
  const positions: number[] = [];
  const tValues: number[] = [];
  const uValues: number[] = [];
  const indices: number[] = [];
  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const point = new THREE.Vector3();

  for (let face = 0; face < 4; face += 1) {
    const base = positions.length / 3;
    const a0 = lensCorners[face];
    const a1 = lensCorners[(face + 1) % 4];
    const b0 = screen[face];
    const b1 = screen[(face + 1) % 4];
    for (let ti = 0; ti <= segmentsT; ti += 1) {
      const t = ti / segmentsT;
      start.lerpVectors(a0, b0, t);
      end.lerpVectors(a1, b1, t);
      for (let ui = 0; ui <= segmentsU; ui += 1) {
        const u = ui / segmentsU;
        point.lerpVectors(start, end, u);
        positions.push(point.x, point.y, point.z);
        tValues.push(t);
        uValues.push(u);
      }
    }
    const row = segmentsU + 1;
    for (let ti = 0; ti < segmentsT; ti += 1) {
      for (let ui = 0; ui < segmentsU; ui += 1) {
        const i0 = base + ti * row + ui;
        indices.push(i0, i0 + row, i0 + 1, i0 + 1, i0 + row, i0 + row + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aT", new THREE.Float32BufferAttribute(tValues, 1));
  geometry.setAttribute("aU", new THREE.Float32BufferAttribute(uValues, 1));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

const beamVertex = /* glsl */ `
  attribute float aT;
  attribute float aU;
  varying float vT;
  varying float vU;
  void main() {
    vT = aT;
    vU = aU;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uFlicker;
  varying float vT;
  varying float vU;
  void main() {
    float edge = smoothstep(0.0, 0.32, vU) * smoothstep(1.0, 0.68, vU);
    float lensGlow = mix(1.0, 0.16, pow(vT, 0.7));
    float nearLens = smoothstep(0.0, 0.035, vT);
    float atScreen = 1.0 - smoothstep(0.93, 1.0, vT) * 0.6;
    float alpha = uIntensity * edge * lensGlow * nearLens * atScreen * uFlicker;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

/**
 * Projector housing on the rear wall plus an additive light cone to the
 * screen. Flicker ±3 % on high/medium; static on low.
 */
export function ProjectorBeam({
  auditorium,
  bounds,
  settings,
}: {
  auditorium: Auditorium;
  bounds: RoomBounds;
  settings: QualitySettings;
}) {
  const clock = useSceneClock();
  const lens = useMemo(() => getProjectorLens(auditorium, bounds), [auditorium, bounds]);
  const geometry = useMemo(() => createBeamGeometry(lens, auditorium), [auditorium, lens]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: beamVertex,
        fragmentShader: beamFragment,
        uniforms: {
          uColor: { value: new THREE.Color("#bcd6e2") },
          uIntensity: { value: 0.13 },
          uFlicker: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    if (!settings.beamFlicker || !clock.animated) {
      setUniformValue(material.uniforms.uFlicker, 1);
      return;
    }
    return clock.subscribe((t) => {
      // Two incommensurate sines read as projector shimmer, bounded to ±3 %.
      const shimmer = Math.sin(t * 13.7) * 0.6 + Math.sin(t * 29.3 + 1.7) * 0.4;
      setUniformValue(material.uniforms.uFlicker, 1 + shimmer * 0.03);
    });
  }, [clock, material, settings.beamFlicker]);

  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  return (
    <group>
      <mesh geometry={geometry} material={material} renderOrder={2} frustumCulled={false} />
      {/* Housing and a hot lens disc on the rear wall. */}
      <mesh position={[lens.x, lens.y + 0.02, lens.z + 0.28]}>
        <boxGeometry args={[0.62, 0.34, 0.5]} />
        <meshStandardMaterial color="#121516" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[lens.x, lens.y, lens.z + 0.02]} rotation-y={Math.PI}>
        <circleGeometry args={[0.07, 20]} />
        <meshBasicMaterial color="#e6f3f8" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------------- */
/* Dust motes                                                                  */
/* ------------------------------------------------------------------------- */

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const moteVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  attribute float aSeed;
  attribute float aT;
  varying float vAlpha;
  void main() {
    vec3 drift = vec3(
      sin(uTime * 0.21 + aSeed * 6.283) * 0.16,
      sin(uTime * 0.13 + aSeed * 12.1) * 0.11 - mod(uTime * 0.012 + aSeed, 1.0) * 0.08,
      cos(uTime * 0.17 + aSeed * 9.3) * 0.16
    );
    vec4 mv = modelViewMatrix * vec4(position + drift, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (0.55 + aSeed * 0.6) / max(-mv.z, 0.5);
    float twinkle = 0.55 + 0.45 * sin(uTime * 1.9 + aSeed * 41.0);
    float inBeam = mix(1.0, 0.35, aT);
    vAlpha = twinkle * inBeam;
  }
`;

const moteFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float disc = smoothstep(0.5, 0.0, d);
    float alpha = disc * vAlpha * 0.6;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

/** THREE.Points inside the beam volume: 400 (high), 200 (medium), off (low). */
export function DustMotes({
  auditorium,
  bounds,
  count,
}: {
  auditorium: Auditorium;
  bounds: RoomBounds;
  count: number;
}) {
  const clock = useSceneClock();
  const { gl } = useThree();
  const geometry = useMemo(() => {
    const lens = getProjectorLens(auditorium, bounds);
    const corners = screenCorners(auditorium, 0.9);
    const random = mulberry32(count * 7919 + auditorium.id.length);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const tValues = new Float32Array(count);
    const top = new THREE.Vector3();
    const bottom = new THREE.Vector3();
    const target = new THREE.Vector3();
    const point = new THREE.Vector3();
    for (let index = 0; index < count; index += 1) {
      const t = 0.12 + Math.pow(random(), 0.85) * 0.8;
      const u = 0.12 + random() * 0.76;
      const v = 0.12 + random() * 0.76;
      top.lerpVectors(corners.topLeft, corners.topRight, u);
      bottom.lerpVectors(corners.bottomLeft, corners.bottomRight, u);
      target.lerpVectors(top, bottom, v);
      point.lerpVectors(lens, target, t);
      positions.set([point.x, point.y, point.z], index * 3);
      seeds[index] = random();
      tValues[index] = t;
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    result.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    result.setAttribute("aT", new THREE.BufferAttribute(tValues, 1));
    result.computeBoundingSphere();
    return result;
  }, [auditorium, bounds, count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: moteVertex,
        fragmentShader: moteFragment,
        uniforms: {
          uTime: clock.time,
          uSize: { value: 42 },
          uPixelRatio: { value: 1 },
          uColor: { value: new THREE.Color("#d8e9f0") },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    [clock.time],
  );

  useEffect(() => {
    setUniformValue(material.uniforms.uPixelRatio, gl.getPixelRatio());
  }, [gl, material]);

  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  if (count <= 0) return null;
  return <points geometry={geometry} material={material} renderOrder={3} frustumCulled={false} />;
}

/* ------------------------------------------------------------------------- */
/* Audience silhouettes                                                        */
/* ------------------------------------------------------------------------- */

/** FNV-1a hash of a string to [0, 1). Deterministic across sessions. */
export function hashUnit(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 4294967296;
}

export const AUDIENCE_OCCUPANCY = 0.35;

/**
 * Seats that get a silhouette: ~35 % of non-selected available seats, chosen
 * by hash of seat id. The selected seat, its two neighbours and the seat
 * directly in front are always kept empty so the view is never blocked.
 */
export function getAudienceSeats(
  auditorium: Auditorium,
  selected: Seat,
  mode: QualitySettings["audience"],
) {
  const seats = getAllSeats(auditorium);
  const sameRow = seats
    .filter((seat) => seat.rowIndex === selected.rowIndex)
    .sort((a, b) => a.xM - b.xM);
  const position = sameRow.findIndex((seat) => seat.id === selected.id);
  const keepClear = new Set<string>([selected.id]);
  if (position > 0) keepClear.add(sameRow[position - 1].id);
  if (position >= 0 && position < sameRow.length - 1) keepClear.add(sameRow[position + 1].id);
  const rowAhead = seats.filter((seat) => seat.rowIndex === selected.rowIndex - 1);
  if (rowAhead.length) {
    const inFront = rowAhead.reduce((best, seat) =>
      Math.abs(seat.xM - selected.xM) < Math.abs(best.xM - selected.xM) ? seat : best,
    );
    keepClear.add(inFront.id);
  }

  return seats.filter((seat) => {
    if (keepClear.has(seat.id)) return false;
    if (seat.category === "wheelchair" || seat.availability !== "available") return false;
    if (
      mode === "rows-ahead" &&
      !(seat.rowIndex < selected.rowIndex && seat.rowIndex >= selected.rowIndex - 3)
    ) {
      return false;
    }
    return hashUnit(`${auditorium.id}:${seat.id}`) < AUDIENCE_OCCUPANCY;
  });
}

/**
 * Instanced head + shoulders silhouettes (one sphere and one capsule mesh).
 * Near-black material so the screen spill gives a natural rim light.
 */
export function Audience({
  auditorium,
  selectedSeat,
  mode,
}: {
  auditorium: Auditorium;
  selectedSeat: Seat;
  mode: QualitySettings["audience"];
}) {
  const { invalidate } = useThree();
  const headRef = useRef<THREE.InstancedMesh>(null);
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const occupied = useMemo(
    () => getAudienceSeats(auditorium, selectedSeat, mode),
    [auditorium, mode, selectedSeat],
  );
  const capacity = useMemo(() => Math.max(1, getAllSeats(auditorium).length), [auditorium]);
  const geometries = useMemo(() => {
    const body = new THREE.CapsuleGeometry(0.15, 0.2, 4, 10);
    body.rotateZ(Math.PI / 2);
    return { head: new THREE.SphereGeometry(0.105, 14, 10), body };
  }, []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#07090a", roughness: 0.82, metalness: 0 }),
    [],
  );

  useLayoutEffect(() => {
    const heads = headRef.current;
    const bodies = bodyRef.current;
    if (!heads || !bodies) return;
    const dummy = new THREE.Object3D();
    occupied.forEach((seat, index) => {
      const jitter = hashUnit(`${seat.id}:scale`);
      const yawJitter = hashUnit(`${seat.id}:yaw`);
      const scale = 0.94 + jitter * 0.12; // ±6 %
      const yaw = THREE.MathUtils.degToRad((yawJitter - 0.5) * 16); // ±8°
      const eyeY = getEyeHeightM(auditorium, seat.rowIndex);
      const z = getRowDistanceM(auditorium, seat.rowIndex) + 0.14;

      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(scale);
      dummy.position.set(seat.xM, eyeY + 0.04 * scale, z);
      dummy.updateMatrix();
      heads.setMatrixAt(index, dummy.matrix);

      dummy.scale.set(scale * 1.05, scale, scale * 0.82);
      dummy.position.set(seat.xM, eyeY - 0.27 * scale, z + 0.04);
      dummy.updateMatrix();
      bodies.setMatrixAt(index, dummy.matrix);
    });
    heads.count = occupied.length;
    bodies.count = occupied.length;
    heads.instanceMatrix.needsUpdate = true;
    bodies.instanceMatrix.needsUpdate = true;
    heads.computeBoundingSphere();
    bodies.computeBoundingSphere();
    invalidate();
  }, [auditorium, invalidate, occupied]);

  useEffect(() => () => {
    geometries.head.dispose();
    geometries.body.dispose();
    material.dispose();
  }, [geometries, material]);

  return (
    <group>
      <instancedMesh ref={headRef} args={[geometries.head, material, capacity]} />
      <instancedMesh ref={bodyRef} args={[geometries.body, material, capacity]} />
    </group>
  );
}

/* ------------------------------------------------------------------------- */
/* Screen glow                                                                 */
/* ------------------------------------------------------------------------- */

const glowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform vec2 uInner;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    // Rounded-rectangle distance so the halo hugs the screen shape.
    vec2 q = max(abs(p) - uInner, 0.0) / max(1.0 - uInner, vec2(0.001));
    float d = length(q);
    float glow = pow(clamp(1.0 - d, 0.0, 1.0), 2.4);
    float alpha = glow * uIntensity;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

const glowVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Additive radial halo just behind the screen surface. */
export function ScreenGlow({ auditorium, centerY }: { auditorium: Auditorium; centerY: number }) {
  const { widthM, heightM } = auditorium.screen;
  const glowWidth = widthM + 7;
  const glowHeight = heightM + 5;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: {
          uColor: { value: new THREE.Color("#a9c6d3") },
          uIntensity: { value: 0.32 },
          uInner: { value: new THREE.Vector2(widthM / glowWidth, heightM / glowHeight) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    [glowHeight, glowWidth, heightM, widthM],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh position={[0, centerY, -0.07]} material={material} renderOrder={1}>
      <planeGeometry args={[glowWidth, glowHeight]} />
    </mesh>
  );
}
