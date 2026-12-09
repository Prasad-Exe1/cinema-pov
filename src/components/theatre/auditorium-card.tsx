import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GeometryConfidenceBadge } from "./geometry-confidence-badge";
import { getAuditoriumRowCount, getAuditoriumSeatCount } from "@/lib/data";
import { formatMetres } from "@/lib/geometry";
import { pluralize } from "@/lib/utils";
import type { Auditorium } from "@/types/cinema";

export function AuditoriumCard({
  theatreSlug,
  auditorium,
}: {
  theatreSlug: string;
  auditorium: Auditorium;
}) {
  const seats = getAuditoriumSeatCount(auditorium);
  const rows = getAuditoriumRowCount(auditorium);

  return (
    <Link
      href={`/theatres/${theatreSlug}/${auditorium.slug}`}
      className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 transition-colors duration-300 hover:border-line-strong"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">{auditorium.formatLabel}</p>
          <h3 className="mt-2 text-xl font-medium tracking-[-0.03em] text-ink">
            {auditorium.name}
          </h3>
        </div>
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-line text-faint transition-colors group-hover:border-line-strong group-hover:text-ink">
          <ArrowUpRight className="size-4" />
        </span>
      </div>

      <dl className="mt-7 grid grid-cols-3 gap-3 border-y border-line/70 py-4">
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.13em] text-faint">
            Screen
          </dt>
          <dd className="mt-1.5 text-sm text-ink">
            {formatMetres(auditorium.screen.widthM)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.13em] text-faint">
            Layout
          </dt>
          <dd className="mt-1.5 text-sm text-ink">
            {pluralize(rows, "row")}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.13em] text-faint">
            Seats
          </dt>
          <dd className="mt-1.5 text-sm text-ink">{seats}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between gap-3">
        <GeometryConfidenceBadge
          status={auditorium.geometryStatus}
          compact
        />
        <span className="font-mono text-[9px] uppercase tracking-[0.13em] text-muted opacity-0 transition-opacity group-hover:opacity-100">
          Open seat map
        </span>
      </div>
    </Link>
  );
}
