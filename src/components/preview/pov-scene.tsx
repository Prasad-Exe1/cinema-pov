"use client";

import { Canvas, useThree } from "@react-three/fiber";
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

export type CameraMotionMode = "enter" | "switch" | "exit" | "settled";
const PROJECTION_EPOCH_MS = typeof performance === "undefined" ? 0 : performance.now();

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
  return (
    <Canvas
      dpr={[1, 1.5]}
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
        gl.toneMappingExposure = 1.08;
        gl.domElement.style.touchAction = "none";
        gl.domElement.style.cursor = "grab";
        gl.domElement.tabIndex = 0;
      }}
      aria-label={`Seated cinema perspective from ${seat.id}. Drag to look around. ${auditorium.geometryStatus} geometry.`}
    >
      <color attach="background" args={["#030506"]} />
      <fog attach="fog" args={["#030506", 24, 68]} />
      <InitialRender />
      <CameraController
        auditorium={auditorium}
        seat={seat}
        motionMode={motionMode}
        resetViewToken={resetViewToken}
        onTransitionComplete={onTransitionComplete}
      />
      <AuditoriumWorld auditorium={auditorium} selectedSeat={seat} active={active} />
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

function AuditoriumWorld({ auditorium, selectedSeat, active }: { auditorium: Auditorium; selectedSeat: Seat; active: boolean }) {
  const bounds = useMemo(() => getRoomBounds(auditorium), [auditorium]);
  const centerY = getScreenCenterHeightM(auditorium);
  return (
    <group>
      <RoomShell bounds={bounds} />
      <TieredFloor auditorium={auditorium} widthM={bounds.widthM} />
      <Aisles auditorium={auditorium} bounds={bounds} />
      <CinemaSeats auditorium={auditorium} selectedSeatId={selectedSeat.id} />
      <SelectedSeatMarker auditorium={auditorium} seat={selectedSeat} />
      <ProjectionScreen auditorium={auditorium} centerY={centerY} active={active} />
      <AcousticPanels bounds={bounds} />
      <RoomLighting centerY={centerY} depthM={bounds.depthM} />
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

function TieredFloor({ auditorium, widthM }: { auditorium: Auditorium; widthM: number }) {
  const { firstRowDistanceM, rowSpacingM, rowRiseM } = auditorium.room;
  return (
    <group>
      {auditorium.seatMap.rows.map((row) => {
        const platformTop = row.index * rowRiseM + 0.06;
        const z = firstRowDistanceM + row.index * rowSpacingM;
        return (
          <group key={row.label}>
            <mesh position={[0, platformTop / 2, z]}>
              <boxGeometry args={[widthM, Math.max(platformTop, 0.08), rowSpacingM + 0.02]} />
              <meshStandardMaterial color={row.index % 2 ? "#101314" : "#0d1011"} roughness={0.98} />
            </mesh>
            <mesh position={[0, platformTop + 0.008, z - rowSpacingM / 2 + 0.035]}>
              <boxGeometry args={[widthM, 0.016, 0.035]} />
              <meshBasicMaterial color="#242a2c" />
            </mesh>
          </group>
        );
      })}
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

function CinemaSeats({ auditorium, selectedSeatId }: { auditorium: Auditorium; selectedSeatId: string }) {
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
          : chair.category === "recliner" ? "#7d1219" : chair.category === "premium" ? "#a3161f" : "#9a141c",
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
      <instancedMesh ref={cushionRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.cushion} /><meshStandardMaterial roughness={0.86} metalness={0.02} /></instancedMesh>
      <instancedMesh ref={backRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.back} /><meshStandardMaterial roughness={0.9} metalness={0.02} /></instancedMesh>
      <instancedMesh ref={shellRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.shell} /><meshStandardMaterial color="#111617" roughness={0.72} metalness={0.08} /></instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, chairSeats.length]}><primitive attach="geometry" object={geometries.head} /><meshStandardMaterial roughness={0.88} /></instancedMesh>
      <instancedMesh ref={armRef} args={[undefined, undefined, chairSeats.length * 2]}><primitive attach="geometry" object={geometries.arm} /><meshStandardMaterial color="#1b2022" roughness={0.7} metalness={0.1} /></instancedMesh>
      <instancedMesh ref={supportRef} args={[undefined, undefined, chairSeats.length]}><cylinderGeometry args={[0.045, 0.065, 0.3, 8]} /><meshStandardMaterial color="#15191a" roughness={0.62} metalness={0.24} /></instancedMesh>
      <instancedMesh ref={baseRef} args={[undefined, undefined, chairSeats.length]}><cylinderGeometry args={[0.15, 0.17, 0.04, 12]} /><meshStandardMaterial color="#101314" roughness={0.72} metalness={0.2} /></instancedMesh>
      <instancedMesh ref={wheelchairRef} args={[undefined, undefined, wheelchairSeats.length]}><ringGeometry args={[0.18, 0.25, 20]} /><meshBasicMaterial color="#747474" transparent opacity={0.7} side={THREE.DoubleSide} /></instancedMesh>
    </group>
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

function ProjectionScreen({ auditorium, centerY, active }: { auditorium: Auditorium; centerY: number; active: boolean }) {
  const geometry = useMemo(() => createScreenGeometry(auditorium), [auditorium]);
  const projection = useMemo(() => createProjectionTexture(auditorium.screen.widthM / auditorium.screen.heightM), [auditorium.screen.heightM, auditorium.screen.widthM]);
  const { invalidate } = useThree();

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const staticFallback =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      navigator.hardwareConcurrency <= 4 ||
      connection?.saveData === true;
    projection.update((performance.now() - PROJECTION_EPOCH_MS) / 1000);
    invalidate();
    if (staticFallback || !active) return;

    const interval = window.setInterval(() => {
      projection.update((performance.now() - PROJECTION_EPOCH_MS) / 1000);
      invalidate();
    }, 100);
    return () => window.clearInterval(interval);
  }, [active, invalidate, projection]);

  useEffect(() => () => { geometry.dispose(); projection.texture.dispose(); }, [geometry, projection]);
  return (
    <group position={[0, centerY, 0]}>
      <mesh position={[0, 0, -0.06]}><planeGeometry args={[auditorium.screen.widthM + 0.48, auditorium.screen.heightM + 0.48]} /><meshStandardMaterial color="#020202" roughness={1} /></mesh>
      <mesh geometry={geometry}><meshBasicMaterial map={projection.texture} toneMapped={false} fog={false} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

function AcousticPanels({ bounds }: { bounds: ReturnType<typeof getRoomBounds> }) {
  return (
    <group>
      {Array.from({ length: 6 }, (_, index) => {
        const z = 2.4 + index * ((bounds.depthM - 4.8) / 5);
        return [-1, 1].map((side) => (
          <mesh key={`${side}-${index}`} position={[side * (bounds.widthM / 2 - 0.05), 3.2, z]} rotation-y={side > 0 ? -Math.PI / 2 : Math.PI / 2}>
            <boxGeometry args={[2.1, 3.4, 0.08]} />
            <meshStandardMaterial color={index % 2 ? "#0f1314" : "#0b0f10"} roughness={0.96} />
          </mesh>
        ));
      })}
    </group>
  );
}

function RoomLighting({ centerY, depthM }: { centerY: number; depthM: number }) {
  return (
    <>
      <ambientLight intensity={0.3} />
      {/* Warm house light so the red upholstery reads during the overhead dive. */}
      <pointLight position={[0, 7.5, depthM * 0.5]} intensity={34} distance={30} decay={1.6} color="#ffd8c4" />
      <hemisphereLight args={["#87a4ae", "#040506", 0.38]} />
      <pointLight position={[0, centerY, 2.2]} intensity={78} distance={44} decay={2} color="#c7d9e0" />
      <pointLight position={[0, 5.8, depthM * 0.72]} intensity={5} distance={22} decay={2} color="#69838d" />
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
  sky.addColorStop(0, "#52717d");
  sky.addColorStop(0.48, "#bdd0d6");
  sky.addColorStop(1, "#455c64");
  backgroundContext.fillStyle = sky;
  backgroundContext.fillRect(0, 0, width, height);
  drawDune(backgroundContext, width, height, 0.58, 0.11, "#66808a", 0.4);
  drawDune(backgroundContext, width, height, 0.69, 0.17, "#415860", 1.6);
  drawDune(backgroundContext, width, height, 0.82, 0.12, "#26363c", 2.4);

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
