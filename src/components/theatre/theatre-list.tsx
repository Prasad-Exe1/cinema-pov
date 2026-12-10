import { TheatreCard } from "./theatre-card";
import { getAuditoriums, getTheatres } from "@/lib/data";

export function TheatreList({ limit }: { limit?: number }) {
  const theatres = getTheatres();
  const visible = typeof limit === "number" ? theatres.slice(0, limit) : theatres;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map((theatre) => {
        const auditoriums = getAuditoriums().filter(
          (auditorium) => auditorium.theatreId === theatre.id,
        );
        return (
          <TheatreCard
            key={theatre.id}
            theatre={theatre}
            auditoriumCount={auditoriums.length}
            geometryStatus={auditoriums[0]?.geometryStatus}
          />
        );
      })}
    </div>
  );
}
