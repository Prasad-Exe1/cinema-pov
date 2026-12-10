"use client";

import { useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getAudienceSeats, hashUnit } from "@/lib/audience";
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

/**
 * Ceiling-hung projector just above and in front of the screen, so from
 * almost every seat it sits above the picture with its light fanning out
 * through the haze (reference phone 3 composition; stylised, see master
 * context section 9).
 */
export function getProjectorLens(auditorium: Auditorium, bounds: RoomBounds) {
  const screenTop = auditorium.screen.bottomHeightM + auditorium.screen.heightM;
  const z = THREE.MathUtils.clamp(auditorium.room.firstRowDistanceM * 0.55, 2.2, 5);
  const y = Math.min(bounds.heightM - 0.55, screenTop + 1.5);
  return new THREE.Vector3(0, y, z);
}

const raysVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;

const raysFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uFlicker;
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    float t = vUv.y;
    float a = vUv.x * 6.28318;
    float streak = 0.55 + 0.45 * pow(abs(sin(a * 7.0 + sin(a * 19.0) * 1.2)), 2.0);
    float along = pow(1.0 - t, 2.2) * smoothstep(0.0, 0.03, t);
    float facing = smoothstep(0.0, 0.55, vFacing);
    float alpha = uIntensity * along * streak * facing * uFlicker;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

/**
 * Light scattering from the lens through the haze: an open additive cone with
 * soft streaks, opening up and back towards the audience (the bright fan
 * above the projector in the reference).
 */
function LensRays({ lens, ceilingY, flicker }: { lens: THREE.Vector3; ceilingY: number; flicker: { value: number } }) {
  const { geometry, quaternion } = useMemo(() => {
    const direction = new THREE.Vector3(0, 0.92, 0.38).normalize();
    const length = Math.max(5, (ceilingY - lens.y) / direction.y + 3);
    const cone = new THREE.CylinderGeometry(length * 0.62, 0.04, length, 64, 8, true);
    cone.translate(0, length / 2, 0);
    return {
      geometry: cone,
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction),
    };
  }, [ceilingY, lens.y]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: raysVertex,
        fragmentShader: raysFragment,
        uniforms: {
          uColor: { value: new THREE.Color("#c6dfea") },
          uIntensity: { value: 0.7 },
          uFlicker: flicker,
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      }),
    [flicker],
  );
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={lens}
      quaternion={quaternion}
      renderOrder={3}
      frustumCulled={false}
    />
  );
}

let lensGlowTexture: THREE.CanvasTexture | null = null;

function getLensGlowTexture() {
  if (lensGlowTexture) return lensGlowTexture;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.12, "rgba(220,238,246,0.85)");
    gradient.addColorStop(0.4, "rgba(150,190,210,0.22)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  lensGlowTexture = new THREE.CanvasTexture(canvas);
  lensGlowTexture.colorSpace = THREE.SRGBColorSpace;
  return lensGlowTexture;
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
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

const beamVertex = /* glsl */ `
  attribute float aT;
  attribute float aU;
  varying float vT;
  varying float vU;
  varying float vFacing;
  void main() {
    vT = aT;
    vU = aU;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    // Faces seen edge-on would collapse into bright lines; fade them out.
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;

const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uFlicker;
  varying float vT;
  varying float vU;
  varying float vFacing;
  void main() {
    float edge = pow(sin(3.14159 * vU), 2.0);
    float lensGlow = mix(1.6, 0.3, pow(vT, 0.55));
    float nearLens = smoothstep(0.0, 0.035, vT);
    float atScreen = 1.0 - smoothstep(0.93, 1.0, vT) * 0.6;
    float facing = smoothstep(0.2, 0.75, vFacing);
    float alpha = uIntensity * edge * lensGlow * nearLens * atScreen * facing * uFlicker;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

/**
 * Ceiling-hung projector housing with a hot lens glow plus an additive light cone to the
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
          uIntensity: { value: 0.42 },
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
      <LensRays lens={lens} ceilingY={bounds.heightM} flicker={material.uniforms.uFlicker} />
      {/* Ceiling mount, housing, and a lens glow visible from the seats behind. */}
      <mesh position={[lens.x, (lens.y + bounds.heightM) / 2 + 0.1, lens.z + 0.25]}>
        <boxGeometry args={[0.05, bounds.heightM - lens.y, 0.05]} />
        <meshStandardMaterial color="#0c0e0f" roughness={0.7} />
      </mesh>
      <mesh position={[lens.x, lens.y + 0.06, lens.z + 0.3]}>
        <boxGeometry args={[0.66, 0.3, 0.56]} />
        <meshStandardMaterial color="#1a1e20" roughness={0.55} metalness={0.35} />
      </mesh>
      <sprite position={[lens.x, lens.y, lens.z - 0.02]} scale={[2.6, 2.6, 1]} renderOrder={4}>
        <spriteMaterial
          map={getLensGlowTexture()}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          toneMapped={false}
          fog={false}
        />
      </sprite>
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
    float alpha = disc * vAlpha * 0.5;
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
          uSize: { value: 34 },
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
    () => {
      const silhouette = new THREE.MeshStandardMaterial({ color: "#07090a", roughness: 0.82, metalness: 0 });
      // Cool rim light from the screen haze so heads read against the room.
      silhouette.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <dithering_fragment>",
          `float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
          gl_FragColor.rgb += vec3(0.42, 0.56, 0.64) * rim * 0.32;
          #include <dithering_fragment>`,
        );
      };
      return silhouette;
    },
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
    vec2 inner = uInner * 0.72;
    vec2 q = max(abs(p) - inner, 0.0) / max(1.0 - inner, vec2(0.001));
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

function GlowPlane({
  width,
  height,
  innerWidth,
  innerHeight,
  intensity,
  position,
  renderOrder,
}: {
  width: number;
  height: number;
  innerWidth: number;
  innerHeight: number;
  intensity: number;
  position: [number, number, number];
  renderOrder: number;
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: {
          uColor: { value: new THREE.Color("#b4d0dc") },
          uIntensity: { value: intensity },
          uInner: { value: new THREE.Vector2(innerWidth / width, innerHeight / height) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    [height, innerHeight, innerWidth, intensity, width],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh position={position} material={material} renderOrder={renderOrder}>
      <planeGeometry args={[width, height]} />
    </mesh>
  );
}

/**
 * Screen glow in two additive layers: a wide halo just behind the screen
 * (in front of the masking frame), and a faint haze bloom in front of it that
 * softens the screen edges the way projector light scatters in a hazy room.
 */
export function ScreenGlow({ auditorium, centerY }: { auditorium: Auditorium; centerY: number }) {
  const { widthM, heightM } = auditorium.screen;
  return (
    <group>
      <GlowPlane
        width={widthM + 22}
        height={heightM + 14}
        innerWidth={widthM}
        innerHeight={heightM}
        intensity={1.05}
        position={[0, centerY, -0.05]}
        renderOrder={1}
      />
      <GlowPlane
        width={widthM + 6}
        height={heightM + 4.5}
        innerWidth={widthM * 0.7}
        innerHeight={heightM * 0.6}
        intensity={0.2}
        position={[0, centerY, 1.4]}
        renderOrder={5}
      />
    </group>
  );
}

/* ------------------------------------------------------------------------- */
/* Ceiling downlights                                                          */
/* ------------------------------------------------------------------------- */

const CEILING_COLUMNS = [-0.3, 0.3];
const CEILING_ROWS = 4;

/** Dim recessed ceiling lights (one instanced mesh), as in the reference. */
export function CeilingLights({ bounds }: { bounds: RoomBounds }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let index = 0;
    for (let row = 0; row < CEILING_ROWS; row += 1) {
      const z = 2.5 + row * ((bounds.depthM - 5) / (CEILING_ROWS - 1));
      for (const column of CEILING_COLUMNS) {
        dummy.position.set(column * bounds.widthM, bounds.heightM - 0.02, z);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        index += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [bounds, invalidate]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, CEILING_ROWS * CEILING_COLUMNS.length]}>
      <circleGeometry args={[0.09, 16]} />
      <meshBasicMaterial color="#7f98a3" side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}
