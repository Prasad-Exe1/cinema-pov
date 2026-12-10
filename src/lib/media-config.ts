/** Feature flag for the optional haze video overlay on the POV preview. */
export const HAZE_VIDEO_ENABLED = true;

export const HAZE_VIDEO_PATHS = {
  portrait: "/media/overlays/haze-916.mp4",
  landscape: "/media/overlays/haze-169.mp4",
} as const;

export type OverlayMedia = {
  hazePortrait?: string;
  hazeLandscape?: string;
};
