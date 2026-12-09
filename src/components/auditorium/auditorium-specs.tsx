import type { Auditorium } from "@/types/cinema";
import { formatMetres, geometryStatusMeta } from "@/lib/geometry";
import { GeometryConfidenceBadge } from "@/components/theatre/geometry-confidence-badge";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/utils";

export function AuditoriumSpecs({
  auditorium,
}: {
  auditorium: Auditorium;
}) {
  const confidence = geometryStatusMeta[auditorium.geometryStatus];

  return (
    <section className="rounded-2xl border border-line bg-surface">
      <header className="flex items-center justify-between gap-4 border-b border-line/70 px-4 py-4 sm:px-5">
        <div>
          <p className="eyebrow">Geometry & screen</p>
          <h2 className="mt-1.5 text-sm font-medium text-ink">
            What the model assumes
          </h2>
        </div>
        <GeometryConfidenceBadge status={auditorium.geometryStatus} compact />
      </header>

      <dl className="grid grid-cols-2 divide-x divide-y divide-line/70 sm:grid-cols-4">
        <Spec label="Screen" value={formatMetres(auditorium.screen.widthM)} detail={`${formatMetres(auditorium.screen.heightM)} high`} />
        <Spec label="Aspect" value={auditorium.screen.aspectRatio} detail="projected image" />
        <Spec label="First row" value={formatMetres(auditorium.room.firstRowDistanceM)} detail="from screen" />
        <Spec label="Row pitch" value={formatMetres(auditorium.room.rowSpacingM)} detail={`${formatMetres(auditorium.room.rowRiseM, 2)} rise`} />
      </dl>

      <div className="space-y-3 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap gap-2">
          <Badge tone="outline">{auditorium.screen.projectionFormat}</Badge>
          <Badge tone="outline">{auditorium.screen.soundFormat}</Badge>
          <Badge tone="outline">
            {auditorium.screen.curvature.type === "curved"
              ? "Curved screen"
              : "Flat screen"}
          </Badge>
        </div>
        <p className="text-[11px] leading-5 text-faint">
          {confidence.description}
        </p>
        <p className="text-[11px] leading-5 text-faint">
          {auditorium.sourceNotes} Last updated{" "}
          {formatShortDate(auditorium.lastUpdated)}.
        </p>
      </div>
    </section>
  );
}

function Spec({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="px-4 py-4">
      <dt className="font-mono text-[8px] uppercase tracking-[0.13em] text-faint">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm font-medium text-ink">{value}</dd>
      <dd className="mt-0.5 text-[9px] text-faint">{detail}</dd>
    </div>
  );
}
