import { seedAuditoriums, seedTheatres } from "@/data/seed";
import { getAllSeats } from "@/lib/geometry";
import type { Auditorium, Theatre } from "@/types/cinema";

export function getTheatres(): Theatre[] {
  return seedTheatres;
}

export function getTheatresByCity(city = "Hyderabad"): Theatre[] {
  return seedTheatres.filter(
    (theatre) => theatre.city.toLowerCase() === city.toLowerCase(),
  );
}

export function getTheatreBySlug(slug: string): Theatre | null {
  return seedTheatres.find((theatre) => theatre.slug === slug) ?? null;
}

export function getAuditoriums(): Auditorium[] {
  return seedAuditoriums;
}

export function listAuditoriumsByTheatre(theatreId: string): Auditorium[] {
  return seedAuditoriums.filter(
    (auditorium) => auditorium.theatreId === theatreId,
  );
}

export function getTheatreForAuditorium(
  auditoriumId: string,
): Theatre | null {
  const auditorium = seedAuditoriums.find((item) => item.id === auditoriumId);
  if (!auditorium) return null;
  return (
    seedTheatres.find((theatre) => theatre.id === auditorium.theatreId) ?? null
  );
}

export function getAuditoriumBySlugs(
  theatreSlug: string,
  auditoriumSlug: string,
): {
  theatre: Theatre;
  auditorium: Auditorium;
} | null {
  const theatre = getTheatreBySlug(theatreSlug);
  if (!theatre) return null;

  const auditorium =
    seedAuditoriums.find(
      (item) =>
        item.theatreId === theatre.id && item.slug === auditoriumSlug,
    ) ?? null;

  return auditorium ? { theatre, auditorium } : null;
}

export function getAuditoriumForTheatre(
  theatreId: string,
  auditoriumSlug: string,
): Auditorium | null {
  return (
    seedAuditoriums.find(
      (auditorium) =>
        auditorium.theatreId === theatreId &&
        auditorium.slug === auditoriumSlug,
    ) ?? null
  );
}

export function getAuditoriumSeatCount(auditorium: Auditorium) {
  return getAllSeats(auditorium).length;
}

export function getAuditoriumRowCount(auditorium: Auditorium) {
  return auditorium.seatMap.rows.length;
}
