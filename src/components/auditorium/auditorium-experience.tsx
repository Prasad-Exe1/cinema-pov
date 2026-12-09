import { CinemaSimulator } from "@/components/auditorium/cinema-simulator";
import type { OverlayMedia } from "@/lib/media-config";
import type { Auditorium, Theatre } from "@/types/cinema";

export function AuditoriumExperience({
  theatre,
  auditorium,
  media = {},
}: {
  theatre: Theatre;
  auditorium: Auditorium;
  media?: OverlayMedia;
}) {
  return (
    <CinemaSimulator theatre={theatre} auditorium={auditorium} media={media} />
  );
}
