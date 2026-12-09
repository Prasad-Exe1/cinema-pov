"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
    <section className="relative" aria-label="Seat map">
      <p className="sr-only">Choose an available seat, then view the screen from it.</p>
      <div className="absolute right-1 top-0 z-[2] hidden items-center gap-1 sm:flex">
        <MapControl label="Zoom out" onClick={() => updateZoom(zoom - 0.12)} disabled={zoom <= 0.42}><Minus className="size-3.5" /></MapControl>
        <MapControl label="Zoom in" onClick={() => updateZoom(zoom + 0.12)} disabled={zoom >= 1.65}><Plus className="size-3.5" /></MapControl>
        <MapControl label="Reset zoom" onClick={() => updateZoom(1)} disabled={zoom === 1}><RotateCcw className="size-3.5" /></MapControl>
      </div>

      <div className="px-2">
        {showScreenArc ? <ScreenArc widthM={auditorium.screen.widthM} /> : <div className="h-20" />}
      </div>

      <div
        ref={scrollerRef}
        className="scrollbar-none touch-pan-x overflow-x-auto px-1 pb-2 pt-8"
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
          <div className="flex flex-col gap-[calc(var(--seat-gap)*1.9)]">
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

      <SeatLegend categories={categories} compareMode={compareMode} />

      <p className="px-4 text-center text-[10px] leading-4 text-faint">
        {auditorium.seatMap.note} Excluded positions are sample data, not live availability.
      </p>
    </section>
  );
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
