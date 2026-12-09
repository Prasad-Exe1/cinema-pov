"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useQualityTier } from "@/hooks/use-quality-tier";
import type { OverlayMedia } from "@/lib/media-config";
import { QUALITY_SETTINGS } from "@/lib/quality";

let grainDataUrl: string | null = null;

/** A small tiled noise PNG, generated once per page load. */
function getGrainDataUrl() {
  if (grainDataUrl) return grainDataUrl;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const image = context.createImageData(size, size);
  for (let index = 0; index < image.data.length; index += 4) {
    const value = Math.floor(Math.random() * 256);
    image.data[index] = value;
    image.data[index + 1] = value;
    image.data[index + 2] = value;
    image.data[index + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  grainDataUrl = canvas.toDataURL("image/png");
  return grainDataUrl;
}

function subscribeOrientation(callback: () => void) {
  const query = window.matchMedia("(orientation: portrait)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function usePortrait() {
  return useSyncExternalStore(
    subscribeOrientation,
    () => window.matchMedia("(orientation: portrait)").matches,
    () => true,
  );
}

/**
 * CSS-only finishing layers over the POV canvas: vignette, animated film
 * grain (8 steps, opacity .05; off for reduced motion and the low tier) and
 * the optional haze video (screen blend, opacity .35). Media that does not
 * exist is never requested: `media` is resolved on the server.
 */
export function CinematicOverlays({ active, media }: { active: boolean; media: OverlayMedia }) {
  const tier = useQualityTier();
  const settings = QUALITY_SETTINGS[tier];
  const portrait = usePortrait();
  const grainRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hazeSrc = settings.hazeVideo
    ? portrait
      ? media.hazePortrait ?? media.hazeLandscape
      : media.hazeLandscape ?? media.hazePortrait
    : undefined;

  useEffect(() => {
    const node = grainRef.current;
    if (!node) return;
    const url = getGrainDataUrl();
    if (url) node.style.backgroundImage = `url(${url})`;
  }, [settings.filmGrain]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (active && !reduced) {
      video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [active, hazeSrc]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
      {hazeSrc ? (
        <video
          ref={videoRef}
          key={hazeSrc}
          src={hazeSrc}
          muted
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-screen"
        />
      ) : null}
      <div className="pov-vignette absolute inset-0" />
      {settings.filmGrain ? <div ref={grainRef} className="pov-grain" /> : null}
    </div>
  );
}
