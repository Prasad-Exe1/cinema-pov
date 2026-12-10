import * as THREE from "three";

/**
 * Procedural fallback for the 3D screen when no poster file exists: a bright,
 * slightly blown-out misty blue-white frame with a soft dark silhouette, in the
 * spirit of the reference still. Mist drifts on the shared ~10 FPS clock.
 */
export function createProjectionTexture(ratio: number) {
  const width = 960;
  const height = Math.round(width / ratio);
  const canvas = document.createElement("canvas");
  const background = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  background.width = width;
  background.height = height;
  const context = canvas.getContext("2d");
  const base = background.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  if (!context || !base) return { texture, update: () => undefined };

  // Light falls off from a hot centre to cool blue edges.
  const light = base.createRadialGradient(width * 0.56, height * 0.42, 0, width * 0.5, height * 0.5, width * 0.62);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.28, "#eef8fc");
  light.addColorStop(0.62, "#bcd8e6");
  light.addColorStop(1, "#86a9bb");
  base.fillStyle = light;
  base.fillRect(0, 0, width, height);

  // Soft silhouette: a hunched figure against the light, blurred into the mist.
  base.save();
  base.filter = `blur(${Math.round(height * 0.012)}px)`;
  base.fillStyle = "rgba(58, 74, 88, 0.82)";
  const cx = width * 0.6;
  const ground = height * 1.02;
  base.beginPath();
  base.ellipse(cx, height * 0.36, height * 0.055, height * 0.065, -0.2, 0, Math.PI * 2); // head
  base.ellipse(cx - width * 0.01, height * 0.52, width * 0.075, height * 0.15, 0.15, 0, Math.PI * 2); // shoulders/torso
  base.ellipse(cx + width * 0.06, height * 0.5, width * 0.05, height * 0.09, -0.6, 0, Math.PI * 2); // raised arm
  base.moveTo(cx - width * 0.07, ground);
  base.quadraticCurveTo(cx - width * 0.06, height * 0.62, cx - width * 0.02, height * 0.6);
  base.lineTo(cx + width * 0.05, height * 0.62);
  base.quadraticCurveTo(cx + width * 0.09, height * 0.8, cx + width * 0.1, ground);
  base.closePath();
  base.fill();
  // A long staff held across the body.
  base.lineWidth = height * 0.018;
  base.strokeStyle = "rgba(58, 74, 88, 0.75)";
  base.beginPath();
  base.moveTo(cx - width * 0.17, height * 0.86);
  base.lineTo(cx + width * 0.03, height * 0.5);
  base.stroke();
  base.restore();

  const blobs = [
    { x: 0.2, y: 0.55, r: 0.32, speed: 0.011, alpha: 0.55 },
    { x: 0.78, y: 0.7, r: 0.28, speed: -0.008, alpha: 0.5 },
    { x: 0.5, y: 0.9, r: 0.36, speed: 0.006, alpha: 0.6 },
    { x: 0.62, y: 0.2, r: 0.22, speed: -0.012, alpha: 0.4 },
  ];

  const update = (timeSeconds: number) => {
    context.globalCompositeOperation = "source-over";
    context.drawImage(background, 0, 0);
    for (const blob of blobs) {
      const x = ((blob.x + timeSeconds * blob.speed) % 1.4 + 1.4) % 1.4 - 0.2;
      const y = blob.y + Math.sin(timeSeconds * 0.3 + blob.x * 7) * 0.02;
      const radius = blob.r * width;
      const mist = context.createRadialGradient(x * width, y * height, 0, x * width, y * height, radius);
      mist.addColorStop(0, `rgba(246, 251, 253, ${blob.alpha})`);
      mist.addColorStop(1, "rgba(246, 251, 253, 0)");
      context.fillStyle = mist;
      context.fillRect(0, 0, width, height);
    }
    texture.needsUpdate = true;
  };

  update(0);
  return { texture, update };
}

/** Cover-fit a loaded image texture onto a screen of the given aspect ratio. */
export function coverFit(texture: THREE.Texture, screenRatio: number) {
  const image = texture.image as { width: number; height: number } | undefined;
  if (!image?.width || !image.height) return;
  const imageRatio = image.width / image.height;
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  if (imageRatio > screenRatio) {
    texture.repeat.x = screenRatio / imageRatio;
    texture.offset.x = (1 - texture.repeat.x) / 2;
  } else {
    texture.repeat.y = imageRatio / screenRatio;
    texture.offset.y = (1 - texture.repeat.y) / 2;
  }
  texture.needsUpdate = true;
}
