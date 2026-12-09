import { CinemaSimulator } from "@/components/auditorium/cinema-simulator";
import type { Auditorium, Theatre } from "@/types/cinema";

export function AuditoriumExperience({
  theatre,
  auditorium,
}: {
  theatre: Theatre;
  auditorium: Auditorium;
}) {
  return (
    <CinemaSimulator theatre={theatre} auditorium={auditorium} />
  );
}
