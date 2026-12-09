export function readSeatIdFromLocation(
  location: Pick<Location, "search">,
): string | null {
  const value = new URLSearchParams(location.search).get("seat")?.trim();
  return value ? value.toUpperCase() : null;
}

export function buildSeatViewUrl(
  location: Pick<Location, "pathname" | "search" | "hash">,
  seatId: string | null,
) {
  const parameters = new URLSearchParams(location.search);
  if (seatId) parameters.set("seat", seatId);
  else parameters.delete("seat");
  const search = parameters.toString();
  return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}
