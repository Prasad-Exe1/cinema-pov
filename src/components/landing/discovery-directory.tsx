"use client";

import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { GeometryPill } from "@/components/theatre/geometry-confidence-badge";
import type { Auditorium, Theatre } from "@/types/cinema";

type DiscoveryItem = {
  theatre: Theatre;
  auditorium: Auditorium | null;
};

export function DiscoveryDirectory({
  items,
  featuredHref,
}: {
  items: DiscoveryItem[];
  featuredHref: string;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter(({ theatre, auditorium }) =>
      [theatre.name, theatre.area, theatre.district, auditorium?.name, auditorium?.formatLabel]
        .some((value) => value?.toLowerCase().includes(normalized)),
    );
  }, [items, query]);
  const visible = query.trim() ? filtered : filtered.slice(0, 2);

  return (
    <div className="mt-8">
      <label className="metal-surface glass group flex h-[52px] items-center gap-3 rounded-full px-4 transition-colors focus-within:border-white/25">
        <Search className="size-4 shrink-0 text-metal-light" aria-hidden="true" />
        <span className="sr-only">Search Hyderabad theatres</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search Hyderabad theatres… (e.g. Prasads)"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted/80"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")} className="-mr-1 inline-flex size-8 items-center justify-center rounded-full text-faint hover:bg-white/5 hover:text-ink" aria-label="Clear theatre search">
            <X className="size-3.5" />
          </button>
        ) : null}
      </label>

      <div className="mt-4 grid gap-2.5" aria-live="polite">
        {visible.map(({ theatre, auditorium }) => {
          const href = auditorium ? `/theatres/${theatre.slug}/${auditorium.slug}` : `/theatres/${theatre.slug}`;
          return (
            <Link
              key={theatre.id}
              href={href}
              className="metal-surface glass group flex min-h-[96px] flex-col justify-center gap-2.5 rounded-[22px] px-4 py-4 transition-transform hover:-translate-y-px active:translate-y-0"
            >
              <span className="truncate text-[19px] font-normal tracking-[-0.02em] text-ink">{theatre.name}</span>
              {auditorium ? <GeometryPill status={auditorium.geometryStatus} className="self-start" /> : null}
              <span className="sr-only">{theatre.area}{auditorium ? `, ${auditorium.name}` : ""}</span>
            </Link>
          );
        })}
        {filtered.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-line-strong px-4 py-6 text-center">
            <p className="text-sm text-ink">No matching theatre</p>
            <p className="mt-1 text-xs text-faint">Try a venue, area, district, or auditorium format.</p>
          </div>
        ) : null}
      </div>

      {!query.trim() && items.length > visible.length ? (
        <Link href="/theatres" className="mt-3 flex items-center justify-center gap-2 py-1 text-[10px] text-muted hover:text-ink">
          View all {items.length} Hyderabad theatres <ArrowRight className="size-3" />
        </Link>
      ) : null}

      <Link href={featuredHref} className="metal-action mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-full text-[18px] font-normal tracking-[-0.01em]">
        Discover Seat View
      </Link>
      <p className="mt-3 text-center font-mono text-[8px] uppercase tracking-[0.15em] text-faint">Demo geometry · no booking or live availability</p>
    </div>
  );
}
