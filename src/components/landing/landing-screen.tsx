"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Info, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { GeometryPill } from "@/components/theatre/geometry-confidence-badge";
import { cn } from "@/lib/utils";
import type { Auditorium, Theatre } from "@/types/cinema";

export type LandingItem = {
  theatre: Theatre;
  auditorium: Auditorium | null;
};

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Screen 1. One viewport: wordmark, headline, subtitle, search, a list of
 * theatre cards that scrolls under a fade, and a fixed silver CTA. Only the
 * list scrolls. Tapping a card selects it; the CTA opens its auditorium.
 */
export function LandingScreen({ items }: { items: LandingItem[] }) {
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(items[0]?.theatre.id ?? null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter(({ theatre, auditorium }) =>
      [theatre.name, theatre.area, theatre.district, auditorium?.name, auditorium?.formatLabel]
        .some((value) => value?.toLowerCase().includes(normalized)),
    );
  }, [items, query]);

  const selected =
    filtered.find((item) => item.theatre.id === selectedId) ?? filtered[0] ?? null;
  const href = selected?.auditorium
    ? `/theatres/${selected.theatre.slug}/${selected.auditorium.slug}`
    : selected
      ? `/theatres/${selected.theatre.slug}`
      : null;

  const enter = (index: number) =>
    reduceMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay: 0.06 * index, ease },
        };

  return (
    <main className="app-screen flex flex-col px-[21px]">
      <Link
        href="/about"
        aria-label="About Cinema POV and its demo geometry"
        className="absolute right-3 top-[calc(env(safe-area-inset-top)+12px)] z-10 inline-flex size-10 items-center justify-center rounded-full text-faint transition-colors hover:text-muted"
      >
        <Info className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </Link>

      <motion.p
        {...enter(0)}
        className="pt-[clamp(18px,7.6dvh,64px)] text-center text-[28px] font-medium italic leading-9 tracking-[-0.005em]"
        aria-hidden="true"
      >
        Cinema POV
      </motion.p>

      <motion.h1
        {...enter(1)}
        className="mx-auto mt-[clamp(18px,8.4dvh,71px)] max-w-[10.5em] text-center text-[41px] font-bold leading-[48px] tracking-[-0.012em]"
      >
        Know your view before you book.
      </motion.h1>
      <motion.p
        {...enter(2)}
        className="mx-auto mt-[15px] max-w-[22em] text-center text-[18.5px] leading-6 text-soft"
      >
        Explore cinema auditoriums in Hyderabad in 3D and preview your perspective.
      </motion.p>

      <motion.label
        {...enter(3)}
        className="glass glass-light mt-[clamp(16px,4.4dvh,37px)] flex h-[50px] shrink-0 items-center gap-2 rounded-full pl-[16px] pr-[12px] focus-within:border-white/30"
      >
        <Search className="size-[20px] shrink-0 text-ink/85" strokeWidth={1.9} aria-hidden="true" />
        <span className="sr-only">Search Hyderabad theatres</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search Hyderabad theatres… (e.g. Prasads)"
          className="min-w-0 flex-1 bg-transparent text-[14px] tracking-[-0.005em] text-ink outline-none placeholder:text-[#babbbd]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="-mr-2 inline-flex size-9 items-center justify-center rounded-full text-muted hover:text-ink"
            aria-label="Clear search"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </motion.label>

      <div
        className="scrollbar-none fade-under -mx-[21px] mt-[clamp(14px,4.6dvh,39px)] min-h-0 flex-1 overflow-y-auto overscroll-contain px-[21px] pb-40"
        aria-live="polite"
      >
        <ul className="grid gap-[14px]" aria-label="Hyderabad theatres">
          {filtered.map(({ theatre, auditorium }, index) => {
            const isSelected = selected?.theatre.id === theatre.id;
            return (
              <motion.li key={theatre.id} {...enter(4 + index)}>
                <button
                  type="button"
                  onClick={() => setSelectedId(theatre.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "glass flex h-[110px] w-full flex-col items-start rounded-[23px] px-4 pt-5 text-left transition-[transform,border-color,background-color] duration-200 active:scale-[0.97]",
                    isSelected && "border-white/[0.2] bg-white/[0.035]",
                  )}
                >
                  <span className="block max-w-full truncate text-[22.5px] leading-7 tracking-[-0.01em]">
                    {theatre.name}
                  </span>
                  {auditorium ? <GeometryPill status={auditorium.geometryStatus} className="mt-[10px]" /> : null}
                  <span className="sr-only">
                    {theatre.area}
                    {auditorium ? `, ${auditorium.name}` : ""}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>
        {filtered.length === 0 ? (
          <p className="pt-6 text-center text-[15px] text-muted">No theatre matches “{query.trim()}”.</p>
        ) : null}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background via-background/70 to-transparent" />
      <motion.div
        {...enter(3)}
        className="absolute inset-x-[21px] bottom-[calc(max(env(safe-area-inset-bottom),15px)+34px)]"
      >
        {href ? (
          <Link href={href} className="metal-button flex h-[61px] items-center justify-center text-[22px] tracking-[-0.005em]">
            Discover Seat View
          </Link>
        ) : (
          <button type="button" disabled className="metal-button flex h-[61px] w-full items-center justify-center text-[22px]">
            Discover Seat View
          </button>
        )}
      </motion.div>
    </main>
  );
}
