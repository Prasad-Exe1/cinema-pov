"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { seatCategoryMeta } from "@/lib/seat-meta";
import type { Auditorium, Seat, SeatCategory } from "@/types/cinema";
import { ScreenArc } from "./screen-arc";
import { SeatLegend } from "./seat-legend";

/** Max distance (CSS px) from a tap to a seat centre for the hit test. */
const HIT_RADIUS_PX = 22;
/** Upper bound on row pitch so small rooms don't spread across the screen. */
const MAX_ROW_PITCH_PX = 26;
/** Upper bound on horizontal scale (px per metre) for small rooms. */
const MAX_PX_PER_M = 36;

type SeatState = "available" | "primary" | "secondary" | "unavailable";

function seatState(seat: Seat, primaryId: string | null, secondaryId: string | null): SeatState {
  if (seat.availability === "unavailable") return "unavailable";
  if (seat.id === primaryId) return "primary";
  if (seat.id === secondaryId) return "secondary";
  return "available";
}

/**
 * Screen 2 seat map: glowing screen arc, hairline, then a dot grid that fits
 * every room into the phone width. Positions come from each seat's `xM`, so
 * aisles follow the data. The selected seat is an orange badge with an amber
 * sightline drawn from the screen.
 */
export function SeatMap({
  auditorium,
  primarySeatId,
  compareSeatId,
  compareMode,
  onSelect,
}: {
  auditorium: Auditorium;
  primarySeatId: string | null;
  compareSeatId: string | null;
  compareMode: boolean;
  onSelect: (seat: Seat) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const rows = auditorium.seatMap.rows;
  const secondaryId = compareMode ? compareSeatId : null;

  const layout = useMemo(() => {
    const seats: Seat[] = [];
    const byRow = rows.map((row) => {
      const rowSeats = row.cells
        .flatMap((cell) => (cell.type === "seat" ? [cell.seat] : []))
        .sort((a, b) => a.xM - b.xM);
      seats.push(...rowSeats);
      return rowSeats;
    });
    const maxAbsX = Math.max(0.5, ...seats.map((seat) => Math.abs(seat.xM)));
    const spanM = 2 * maxAbsX + auditorium.room.seatSpacingM;
    const categories = Array.from(new Set(seats.map((seat) => seat.category))) as SeatCategory[];
    return { seats, byRow, spanM, categories, byId: new Map(seats.map((seat) => [seat.id, seat])) };
  }, [auditorium.room.seatSpacingM, rows]);

  const firstAvailable = layout.seats.find((seat) => seat.availability === "available") ?? null;
  const [focusId, setFocusId] = useState<string | null>(null);
  const rovingId =
    (focusId && layout.byId.has(focusId) ? focusId : null) ?? primarySeatId ?? firstAvailable?.id ?? null;

  const choose = useCallback(
    (seat: Seat, button?: HTMLButtonElement | null) => {
      setFocusId(seat.id);
      button?.focus({ preventScroll: true });
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(8);
      onSelect(seat);
    },
    [onSelect],
  );

  // Dots stay small; every pointer tap on the grid resolves to the nearest
  // available seat centre within HIT_RADIUS_PX. Keyboard activation
  // (detail === 0) is handled by the button itself.
  const onGridClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (event.detail === 0) return;
      let nearest: HTMLButtonElement | null = null;
      let best = HIT_RADIUS_PX;
      for (const button of event.currentTarget.querySelectorAll<HTMLButtonElement>(
        'button.seat-dot:not([data-state="unavailable"])',
      )) {
        const rect = button.getBoundingClientRect();
        const distance = Math.hypot(
          event.clientX - (rect.left + rect.width / 2),
          event.clientY - (rect.top + rect.height / 2),
        );
        if (distance <= best) {
          best = distance;
          nearest = button;
        }
      }
      const seat = nearest ? layout.byId.get(nearest.dataset.seatId ?? "") : null;
      if (seat) choose(seat, nearest);
    },
    [choose, layout.byId],
  );

  const onGridKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const current = rovingId ? layout.byId.get(rovingId) : null;
      if (!current) return;
      const rowIndex = layout.byRow.findIndex((rowSeats) => rowSeats.some((seat) => seat.id === current.id));
      const usable = (list: Seat[]) => list.filter((seat) => seat.availability === "available");
      let next: Seat | undefined;
      const inRow = usable(layout.byRow[rowIndex] ?? []);
      const position = inRow.findIndex((seat) => seat.id === current.id);
      if (event.key === "ArrowLeft") next = inRow[position - 1];
      else if (event.key === "ArrowRight") next = inRow[position + 1];
      else if (event.key === "Home") next = inRow[0];
      else if (event.key === "End") next = inRow[inRow.length - 1];
      else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        const step = event.key === "ArrowUp" ? -1 : 1;
        for (let index = rowIndex + step; index >= 0 && index < layout.byRow.length; index += step) {
          const candidates = usable(layout.byRow[index]);
          if (candidates.length) {
            next = candidates.reduce((best, seat) =>
              Math.abs(seat.xM - current.xM) < Math.abs(best.xM - current.xM) ? seat : best,
            );
            break;
          }
        }
      } else return;
      event.preventDefault();
      if (!next) return;
      setFocusId(next.id);
      gridRef.current
        ?.querySelector<HTMLButtonElement>(`[data-seat-id="${CSS.escape(next.id)}"]`)
        ?.focus({ preventScroll: true });
    },
    [layout.byId, layout.byRow, rovingId],
  );

  const sightline = useSightline(sectionRef, primarySeatId);
  const gradientId = `sightline-${useId().replace(/:/g, "")}`;
  const rowCount = Math.max(1, rows.length);

  return (
    <section ref={sectionRef} aria-label="Seat map" className="relative flex min-h-0 flex-1 flex-col">
      {sightline ? (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible">
          <defs>
            <linearGradient
              id={gradientId}
              gradientUnits="userSpaceOnUse"
              x1={sightline.x2}
              y1={sightline.y2}
              x2={sightline.x1}
              y2={sightline.y1}
            >
              <stop offset="0" stopColor="var(--color-sightline)" stopOpacity="1" />
              <stop offset="0.6" stopColor="var(--color-sightline)" stopOpacity="0.55" />
              <stop offset="1" stopColor="var(--color-sightline)" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <line
            key={primarySeatId}
            className="sightline-draw"
            x1={sightline.x1}
            y1={sightline.y1}
            x2={sightline.x2}
            y2={sightline.y2}
            pathLength={1}
            stroke={`url(#${gradientId})`}
            strokeWidth={1.25}
            strokeLinecap="round"
          />
        </svg>
      ) : null}

      <ScreenArc widthM={auditorium.screen.widthM} />
      <div aria-hidden="true" className="mx-[18px] mt-[46px] h-px shrink-0 bg-hairline/80" />

      <p className="sr-only">
        Choose a seat. Arrow keys move between seats, Enter selects. Excluded positions are sample data, not live availability.
      </p>

      {/* Rows compress to fit; below a 16 px pitch (short phones) the grid
          scrolls vertically instead of letting rows overlap. Never sideways. */}
      <div className="relative mt-[18px] min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-[18px] pb-1">
        <div
          ref={gridRef}
          role="group"
          aria-label={`${auditorium.name} seats, ${rowCount} rows`}
          onClick={onGridClick}
          onKeyDown={onGridKeyDown}
          className="relative h-[max(calc(var(--rows)*16px),min(100%,calc(var(--rows)*26px)))] touch-manipulation"
          style={{ "--rows": rowCount } as CSSProperties}
        >
          {rows.map((row, index) => (
            <div
              key={row.label}
              role="group"
              aria-label={`Row ${row.label}`}
              className="absolute inset-x-0"
              style={{
                top: `calc(${rowCount > 1 ? index / (rowCount - 1) : 0} * (100% - 12px) + 6px)`,
                maxHeight: MAX_ROW_PITCH_PX,
              }}
            >
              <span
                aria-hidden="true"
                className="absolute left-0 w-[16px] -translate-y-1/2 text-center text-[14.5px] leading-none text-muted"
              >
                {row.label}
              </span>
              <div className="absolute left-[30px] right-0 top-0">
                <div
                  className="relative mx-auto [container-type:inline-size]"
                  style={
                    {
                      width: `min(100%, ${(layout.spanM * MAX_PX_PER_M).toFixed(1)}px)`,
                      "--dot-size": `clamp(8px, calc(100cqw / ${layout.spanM.toFixed(3)} * ${auditorium.room.seatSpacingM} * 0.74), 12.5px)`,
                    } as CSSProperties
                  }
                >
                  {layout.byRow[index].map((seat) => {
                    const state = seatState(seat, primarySeatId, secondaryId);
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        className="seat-dot"
                        data-seat-id={seat.id}
                        data-category={seat.category}
                        data-state={state}
                        style={{ left: `${(50 + (seat.xM / layout.spanM) * 100).toFixed(3)}%`, top: 0 }}
                        tabIndex={seat.id === rovingId ? 0 : -1}
                        disabled={state === "unavailable"}
                        aria-pressed={state === "primary" || state === "secondary"}
                        aria-label={`Row ${seat.rowLabel}, seat ${seat.number}, ${seatCategoryMeta[seat.category].label.toLowerCase()}${
                          state === "primary"
                            ? ", selected"
                            : state === "secondary"
                              ? ", selected as seat B"
                              : state === "unavailable"
                                ? ", excluded sample position"
                                : ""
                        }`}
                        onFocus={() => setFocusId(seat.id)}
                        onClick={(event) => {
                          if (event.detail === 0) choose(seat, event.currentTarget);
                        }}
                      >
                        {state === "primary" ? seat.id : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <SeatLegend categories={layout.categories} />
    </section>
  );
}

type SightlineCoords = { x1: number; y1: number; x2: number; y2: number };

/**
 * Sightline endpoints measured from DOM rects (screen label to the badge),
 * recomputed on selection and resize.
 */
function useSightline(sectionRef: React.RefObject<HTMLElement | null>, seatId: string | null) {
  const [coords, setCoords] = useState<SightlineCoords | null>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || !seatId) return;
    let frame = 0;
    const measure = () => {
      const origin = section.querySelector<HTMLElement>("[data-sightline-origin]");
      const seat = section.querySelector<HTMLElement>(`[data-seat-id="${CSS.escape(seatId)}"]`);
      if (!origin || !seat) return;
      const base = section.getBoundingClientRect();
      const from = origin.getBoundingClientRect();
      const to = seat.getBoundingClientRect();
      const next = {
        x1: from.left + from.width / 2 - base.left,
        y1: from.bottom - base.top,
        x2: to.left + to.width / 2 - base.left,
        y2: to.top + to.height / 2 - base.top,
      };
      setCoords((previous) =>
        previous &&
        Math.abs(previous.x1 - next.x1) < 0.25 &&
        Math.abs(previous.y1 - next.y1) < 0.25 &&
        Math.abs(previous.x2 - next.x2) < 0.25 &&
        Math.abs(previous.y2 - next.y2) < 0.25
          ? previous
          : next,
      );
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("resize", schedule);
    // Short phones scroll the grid vertically; keep the line on the seat.
    section.addEventListener("scroll", schedule, { capture: true, passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      section.removeEventListener("scroll", schedule, { capture: true });
      observer.disconnect();
    };
  }, [sectionRef, seatId]);

  return seatId ? coords : null;
}
