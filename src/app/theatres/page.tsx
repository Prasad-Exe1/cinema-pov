import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { TheatreList } from "@/components/theatre/theatre-list";
import { Badge } from "@/components/ui/badge";
import { getAllSeats, getAuditoriums, getTheatres } from "@/lib/data";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Theatres in Hyderabad",
  description:
    "Browse Hyderabad cinemas and auditoriums with interactive seat maps and first-person screen previews.",
};

export default function TheatresPage() {
  const theatres = getTheatres();
  const auditoriums = getAuditoriums();
  const seatCount = auditoriums.reduce(
    (total, auditorium) => total + getAllSeats(auditorium).length,
    0,
  );

  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_50%_-20%,rgba(167,217,182,0.06),transparent_65%)]"
        aria-hidden="true"
      />
      <div className="page-container relative pb-16 pt-10 sm:pt-14">
        <div className="flex flex-col justify-between gap-6 border-b border-line/80 pb-8 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="accent" dot>
                Hyderabad
              </Badge>
              <Badge tone="outline">Demo dataset</Badge>
            </div>
            <h1 className="mt-5 text-4xl font-medium tracking-[-0.055em] sm:text-5xl">
              Choose a theatre.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
              Explore the screens we have modelled, then open an auditorium to
              see the seat layout and the view from any seat.
            </p>
          </div>

          <dl className="flex gap-7 text-left sm:text-right">
            <div>
              <dt className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint">
                Theatres
              </dt>
              <dd className="mt-1 text-xl text-ink">{theatres.length}</dd>
            </div>
            <div>
              <dt className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint">
                Screens
              </dt>
              <dd className="mt-1 text-xl text-ink">{auditoriums.length}</dd>
            </div>
            <div>
              <dt className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint">
                Seats
              </dt>
              <dd className="mt-1 text-xl text-ink">{seatCount}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8">
          <TheatreList />
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 size-4 shrink-0 text-faint" />
            <div>
              <p className="text-sm text-ink">More screens will be added.</p>
              <p className="mt-1 max-w-md text-xs leading-5 text-faint">
                This starter currently uses an illustrative Hyderabad dataset.
                New venues and auditoriums can be added without changing the
                viewing engine.
              </p>
            </div>
          </div>
          <Link
            href="/about"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "shrink-0",
            })}
          >
            Data & method
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
