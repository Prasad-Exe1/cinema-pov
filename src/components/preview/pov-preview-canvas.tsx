"use client";

import dynamic from "next/dynamic";
import { Component, Suspense, type ReactNode } from "react";
import type { OverlayMedia } from "@/lib/media-config";
import type { Auditorium, Seat } from "@/types/cinema";
import { CinematicOverlays } from "./cinematic-overlays";
import type { CameraMotionMode } from "./pov-scene";
import { cn } from "@/lib/utils";

const loadPovScene = () => import("./pov-scene");

const PovScene = dynamic(loadPovScene, {
  ssr: false,
  loading: () => <CanvasLoading />,
});

export function preloadPovScene() {
  return loadPovScene();
}

export function PovPreviewCanvas({
  auditorium,
  seat,
  motionMode = "enter",
  active = true,
  resetViewToken = 0,
  onTransitionComplete,
  media = {},
  className,
}: {
  auditorium: Auditorium;
  seat: Seat;
  motionMode?: CameraMotionMode;
  active?: boolean;
  resetViewToken?: number;
  onTransitionComplete?: () => void;
  media?: OverlayMedia;
  className?: string;
}) {
  return (
    <div className={cn("relative h-full w-full", className)}>
      <CanvasErrorBoundary>
        <Suspense fallback={<CanvasLoading />}>
          <PovScene
            auditorium={auditorium}
            seat={seat}
            motionMode={motionMode}
            active={active}
            resetViewToken={resetViewToken}
            onTransitionComplete={onTransitionComplete}
            screenPoster={media.screenPoster}
          />
        </Suspense>
      </CanvasErrorBoundary>
      <CinematicOverlays active={active} media={media} />
    </div>
  );
}

function CanvasLoading() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#070808]">
      <div className="perspective-bridge" aria-hidden="true">
        <div className="perspective-bridge-screen" />
        <div className="perspective-bridge-floor">
          {Array.from({ length: 9 }, (_, index) => (
            <span key={index} style={{ "--bridge-row": index } as React.CSSProperties} />
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-[28%] flex flex-col items-center">
        <div className="relative h-px w-32 bg-line">
          <span className="absolute inset-y-0 left-0 w-10 animate-shimmer bg-accent/60" />
        </div>
        <p className="mt-4 text-[12px] text-faint">
          Entering auditorium
        </p>
      </div>
    </div>
  );
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070808] px-6 text-center">
          <p className="text-sm text-ink">3D preview unavailable</p>
          <p className="mt-1 max-w-xs text-xs leading-5 text-faint">
            This device could not start WebGL. Seat metrics are still
            available below.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

