/** Feature flag for the optional haze video overlay on the POV preview. */
export const HAZE_VIDEO_ENABLED = true;

export const HAZE_VIDEO_PATHS = {
  portrait: "/media/overlays/haze-916.mp4",
  landscape: "/media/overlays/haze-169.mp4",
} as const;

/** Still shown on the 3D screen when present (cover-fit, never stretched). */
export const SCREEN_POSTER_PATH = "/media/reels/poster-leviathan.jpg";

export type OverlayMedia = {
  hazePortrait?: string;
  hazeLandscape?: string;
  screenPoster?: string;
};
