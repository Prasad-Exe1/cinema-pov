import { LandingScreen } from "@/components/landing/landing-screen";
import { getAuditoriumsWithTheatre, getTheatres } from "@/lib/data";

/** Prasads leads, matching the reference flow; the rest keep dataset order. */
const FEATURED_FIRST = "prasads-multiplex-abids";

export default function HomePage() {
  const linked = getAuditoriumsWithTheatre();
  const items = getTheatres()
    .map((theatre) => ({
      theatre,
      auditorium: linked.find((item) => item.theatre.id === theatre.id)?.auditorium ?? null,
    }))
    .sort((a, b) => Number(b.theatre.slug === FEATURED_FIRST) - Number(a.theatre.slug === FEATURED_FIRST));

  return <LandingScreen items={items} />;
}
