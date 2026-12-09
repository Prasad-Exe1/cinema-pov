import {
  getAuditoriumBySlugs,
  getAuditoriumForTheatre,
  getAuditoriumRowCount,
  getAuditoriumSeatCount,
  getAuditoriums,
  getTheatreBySlug,
  getTheatreForAuditorium,
  getTheatres,
  getTheatresByCity,
  listAuditoriumsByTheatre,
} from "@/lib/catalog";
import { getAllSeats, getSeatById } from "@/lib/geometry";
import type { Auditorium, Theatre } from "@/types/cinema";

export {
  getAllSeats,
  getSeatById,
  getAuditoriumBySlugs,
  getAuditoriumForTheatre,
  getAuditoriumRowCount,
  getAuditoriumSeatCount,
  getAuditoriums,
  getTheatreBySlug,
  getTheatreForAuditorium,
  getTheatres,
  getTheatresByCity,
  listAuditoriumsByTheatre,
};

export function getAuditoriumsWithTheatre(): Array<{
  auditorium: Auditorium;
  theatre: Theatre;
}> {
  return getAuditoriums().flatMap((auditorium) => {
    const theatre = getTheatreForAuditorium(auditorium.id);
    return theatre ? [{ auditorium, theatre }] : [];
  });
}
