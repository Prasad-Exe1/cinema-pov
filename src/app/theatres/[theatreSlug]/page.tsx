import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  MapPin,
  Ticket,
} from "lucide-react";
import { AuditoriumCard } from "@/components/theatre/auditorium-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  getAuditoriumSeatCount,
  getTheatreBySlug,
  getTheatres,
  listAuditoriumsByTheatre,
} from "@/lib/data";
import { pluralize } from "@/lib/utils";

export function generateStaticParams() {
  return getTheatres().map((theatre) => ({ theatreSlug: theatre.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ theatreSlug: string }>;
}): Promise<Metadata> {
  const { theatreSlug } = await params;
  const theatre = getTheatreBySlug(theatreSlug);
  if (!theatre) return { title: "Theatre not found" };

  return {
    title: theatre.name,
    description: `${theatre.name}, ${theatre.area}. Explore auditoriums, seat maps, and screen views.`,
  };
}

export default async function TheatrePage({
  params,
}: {
  params: Promise<{ theatreSlug: string }>;
}) {
  const { theatreSlug } = await params;
  const theatre = getTheatreBySlug(theatreSlug);
  if (!theatre) notFound();

  const auditoriums = listAuditoriumsByTheatre(theatre.id);
  const seatCount = auditoriums.reduce(
    (total, auditorium) => total + getAuditoriumSeatCount(auditorium),
    0,
  );

  return (
    <div className="page-container pb-16 pt-5 sm:pt-7">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[10px]">
        <Link
          href="/theatres"
          className="inline-flex items-center gap-1.5 text-faint transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3" />
          Theatres
        </Link>
        <ChevronRight className="size-3 text-faint/40" />
        <span className="truncate text-muted">{theatre.name}</span>
      </nav>

      <header className="mt-7 grid gap-8 border-b border-line/80 pb-9 lg:grid-cols-[1fr_290px] lg:items-end">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="accent" dot>
              {theatre.area}
            </Badge>
            <Badge tone="outline">{theatre.district}</Badge>
          </div>
          <h1 className="mt-5 text-4xl font-medium tracking-[-0.055em] sm:text-5xl">
            {theatre.name}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
            {theatre.description}
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[10px] text-faint">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3" />
              {theatre.city}
            </span>
            <span>{pluralize(auditoriums.length, "auditorium")} mapped</span>
            <span>{pluralize(seatCount, "seat")} modelled</span>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="eyebrow">Ready to inspect</p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Open a screen, select a seat, and enter the view.
          </p>
          {auditoriums[0] ? (
            <Link
              href={`/theatres/${theatre.slug}/${auditoriums[0].slug}`}
              className={buttonVariants({
                variant: "primary",
                size: "sm",
                className: "mt-4 w-full",
              })}
            >
              Open first screen
              <ArrowUpRight className="size-3.5" />
            </Link>
          ) : null}
        </div>
      </header>

      <section className="mt-9" aria-labelledby="screens-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Screens</p>
            <h2
              id="screens-heading"
              className="mt-2 text-2xl font-medium tracking-[-0.035em]"
            >
              Pick an auditorium.
            </h2>
          </div>
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-faint sm:block">
            {auditoriums.length} available to explore
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {auditoriums.map((auditorium) => (
            <AuditoriumCard
              key={auditorium.id}
              theatreSlug={theatre.slug}
              auditorium={auditorium}
            />
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-4 lg:grid-cols-[1fr_0.7fr]">
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <p className="eyebrow">About this listing</p>
          <h2 className="mt-2 text-lg font-medium tracking-[-0.025em]">
            The theatre, not a booking page.
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted">
            Cinema POV models the auditorium so you can inspect a seat&apos;s
            sightline. It does not show live shows, prices, or availability.
            Book on your preferred platform once you have chosen.
          </p>
          <p className="mt-4 border-t border-line/70 pt-4 text-[10px] leading-5 text-faint">
            {theatre.sourceNotes}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-[#0a0c0b] p-5 sm:p-6">
          <Ticket className="size-4 text-faint" />
          <h2 className="mt-4 text-base font-medium">A note on trust</h2>
          <p className="mt-2 text-xs leading-6 text-muted">
            This is a demonstration dataset. Auditorium widths, row spacing,
            and seat counts are approximate. Check the geometry badge on each
            screen before relying on a fine-grained comparison.
          </p>
          <Link
            href="/about"
            className="mt-4 inline-flex items-center gap-1.5 text-[10px] text-accent hover:text-accent-strong"
          >
            How confidence is labelled
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </section>
    </div>
  );
}
