// Server-only module (uses node:fs); import it from server components only.
import { existsSync } from "node:fs";
import path from "node:path";
import { HAZE_VIDEO_ENABLED, HAZE_VIDEO_PATHS, type OverlayMedia } from "./media-config";

function publicFileExists(publicPath: string) {
  return existsSync(path.join(process.cwd(), "public", publicPath));
}

/**
 * Resolved at build/render time on the server so the client only ever
 * requests media files that exist (a missing file renders nothing and causes
 * no 404 or console error).
 */
export function getOverlayMedia(): OverlayMedia {
  if (!HAZE_VIDEO_ENABLED) return {};
  return {
    hazePortrait: publicFileExists(HAZE_VIDEO_PATHS.portrait) ? HAZE_VIDEO_PATHS.portrait : undefined,
    hazeLandscape: publicFileExists(HAZE_VIDEO_PATHS.landscape) ? HAZE_VIDEO_PATHS.landscape : undefined,
  };
}
