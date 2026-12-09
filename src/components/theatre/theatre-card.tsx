import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { ScreenHallDiagram } from "./screen-hall-diagram";
import { pluralize } from "@/lib/utils";
import { GeometryPill } from "./geometry-confidence-badge";
import type { GeometryStatus } from "@/types/cinema";

export function TheatreCard({
  theatre,
  auditoriumCount,
  geometryStatus,
  className,
}: {
  theatre: {
    name: string;
    slug: string;
    area: string;
    district: string;
    description: string;
  };
  auditoriumCount: number;
  geometryStatus?: GeometryStatus;
  className?: string;
}) {
  return (
    <Link
      href={`/theatres/${theatre.slug}`}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors duration-300 hover:border-line-strong ${className ?? ""}`}
    >
      <div className="relative h-37 overflow-hidden border-b border-line/80 bg-[#0b0d0c]">
        <div className="absolute inset-0 bg-grid-faint opacity-50" />
        <ScreenHallDiagram
          rows={6}
          seats={11}
          className="absolute left-1/2 top-3 w-[112%] -translate-x-1/2 opacity-55 transition-opacity duration-500 group-hover:opacity-75"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface to-transparent" />
        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-background/70 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted backdrop-blur-sm">
          <MapPin className="size-2.5" />
          {theatre.area}
        </div>
        <span className="absolute right-4 top-4 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
          {theatre.district}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-medium tracking-[-0.025em] text-ink">
            {theatre.name}
          </h3>
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-faint transition-all duration-300 group-hover:border-line-strong group-hover:text-ink">
            <ArrowUpRight className="size-3.5" />
          </span>
        </div>
        {geometryStatus ? <GeometryPill status={geometryStatus} className="mt-2.5 self-start" /> : null}
        <p className="mt-2.5 line-clamp-2 text-sm leading-6 text-muted">
          {theatre.description}
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-line/70 pt-4 text-[10px] text-faint">
          <span className="font-mono uppercase tracking-[0.12em]">
            {pluralize(auditoriumCount, "auditorium")} mapped
          </span>
          <span className="font-mono uppercase tracking-[0.12em] text-muted/80">
            View screens
          </span>
        </div>
      </div>
    </Link>
  );
}
