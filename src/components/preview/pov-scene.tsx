"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  getAllSeats,
  getCameraPose,
  getRoomBounds,
  getRowDistanceM,
  getScreenCenterHeightM,
  PREVIEW_CAMERA_FOV,
} from "@/lib/geometry";
import type { Auditorium, Seat } from "@/types/cinema";
import { useQualityTier } from "@/hooks/use-quality-tier";
import {
  completeQualityProbe,
  needsQualityProbe,
  QUALITY_SETTINGS,
  type QualitySettings,
  type QualityTier,
} from "@/lib/quality";
import {
  Audience,
  CeilingLights,
  DustMotes,
  ProjectorBeam,
  SceneClockContext,
  ScreenGlow,
  useSceneClock,
  useSceneClockSource,
} from "./cinematic-effects";

export type CameraMotionMode = "enter" | "switch" | "exit" | "settled";

export default function PovScene({
  auditorium,
  seat,
  motionMode,
  active,
  resetViewToken,
  onTransitionComplete,
}: {
  auditorium: Auditorium;
  seat: Seat;
  motionMode: CameraMotionMode;
  active: boolean;
  resetViewToken: number;
  onTransitionComplete?: () => void;
}) {
  const tier = useQualityTier();
  const settings = useMemo(() => withQaOverrides(QUALITY_SETTINGS[tier]), [tier]);
  return (
    <Canvas
      dpr={settings.dpr}
      shadows={false}
      frameloop="demand"
      camera={{
        fov: PREVIEW_CAMERA_FOV,
        near: 0.05,
        far: 120,
        position: [0, 1.2, 12],
      }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.98;
        gl.domElement.style.touchAction = "none";
        gl.domElement.style.cursor = "grab";
        gl.domElement.tabIndex = 0;
      }}
      aria-label={`Seated cinema perspective from ${seat.id}. Drag to look around. ${auditorium.geometryStatus} geometry.`}
    >
      <color attach="background" args={["#030506"]} />
      <fog attach="fog" args={["#030506", 20, 62]} />
      <InitialRender />
      <ResponsiveLens />
      <QualityProbe />
      <SceneDebugHook tier={tier} />
      <CameraController
        auditorium={auditorium}
        seat={seat}
        motionMode={motionMode}
        resetViewToken={resetViewToken}
        onTransitionComplete={onTransitionComplete}
      />
      <SceneClockProvider active={active}>
        <AuditoriumWorld auditorium={auditorium} selectedSeat={seat} settings={settings} />
      </SceneClockProvider>
    </Canvas>
  );
}

function InitialRender() {
  const { invalidate } = useThree();
  useEffect(() => {
    const frame = requestAnimationFrame(() => invalidate());
    return () => cancelAnimationFrame(frame);
  }, [invalidate]);
  return null;
}

/** QA-only: `sessionStorage["cinema-pov-sheen"] = "0"` disables seat sheen to measure its cost. */
function withQaOverrides(settings: QualitySettings): QualitySettings {
  try {
    if (window.sessionStorage.getItem("cinema-pov-sheen") === "0") return { ...settings, seatSheen: false };
  } catch {
    // storage unavailable
  }
  return settings;
}

/**
 * The fixed 58° lens applies to the narrower viewport axis. Three's `fov` is
 * vertical, so in portrait it is widened until the horizontal field is 58°;
 * otherwise a phone would only see ~28° across and lose the room around the
 * screen. Camera position/orientation (the pose invariant) is unchanged.
 */
function applyFov(camera: THREE.PerspectiveCamera, fov: number) {
  camera.fov = fov;
  camera.updateProjectionMatrix();
}

function ResponsiveLens() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || size.height === 0) return;
    const aspect = size.width / size.height;
    const vertical =
      aspect >= 1
        ? PREVIEW_CAMERA_FOV
        : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(PREVIEW_CAMERA_FOV / 2)) / aspect));
    applyFov(camera, vertical);
    invalidate();
  }, [camera, invalidate, size.height, size.width]);
  return null;
}

function SceneClockProvider({ active, children }: { active: boolean; children: React.ReactNode }) {
  const clock = useSceneClockSource(active);
  return <SceneClockContext.Provider value={clock}>{children}</SceneClockContext.Provider>;
}

/**
 * One-time 30-frame FPS probe on the scene's first mount (per session). The
 * measured average frame time can lower the heuristic tier; the result is
 * persisted in sessionStorage by `completeQualityProbe`.
 */
function QualityProbe() {
  const { invalidate } = useThree();
  const probe = useRef<{ frames: number; startedAt: number; done: boolean } | null>(null);
  const handle = useRef(0);

  useEffect(() => {
    if (!needsQualityProbe()) return;
    probe.current = { frames: 0, startedAt: 0, done: false };
    const pump = () => {
      if (!probe.current || probe.current.done) return;
      invalidate();
      handle.current = requestAnimationFrame(pump);
    };
    handle.current = requestAnimationFrame(pump);
    return () => cancelAnimationFrame(handle.current);
  }, [invalidate]);

  useFrame(() => {
    const state = probe.current;
    if (!state || state.done) return;
    const now = performance.now();
    // Skip the first frame (shader compilation) before timing.
    if (state.frames === 0) state.startedAt = now;
    state.frames += 1;
    if (state.frames > 30) {
      state.done = true;
      cancelAnimationFrame(handle.current);
      completeQualityProbe((now - state.startedAt) / 30);
    }
  });
  return null;
}

/**
 * QA-only instrumentation. Enabled by `sessionStorage["cinema-pov-debug"] = "1"`
 * (set by visual-qa scripts); exposes renderer.info and a frame benchmark.
 */
function SceneDebugHook({ tier }: { tier: QualityTier }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let enabled = false;
    try {
      enabled = window.sessionStorage.getItem("cinema-pov-debug") === "1";
    } catch {
      enabled = false;
    }
    if (!enabled) return;
    const target = window as Window & { __cinemaPovDebug?: unknown };
    target.__cinemaPovDebug = {
      tier,
      info: () => {
        gl.render(scene, camera);
        const { calls, triangles, points } = gl.info.render;
        return { calls, triangles, points, pixelRatio: gl.getPixelRatio() };
      },
      /**
       * Two measurements over `frames` frames:
       * - renderMs: one gl.render plus a 1px readPixels, which blocks until
       *   the GPU (here SwiftShader) has actually finished the frame;
       * - frameIntervalMs: the rAF-to-rAF interval while rendering every
       *   frame, i.e. the frame time a user would see.
       */
      benchmark: (frames = 120) =>
        new Promise((resolve) => {
          const context = gl.getContext();
          const pixel = new Uint8Array(4);
          const renderSamples: number[] = [];
          const intervalSamples: number[] = [];
          let previous = 0;
          const stats = (values: number[]) => {
            const sorted = [...values].sort((a, b) => a - b);
            const average = sorted.reduce((sum, value) => sum + value, 0) / Math.max(1, sorted.length);
            return {
              averageMs: Number(average.toFixed(2)),
              p95Ms: Number((sorted[Math.floor(sorted.length * 0.95)] ?? 0).toFixed(2)),
            };
          };
          const step = (now: number) => {
            if (previous) intervalSamples.push(now - previous);
            previous = now;
            const start = performance.now();
            gl.render(scene, camera);
            context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, pixel);
            renderSamples.push(performance.now() - start);
            if (renderSamples.length < frames) {
              requestAnimationFrame(step);
            } else {
              resolve({
                frames,
                renderMs: stats(renderSamples),
                frameIntervalMs: stats(intervalSamples),
                calls: gl.info.render.calls,
                triangles: gl.info.render.triangles,
                points: gl.info.render.points,
              });
            }
          };
          requestAnimationFrame(step);
        }),
    };
    return () => {
      delete target.__cinemaPovDebug;
    };
  }, [camera, gl, scene, tier]);
  return null;
}

function quaternionLookingAt(position: THREE.Vector3, target: THREE.Vector3) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.copy(position);
  camera.lookAt(target);
  return camera.quaternion.clone();
}

function CameraController({
  auditorium,
  seat,
  motionMode,
  resetViewToken,
  onTransitionComplete,
}: {
  auditorium: Auditorium;
  seat: Seat;
  motionMode: CameraMotionMode;
  resetViewToken: number;
  onTransitionComplete?: () => void;
}) {
  const { camera, gl, invalidate } = useThree();
  const frameRef = useRef(0);
  const transitioningRef = useRef(false);
  const baseQuaternionRef = useRef(new THREE.Quaternion());
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const pointerRef = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    cancelAnimationFrame(frameRef.current);
    const pose = getCameraPose(auditorium, seat);
    const bounds = getRoomBounds(auditorium);
    const destination = new THREE.Vector3(...pose.position);
    const destinationTarget = new THREE.Vector3(...pose.target);
    const destinationQuaternion = quaternionLookingAt(destination, destinationTarget);
    baseQuaternionRef.current.copy(destinationQuaternion);
    yawRef.current = 0;
    pitchRef.current = 0;

    if (motionMode === "settled") {
      camera.position.copy(destination);
      camera.quaternion.copy(destinationQuaternion);
      invalidate();
      return;
    }

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rowZ = getRowDistanceM(auditorium, seat.rowIndex);
    const seatFocus = new THREE.Vector3(seat.xM, seat.rowIndex * auditorium.room.rowRiseM + 0.45, rowZ);
    // Overhead framing that mirrors the tilted 2D map: high above the chosen
    // seat, a little behind it, looking down so the selected (orange) chair is centred.
    const overheadPosition = new THREE.Vector3(
      seat.xM * 0.7,
      Math.min(bounds.heightM - 0.6, destination.y + 8.5),
      rowZ + 1.6,
    );
    const approachPosition = new THREE.Vector3(seat.xM, destination.y + 1.5, rowZ + 1.35);

    if (motionMode === "switch") {
      if (reducedMotion) {
        camera.position.copy(destination);
        camera.quaternion.copy(destinationQuaternion);
        invalidate();
        onTransitionComplete?.();
        return;
      }
      const startPosition = camera.position.clone();
      const startQuaternion = camera.quaternion.clone();
      const travelDistance = startPosition.distanceTo(destination);
      const duration = Math.min(760, 400 + travelDistance * 34);
      const curve = new THREE.QuadraticBezierCurve3(
        startPosition,
        startPosition.clone().lerp(destination, 0.5).add(new THREE.Vector3(0, Math.min(1.25, 0.28 + travelDistance * 0.08), 0)),
        destination,
      );
      const startedAt = performance.now();
      transitioningRef.current = true;
      const animate = (now: number) => {
        const linear = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - linear, 4);
        camera.position.copy(curve.getPoint(eased));
        camera.quaternion.slerpQuaternions(startQuaternion, destinationQuaternion, eased);
        invalidate();
        if (linear < 1) {
          frameRef.current = requestAnimationFrame(animate);
        } else {
          transitioningRef.current = false;
          onTransitionComplete?.();
        }
      };
      frameRef.current = requestAnimationFrame(animate);
      return () => {
        transitioningRef.current = false;
        cancelAnimationFrame(frameRef.current);
      };
    }

    const entering = motionMode === "enter";
    if (reducedMotion) {
      camera.position.copy(entering ? destination : overheadPosition);
      if (entering) camera.quaternion.copy(destinationQuaternion);
      else camera.lookAt(seatFocus);
      invalidate();
      onTransitionComplete?.();
      return;
    }

    // Dive path: overhead -> just above/behind the seat -> seated eye point.
    const curve = new THREE.CubicBezierCurve3(
      overheadPosition,
      new THREE.Vector3(seat.xM * 0.9, overheadPosition.y * 0.55 + approachPosition.y * 0.45, rowZ + 1.9),
      approachPosition,
      destination,
    );
    const lookTarget = new THREE.Vector3();
    const duration = entering ? 1650 : 1150;
    const startedAt = performance.now();
    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const place = (progress: number) => {
      // progress 0 = overhead, 1 = seated. The gaze stays on the chair during
      // the dive, then lifts to the screen in the final third.
      camera.position.copy(curve.getPoint(easeInOut(progress)));
      lookTarget.copy(seatFocus).lerp(destinationTarget, smoothstep(0.52, 1, progress));
      camera.lookAt(lookTarget);
    };

    place(entering ? 0 : 1);
    invalidate();
    transitioningRef.current = true;
    const animate = (now: number) => {
      const linear = Math.min(1, (now - startedAt) / duration);
      place(entering ? linear : 1 - linear);
      invalidate();
      if (linear < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        transitioningRef.current = false;
        if (entering) {
          camera.position.copy(destination);
          camera.quaternion.copy(destinationQuaternion);
          invalidate();
        }
        onTransitionComplete?.();
      }
    };
    frameRef.current = requestAnimationFrame(animate);
    return () => {
      transitioningRef.current = false;
      cancelAnimationFrame(frameRef.current);
    };
  }, [auditorium, camera, invalidate, motionMode, onTransitionComplete, seat]);

  useEffect(() => {
    if (resetViewToken === 0 || transitioningRef.current) return;
    cancelAnimationFrame(frameRef.current);
    const start = camera.quaternion.clone();
    const end = baseQuaternionRef.current.clone();
    const startedAt = performance.now();
    yawRef.current = 0;
    pitchRef.current = 0;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 320);
      const eased = 1 - Math.pow(1 - progress, 3);
      camera.quaternion.slerpQuaternions(start, end, eased);
      invalidate();
      if (progress < 1) frameRef.current = requestAnimationFrame(animate);
    };
    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [camera, invalidate, resetViewToken]);

  useEffect(() => {
    const element = gl.domElement;
    const baseEuler = new THREE.Euler(0, 0, 0, "YXZ");

    function applyLook() {
      baseEuler.setFromQuaternion(baseQuaternionRef.current, "YXZ");
      baseEuler.y += yawRef.current;
      baseEuler.x += pitchRef.current;
      camera.quaternion.setFromEuler(baseEuler);
      invalidate();
    }

    function pointerDown(event: PointerEvent) {
      if (transitioningRef.current) return;
      pointerRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      element.setPointerCapture(event.pointerId);
      element.style.cursor = "grabbing";
    }

    function pointerMove(event: PointerEvent) {
      const pointer = pointerRef.current;
      if (!pointer || pointer.id !== event.pointerId || transitioningRef.current) return;
      yawRef.current = THREE.MathUtils.clamp(yawRef.current - (event.clientX - pointer.x) * 0.0035, -0.9, 0.9);
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - (event.clientY - pointer.y) * 0.003, -0.48, 0.42);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      applyLook();
    }

    function pointerUp(event: PointerEvent) {
      if (pointerRef.current?.id !== event.pointerId) return;
      pointerRef.current = null;
      element.style.cursor = "grab";
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    }

    function keyDown(event: KeyboardEvent) {
      const step = 0.055;
      if (event.key === "ArrowLeft") yawRef.current = THREE.MathUtils.clamp(yawRef.current + step, -0.9, 0.9);
      else if (event.key === "ArrowRight") yawRef.current = THREE.MathUtils.clamp(yawRef.current - step, -0.9, 0.9);
      else if (event.key === "ArrowUp") pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + step, -0.48, 0.42);
      else if (event.key === "ArrowDown") pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - step, -0.48, 0.42);
      else return;
      event.preventDefault();
      applyLook();
    }

    element.addEventListener("pointerdown", pointerDown);
    element.addEventListener("pointermove", pointerMove);
    element.addEventListener("pointerup", pointerUp);
    element.addEventListener("pointercancel", pointerUp);
    element.addEventListener("keydown", keyDown);
    return () => {
      element.removeEventListener("pointerdown", pointerDown);
      element.removeEventListener("pointermove", pointerMove);
      element.removeEventListener("pointerup", pointerUp);
      element.removeEventListener("pointercancel", pointerUp);
      element.removeEventListener("keydown", keyDown);
    };
  }, [camera, gl, invalidate]);

  return null;
}

function AuditoriumWorld({ auditorium, selectedSeat, settings }: { auditorium: Auditorium; selectedSeat: Seat; settings: QualitySettings }) {
  const bounds = useMemo(() => getRoomBounds(auditorium), [auditorium]);
  const centerY = getScreenCenterHeightM(auditorium);
  return (
    <group>
      <RoomShell bounds={bounds} />
      <TieredFloor auditorium={auditorium} widthM={bounds.widthM} />
      <Aisles auditorium={auditorium} bounds={bounds} />
      <CinemaSeats auditorium={auditorium} selectedSeatId={selectedSeat.id} sheen={settings.seatSheen} />
      <Audience auditorium={auditorium} selectedSeat={selectedSeat} mode={settings.audience} />
      <SelectedSeatMarker auditorium={auditorium} seat={selectedSeat} />
      <ScreenGlow auditorium={auditorium} centerY={centerY} />
      <ProjectionScreen auditorium={auditorium} centerY={centerY} />
      <ProjectorBeam auditorium={auditorium} bounds={bounds} settings={settings} />
      <DustMotes auditorium={auditorium} bounds={bounds} count={settings.dustMotes} />
      <AcousticPanels bounds={bounds} />
      <CeilingLights bounds={bounds} />
      <RoomLighting centerY={centerY} depthM={bounds.depthM} screenHeightM={auditorium.screen.heightM} />
    </group>
  );
}

function RoomShell({ bounds }: { bounds: ReturnType<typeof getRoomBounds> }) {
  const wall = <meshStandardMaterial color="#0d1011" roughness={0.96} side={THREE.DoubleSide} />;
  return (
    <group>
      <mesh position={[0, -0.03, bounds.depthM / 2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[bounds.widthM, bounds.depthM]} />
        <meshStandardMaterial color="#080a0b" roughness={1} />
      </mesh>
      <mesh position={[0, bounds.heightM / 2, -0.08]}>
        <planeGeometry args={[bounds.widthM, bounds.heightM]} />{wall}
      </mesh>
      <mesh position={[-bounds.widthM / 2, bounds.heightM / 2, bounds.depthM / 2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[bounds.depthM, bounds.heightM]} />{wall}
      </mesh>
      <mesh position={[bounds.widthM / 2, bounds.heightM / 2, bounds.depthM / 2]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[bounds.depthM, bounds.heightM]} />{wall}
      </mesh>
      <mesh position={[0, bounds.heightM / 2, bounds.depthM]} rotation-y={Math.PI}>
        <planeGeometry args={[bounds.widthM, bounds.heightM]} />{wall}
      </mesh>
      <mesh position={[0, bounds.heightM, bounds.depthM / 2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[bounds.widthM, bounds.depthM]} />{wall}
      </mesh>
    </group>
  );
}

/** One instanced mesh for the row platforms and one for their nosing strips. */
function TieredFloor({ auditorium, widthM }: { auditorium: Auditorium; widthM: number }) {
  const { firstRowDistanceM, rowSpacingM, rowRiseM } = auditorium.room;
  const rows = auditorium.seatMap.rows;
  const platformRef = useRef<THREE.InstancedMesh>(null);
  const nosingRef = useRef<THREE.InstancedMesh>(null);
  const { invalidate } = useThree();

  useLayoutEffect(() => {
    const platforms = platformRef.current;
    const nosings = nosingRef.current;
    if (!platforms || !nosings) return;
    const dummy = new THREE.Object3D();
    const shade = new THREE.Color();
    rows.forEach((row, index) => {
      const platformTop = row.index * rowRiseM + 0.06;
      const height = Math.max(platformTop, 0.08);
      const z = firstRowDistanceM + row.index * rowSpacingM;
      dummy.position.set(0, platformTop / 2, z);
      dummy.scale.set(widthM, height, rowSpacingM + 0.02);
      dummy.updateMatrix();
      platforms.setMatrixAt(index, dummy.matrix);
      platforms.setColorAt(index, shade.set(row.index % 2 ? "#101314" : "#0d1011"));
      dummy.position.set(0, platformTop + 0.008, z - rowSpacingM / 2 + 0.035);
      dummy.scale.set(widthM, 0.016, 0.035);
      dummy.updateMatrix();
      nosings.setMatrixAt(index, dummy.matrix);
    });
    for (const mesh of [platforms, nosings]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    invalidate();
  }, [firstRowDistanceM, invalidate, rowRiseM, rowSpacingM, rows, widthM]);

  return (
    <group>
      <instancedMesh ref={platformRef} args={[undefined, undefined, rows.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.98} />
      </instancedMesh>
      <instancedMesh ref={nosingRef} args={[undefined, undefined, rows.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#242a2c" />
      </instancedMesh>
    </group>
  );
}

function Aisles({ auditorium, bounds }: { auditorium: Auditorium; bounds: ReturnType<typeof getRoomBounds> }) {
  const seats = getAllSeats(auditorium);
  const sortedX = Array.from(new Set(seats.map((seat) => seat.xM))).sort((a, b) => a - b);
  const centres = sortedX.slice(1).flatMap((x, index) => {
    const previous = sortedX[index];
    return x - previous > auditorium.room.seatSpacingM * 1.45 ? [(x + previous) / 2] : [];
  });
  const sideX = bounds.widthM / 2 - auditorium.room.sideAisleWidthM / 2;
  return (
    <group>
      {[...centres, -sideX, sideX].map((x, index) => (
        <mesh key={`${x}-${index}`} position={[x, 0.055, bounds.depthM / 2]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[index < centres.length ? 0.72 : auditorium.room.sideAisleWidthM, bounds.depthM]} />
          <meshStandardMaterial color="#161b1d" roughness={0.96} />
        </mesh>
      ))}
    </group>
  );
}

function CinemaSeats({ auditorium, selectedSeatId, sheen }: { auditorium: Auditorium; selectedSeatId: string; sheen: boolean }) {
  const seats = useMemo(() => getAllSeats(auditorium), [auditorium]);
  const chairSeats = useMemo(() => seats.filter((seat) => seat.category !== "wheelchair"), [seats]);
  const wheelchairSeats = useMemo(() => seats.filter((seat) => seat.category === "wheelchair"), [seats]);
  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);
  const shellRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const supportRef = useRef<THREE.InstancedMesh>(null);
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const wheelchairRef = useRef<THREE.InstancedMesh>(null);
  const { invalidate } = useThree();
  const seatWidth = Math.min(auditorium.room.seatWidthM, auditorium.room.seatSpacingM * 0.88);

  const geometries = useMemo(() => ({
    cushion: new RoundedBoxGeometry(seatWidth, 0.14, 0.48, 3, 0.055),
    back: new RoundedBoxGeometry(seatWidth, 0.68, 0.14, 3, 0.065),
    shell: new RoundedBoxGeometry(seatWidth * 0.94, 0.72, 0.055, 2, 0.025),
    head: new RoundedBoxGeometry(seatWidth * 0.72, 0.2, 0.12, 3, 0.05),
    arm: new RoundedBoxGeometry(0.07, 0.1, 0.5, 2, 0.025),
  }), [seatWidth]);

  useEffect(() => () => Object.values(geometries).forEach((geometry) => geometry.dispose()), [geometries]);

  useLayoutEffect(() => {
    const meshes = [cushionRef.current, backRef.current, shellRef.current, headRef.current, armRef.current, supportRef.current, baseRef.current];
    if (meshes.some((mesh) => !mesh)) return;
    const [cushions, backs, shells, heads, arms, supports, bases] = meshes as THREE.InstancedMesh[];
    const dummy = new THREE.Object3D();
    const upholstery = new THREE.Color();

    chairSeats.forEach((chair, index) => {
      const platformY = chair.rowIndex * auditorium.room.rowRiseM + 0.07;
      const z = getRowDistanceM(auditorium, chair.rowIndex);
      const widthScale = chair.category === "recliner" ? 1.1 : chair.category === "premium" ? 1.04 : 1;
      const depthScale = chair.category === "recliner" ? 1.18 : 1;
      upholstery.set(
        chair.id === selectedSeatId
          ? "#e8692a"
          : chair.category === "recliner" ? "#33060a" : chair.category === "premium" ? "#45080d" : "#3d070c",
      );

      dummy.rotation.set(-0.06, 0, 0);
      dummy.position.set(chair.xM, platformY + 0.31, z - 0.04);
      dummy.scale.set(widthScale, 1, depthScale);
      dummy.updateMatrix(); cushions.setMatrixAt(index, dummy.matrix); cushions.setColorAt(index, upholstery);

      dummy.rotation.set(-0.09, 0, 0);
      dummy.position.set(chair.xM, platformY + 0.67, z + 0.22);
      dummy.scale.set(widthScale, 1, 1);
      dummy.updateMatrix(); backs.setMatrixAt(index, dummy.matrix); backs.setColorAt(index, upholstery);

      dummy.position.set(chair.xM, platformY + 0.67, z + 0.305);
      dummy.scale.set(widthScale, 1, 1);
      dummy.updateMatrix(); shells.setMatrixAt(index, dummy.matrix);

      dummy.rotation.set(-0.09, 0, 0);
      dummy.position.set(chair.xM, platformY + 1.02, z + 0.215);
      dummy.scale.set(widthScale, 1, 1);
      dummy.updateMatrix(); heads.setMatrixAt(index, dummy.matrix); heads.setColorAt(index, upholstery);

      for (let side = 0; side < 2; side += 1) {
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(chair.xM + (side ? 1 : -1) * seatWidth * widthScale * 0.53, platformY + 0.52, z + 0.01);
        dummy.scale.set(1, 1, depthScale);
        dummy.updateMatrix(); arms.setMatrixAt(index * 2 + side, dummy.matrix);
      }

      dummy.position.set(chair.xM, platformY + 0.16, z + 0.17);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); supports.setMatrixAt(index, dummy.matrix);
      dummy.position.set(chair.xM, platformY + 0.025, z + 0.17);
      dummy.scale.set(widthScale, 1, 1);
      dummy.updateMatrix(); bases.setMatrixAt(index, dummy.matrix);
    });

    wheelchairSeats.forEach((space, index) => {
      const platformY = space.rowIndex * auditorium.room.rowRiseM + 0.085;
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.position.set(space.xM, platformY, getRowDistanceM(auditorium, space.rowIndex));
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); wheelchairRef.current?.setMatrixAt(index, dummy.matrix);
    });

    for (const mesh of [...meshes, wheelchairRef.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    invalidate();
  }, [auditorium, chairSeats, invalidate, seatWidth, selectedSeatId, wheelchairSeats]);

  return (
    <group>
      <instancedMesh ref={cushionRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.cushion} /><VelvetMaterial sheen={sheen} roughness={0.86} /></instancedMesh>
      <instancedMesh ref={backRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.back} /><VelvetMaterial sheen={sheen} roughness={0.9} /></instancedMesh>
      <instancedMesh ref={shellRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.shell} /><meshStandardMaterial color="#111617" roughness={0.72} metalness={0.08} /></instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.head} /><VelvetMaterial sheen={sheen} roughness={0.88} /></instancedMesh>
      <instancedMesh ref={armRef} args={[undefined, undefined, chairSeats.length * 2]}><primitive attach="geometry" object={geometries.arm} /><meshStandardMaterial color="#1b2022" roughness={0.7} metalness={0.1} /></instancedMesh>
      <instancedMesh ref={supportRef} args={[undefined, undefined, chairSeats.length]}><cylinderGeometry args={[0.045, 0.065, 0.3, 8]} /><meshStandardMaterial color="#15191a" roughness={0.62} metalness={0.24} /></instancedMesh>
      <instancedMesh ref={baseRef} args={[undefined, undefined, chairSeats.length]}><cylinderGeometry args={[0.15, 0.17, 0.04, 12]} /><meshStandardMaterial color="#101314" roughness={0.72} metalness={0.2} /></instancedMesh>
      <instancedMesh ref={wheelchairRef} args={[undefined, undefined, wheelchairSeats.length]}><ringGeometry args={[0.18, 0.25, 20]} /><meshBasicMaterial color="#747474" transparent opacity={0.7} side={THREE.DoubleSide} /></instancedMesh>
    </group>
  );
}

/**
 * Deep red velvet. High tier adds MeshPhysicalMaterial sheen, which catches the
 * cool screen light along the seat edges; other tiers use the standard model.
 */
function VelvetMaterial({ sheen, roughness }: { sheen: boolean; roughness: number }) {
  return sheen ? (
    <meshPhysicalMaterial roughness={roughness} metalness={0} sheen={1} sheenRoughness={0.42} sheenColor="#8f3f46" />
  ) : (
    <meshStandardMaterial roughness={roughness} metalness={0.02} />
  );
}

function SelectedSeatMarker({ auditorium, seat }: { auditorium: Auditorium; seat: Seat }) {
  const y = seat.rowIndex * auditorium.room.rowRiseM + 0.09;
  return (
    <mesh position={[seat.xM, y, getRowDistanceM(auditorium, seat.rowIndex)]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.2, 0.24, 24]} />
      <meshBasicMaterial color="#f06f2c" transparent opacity={0.82} side={THREE.DoubleSide} />
    </mesh>
  );
}

function createScreenGeometry(auditorium: Auditorium) {
  const { widthM, heightM, curvature } = auditorium.screen;
  const geometry = new THREE.PlaneGeometry(widthM, heightM, curvature.type === "curved" ? 48 : 1, 1);
  if (curvature.type === "curved") {
    const positions = geometry.attributes.position;
    const halfArc = Math.min(widthM / (2 * curvature.radiusM), Math.PI * 0.45);
    for (let index = 0; index < positions.count; index += 1) {
      const normalizedX = positions.getX(index) / widthM + 0.5;
      const angle = (normalizedX * 2 - 1) * halfArc;
      positions.setX(index, curvature.radiusM * Math.sin(angle));
      positions.setZ(index, curvature.radiusM * (1 - Math.cos(angle)));
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return geometry;
}

function ProjectionScreen({ auditorium, centerY }: { auditorium: Auditorium; centerY: number }) {
  const geometry = useMemo(() => createScreenGeometry(auditorium), [auditorium]);
  const projection = useMemo(() => createProjectionTexture(auditorium.screen.widthM / auditorium.screen.heightM), [auditorium.screen.heightM, auditorium.screen.widthM]);
  const clock = useSceneClock();

  // Driven by the shared ~10 FPS scene clock, which already applies the
  // pause conditions (inactive, reduced motion, <=4 cores, data saver).
  useEffect(() => clock.subscribe((seconds) => projection.update(seconds)), [clock, projection]);

  useEffect(() => () => { geometry.dispose(); projection.texture.dispose(); }, [geometry, projection]);
  return (
    <group position={[0, centerY, 0]}>
      <mesh position={[0, 0, -0.06]}><planeGeometry args={[auditorium.screen.widthM + 0.2, auditorium.screen.heightM + 0.2]} /><meshBasicMaterial color="#010101" /></mesh>
      <mesh geometry={geometry}><meshBasicMaterial map={projection.texture} toneMapped={false} fog={false} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

function AcousticPanels({ bounds }: { bounds: ReturnType<typeof getRoomBounds> }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const shade = new THREE.Color();
    let index = 0;
    for (let panel = 0; panel < 6; panel += 1) {
      const z = 2.4 + panel * ((bounds.depthM - 4.8) / 5);
      for (const side of [-1, 1]) {
        dummy.position.set(side * (bounds.widthM / 2 - 0.05), 3.2, z);
        dummy.rotation.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        mesh.setColorAt(index, shade.set(panel % 2 ? "#0f1314" : "#0b0f10"));
        index += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [bounds, invalidate]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 12]}>
      <boxGeometry args={[2.1, 3.4, 0.08]} />
      <meshStandardMaterial roughness={0.96} />
    </instancedMesh>
  );
}

function RoomLighting({ centerY, depthM, screenHeightM }: { centerY: number; depthM: number; screenHeightM: number }) {
  return (
    <>
      <ambientLight intensity={0.16} />
      {/* Dim warm house light: keeps the velvet readable during the overhead
          dive without competing with the cool screen light. */}
      <pointLight position={[0, 7.5, depthM * 0.5]} intensity={9} distance={28} decay={1.7} color="#ffc9a3" />
      <hemisphereLight args={["#6f8c98", "#020303", 0.26]} />
      {/* Screen spill: lowered and pushed out so it rims the front rows'
          headrests and the audience silhouettes with cool light. */}
      <pointLight position={[0, centerY - screenHeightM * 0.22, 3.2]} intensity={92} distance={46} decay={1.9} color="#cfe3ec" />
      <pointLight position={[0, 5.8, depthM * 0.72]} intensity={4} distance={22} decay={2} color="#69838d" />
    </>
  );
}

function createProjectionTexture(ratio: number) {
  const width = 960;
  const height = Math.round(width / ratio);
  const canvas = document.createElement("canvas");
  const background = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  background.width = width;
  background.height = height;
  const context = canvas.getContext("2d");
  const backgroundContext = background.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  if (!context || !backgroundContext) {
    return { texture, update: () => undefined };
  }

  const sky = backgroundContext.createLinearGradient(0, 0, 0, height);
  // Bright, slightly blown-out projection like the reference frame.
  sky.addColorStop(0, "#9fc2d0");
  sky.addColorStop(0.5, "#f2f8fa");
  sky.addColorStop(1, "#86a3ae");
  backgroundContext.fillStyle = sky;
  backgroundContext.fillRect(0, 0, width, height);
  drawDune(backgroundContext, width, height, 0.58, 0.11, "#88a3ad", 0.4);
  drawDune(backgroundContext, width, height, 0.69, 0.17, "#5a737c", 1.6);
  drawDune(backgroundContext, width, height, 0.82, 0.12, "#34474e", 2.4);

  const update = (timeSeconds: number) => {
    context.clearRect(0, 0, width, height);
    context.drawImage(background, 0, 0);
    const pulse = 1 + Math.sin(timeSeconds * 0.45) * 0.035;
    context.fillStyle = "rgba(235,245,247,.8)";
    context.beginPath();
    context.arc(width * 0.72, height * 0.27, height * 0.07 * pulse, 0, Math.PI * 2);
    context.fill();

    const travel = (timeSeconds * 0.0075) % 0.055;
    const personX = width * (0.49 + travel);
    const personY = height * (0.59 + Math.sin(timeSeconds * 1.7) * 0.002);
    context.fillStyle = "#252525";
    context.beginPath();
    context.arc(personX, personY, height * 0.018, 0, Math.PI * 2);
    context.fill();
    context.fillRect(personX - width * 0.006, personY + height * 0.014, width * 0.012, height * 0.09);
    texture.needsUpdate = true;
  };

  update(0);
  return { texture, update };
}

function drawDune(context: CanvasRenderingContext2D, width: number, height: number, baseline: number, amplitude: number, color: string, phase: number) {
  context.beginPath();
  context.moveTo(0, height);
  for (let step = 0; step <= 32; step += 1) {
    const x = (step / 32) * width;
    const y = height * baseline + Math.sin(step * 0.25 + phase) * height * amplitude + Math.sin(step * 0.09 + phase) * height * amplitude * 0.45;
    context.lineTo(x, y);
  }
  context.lineTo(width, height);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}
