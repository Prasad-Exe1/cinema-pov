import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cinema POV",
    short_name: "Cinema POV",
    description:
      "A cinema seat-view simulator for Hyderabad auditoriums. Know your view before you book.",
    start_url: "/",
    display: "standalone",
    background_color: "#030405",
    theme_color: "#030405",
    orientation: "portrait-primary",
    categories: ["entertainment", "utilities"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
