"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { Auditorium, Seat, SeatCategory } from "@/types/cinema";
import { ScreenArc } from "./screen-arc";
import { SeatRowView } from "./seat-row";
import { SeatLegend } from "./seat-legend";

export function SeatMap({
  auditorium,
  primarySeatId,
  compareSeatId,
  compareMode,
  showScreenArc = true,
  onSelect,
}: {
  auditorium: Auditorium;
  primarySeatId: string | null;
  compareSeatId: string | null;
  compareMode: boolean;
  showScreenArc?: boolean;
  onSelect: (seat: Seat) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null);
  const zoomRef = useRef(1);
  const [zoom, setZoom] = useState(1);

  const categories = useMemo(() => {
    const present = new Set<SeatCategory>();
    for (const row of auditorium.seatMap.rows) {
      for (const cell of row.cells) {
        if (cell.type === "seat") present.add(cell.seat.category);
      }
    }
    return Array.from(present);
  }, [auditorium]);

  const seatsById = useMemo(() => {
    const index = new Map<string, Seat>();
    for (const row of auditorium.seatMap.rows) {
      for (const cell of row.cells) {
        if (cell.type === "seat") index.set(cell.seat.id, cell.seat);
      }
    }
    return index;
  }, [auditorium]);

  // Seat dots stay small, but every enabled seat has a >=44px invisible hit
  // box. Where neighbouring boxes overlap, the browser hands the click to
  // whichever box paints last, which is not always the seat the finger was
  // closest to. Re-target pointer clicks to the nearest enabled seat centre.
  // Keyboard activation (detail === 0) is left untouched.
  const resolveNearestSeat = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (event.detail === 0) return;
      const target = (event.target as HTMLElement).closest<HTMLButtonElement>("button.seat");
      if (!target) return;
      let nearest: HTMLButtonElement | null = null;
      let nearestDistance = Number.POSITIVE_INFINITY;
      const candidates = event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button.seat:not(:disabled)",
      );
      for (const candidate of candidates) {
        const rect = candidate.getBoundingClientRect();
        const distance = Math.hypot(
          event.clientX - (rect.left + rect.width / 2),
          event.clientY - (rect.top + rect.height / 2),
        );
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = candidate;
        }
      }
      if (!nearest || nearest === target) return;
      const seat = seatsById.get(nearest.dataset.seatId ?? "");
      if (!seat) return;
      event.preventDefault();
      event.stopPropagation();
      nearest.focus({ preventScroll: true });
      onSelect(seat);
    },
    [onSelect, seatsById],
  );

  useEffect(() => {
    const node = scrollerRef.current;
    const map = mapRef.current;
    if (!node || !map) return;
    const fitMap = () => {
      const unscaledWidth = map.scrollWidth / zoomRef.current;
      const availableWidth = node.clientWidth - 24;
      const fittedZoom = Math.min(1, Math.max(0.42, availableWidth / unscaledWidth));
      zoomRef.current = fittedZoom;
      setZoom(Number(fittedZoom.toFixed(2)));
      requestAnimationFrame(() => {
        node.scrollLeft = Math.max(0, (node.scrollWidth - node.clientWidth) / 2);
      });
    };
    const frame = requestAnimationFrame(fitMap);
    const observer = new ResizeObserver(fitMap);
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [auditorium.id]);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      node.scrollLeft = Math.max(0, (node.scrollWidth - node.clientWidth) / 2);
    });
    return () => cancelAnimationFrame(frame);
  }, [zoom]);

  const sightline = useSightline(sectionRef, scrollerRef, primarySeatId, zoom);
  const sightlineGradientId = `sightline-${useId().replace(/:/g, "")}`;

  function updateZoom(next: number) {
    const value = Math.min(1.65, Math.max(0.42, Number(next.toFixed(2))));
    zoomRef.current = value;
    setZoom(value);
  }

  function touchDistance(touches: React.TouchList) {
    if (touches.length < 2) return 0;
    return Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY,
    );
  }

  return (
    <section ref={sectionRef} className="relative" aria-label="Seat map">
      {sightline && showScreenArc ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden"
        >
          <defs>
            <linearGradient
              id={sightlineGradientId}
              gradientUnits="userSpaceOnUse"
              x1={sightline.x2}
              y1={sightline.y2}
              x2={sightline.x1}
              y2={sightline.y1}
            >
              <stop offset="0" stopColor="var(--color-sightline)" stopOpacity="0.95" />
              <stop offset="0.55" stopColor="var(--color-sightline)" stopOpacity="0.5" />
              <stop offset="1" stopColor="var(--color-sightline)" stopOpacity="0.04" />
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
            stroke={`url(#${sightlineGradientId})`}
            strokeWidth={1}
            strokeLinecap="round"
          />
        </svg>
      ) : null}
      <p className="sr-only">Choose an available seat, then view the screen from it.</p>
      <div className="absolute right-1 top-0 z-[2] hidden items-center gap-1 sm:flex">
        <MapControl label="Zoom out" onClick={() => updateZoom(zoom - 0.12)} disabled={zoom <= 0.42}><Minus className="size-3.5" /></MapControl>
        <MapControl label="Zoom in" onClick={() => updateZoom(zoom + 0.12)} disabled={zoom >= 1.65}><Plus className="size-3.5" /></MapControl>
        <MapControl label="Reset zoom" onClick={() => updateZoom(1)} disabled={zoom === 1}><RotateCcw className="size-3.5" /></MapControl>
      </div>

      <div className="relative z-[1] px-2">
        {showScreenArc ? <ScreenArc widthM={auditorium.screen.widthM} /> : <div className="h-20" />}
      </div>

      <div
        ref={scrollerRef}
        className="scrollbar-none relative z-[1] touch-pan-x overflow-x-auto px-1 pb-4 pt-8"
        tabIndex={0}
        aria-label="Seat map. Swipe to pan, pinch to zoom."
        onWheel={(event) => {
          if (!event.ctrlKey && !event.metaKey) return;
          event.preventDefault();
          updateZoom(zoom + (event.deltaY < 0 ? 0.1 : -0.1));
        }}
        onTouchStart={(event) => {
          const distance = touchDistance(event.touches);
          if (distance) pinchRef.current = { distance, zoom };
        }}
        onTouchMove={(event) => {
          const pinch = pinchRef.current;
          const distance = touchDistance(event.touches);
          if (!pinch || !distance) return;
          updateZoom(pinch.zoom * (distance / pinch.distance));
        }}
        onTouchEnd={() => {
          pinchRef.current = null;
        }}
      >
        <div
          ref={mapRef}
          className="seat-map mx-auto w-max"
          style={{ "--seat-zoom": zoom } as CSSProperties}
        >
          <div
            className="flex flex-col gap-[calc(var(--seat-gap)*1.15)]"
            onClickCapture={resolveNearestSeat}
          >
            {auditorium.seatMap.rows.map((row) => (
              <SeatRowView
                key={row.label}
                row={row}
                seatSpacingM={auditorium.room.seatSpacingM}
                primarySeatId={primarySeatId}
                compareSeatId={compareMode ? compareSeatId : null}
                onSelect={onSelect}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="relative z-[1]">
      <SeatLegend categories={categories} compareMode={compareMode} />

      <p className="px-4 text-center text-[10px] leading-4 text-faint">
        {auditorium.seatMap.note} Excluded positions are sample data, not live availability.
      </p>
      </div>
    </section>
  );
}

type SightlineCoords = { x1: number; y1: number; x2: number; y2: number };

/**
 * Endpoints for the amber map sightline, measured from rendered DOM rects so
 * the line follows fitting, zoom, horizontal pan and viewport resizes.
 */
function useSightline(
  sectionRef: React.RefObject<HTMLElement | null>,
  scrollerRef: React.RefObject<HTMLDivElement | null>,
  seatId: string | null,
  zoom: number,
) {
  const [coords, setCoords] = useState<SightlineCoords | null>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const scroller = scrollerRef.current;
    if (!section || !scroller || !seatId) {
      setCoords(null);
      return;
    }

    let frame = 0;
    const measure = () => {
      const arc = section.querySelector<SVGElement>("[data-screen-arc]");
      const seat = section.querySelector<HTMLElement>(
        `[data-seat-id="${CSS.escape(seatId)}"]`,
      );
      if (!arc || !seat) {
        setCoords(null);
        return;
      }
      const base = section.getBoundingClientRect();
      const arcRect = arc.getBoundingClientRect();
      const seatRect = seat.getBoundingClientRect();
      const next = {
        x1: arcRect.left + arcRect.width / 2 - base.left,
        // The arc peaks at the top of its viewBox; start just under the stroke.
        y1: arcRect.top + arcRect.height * 0.12 - base.top,
        x2: seatRect.left + seatRect.width / 2 - base.left,
        y2: seatRect.top + seatRect.height / 2 - base.top,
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
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
    };
  }, [sectionRef, scrollerRef, seatId, zoom]);

  return seatId ? coords : null;
}

function MapControl({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex size-8 items-center justify-center rounded-full border border-white/10 bg-black/40 text-muted transition-colors hover:border-line-strong hover:text-ink disabled:opacity-25"
    >
      {children}
    </button>
  );
}
