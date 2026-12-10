import type { GeometryStatus, PreviewMetrics } from "@/types/cinema";
import { formatDegrees, formatMetres, geometryStatusMeta, PREVIEW_CAMERA_FOV } from "@/lib/geometry";
import { seatCategoryMeta } from "@/lib/seat-meta";

/**
 * Full metrics for one seat as a quiet list (no stat tiles): score,
 * recommendation, field of view and the geometry it is based on.
 */
export function PovMetricsSheet({
  metrics,
  geometryStatus,
}: {
  metrics: PreviewMetrics;
  geometryStatus: GeometryStatus;
}) {
  const { seat, recommendation } = metrics;
  const rows: Array<[string, string]> = [
    ["Distance to screen", formatMetres(metrics.distanceToScreenM)],
    ["Screen width in view", formatDegrees(metrics.horizontalScreenAngleDeg)],
    ["Screen height in view", formatDegrees(metrics.verticalScreenAngleDeg)],
    ["Sightline pitch", `${metrics.verticalPitchDeg >= 0 ? "+" : "−"}${formatDegrees(Math.abs(metrics.verticalPitchDeg))}`],
    ["Off-centre", `${formatDegrees(metrics.horizontalAngleDeg)} · ${formatMetres(Math.abs(metrics.horizontalOffsetM))}`],
    ["Camera lens", `${PREVIEW_CAMERA_FOV}° field of view`],
  ];

  return (
    <section aria-label={`Viewing metrics for seat ${seat.id}`} className="px-1">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[17px] font-medium">{recommendation.label}</p>
        <p className="text-[15px] text-muted">
          Score <span className="text-[20px] font-semibold text-ink">{metrics.immersionScore}</span>
          <span className="text-faint">/100</span>
        </p>
      </div>
      <p className="mt-1 text-[14px] leading-5 text-muted">{recommendation.summary}</p>

      <dl className="mt-4 divide-y divide-white/[0.07] border-y border-white/[0.07]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
            <dt className="text-muted">{label}</dt>
            <dd className="text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-[12.5px] leading-5 text-faint">
        {seatCategoryMeta[seat.category].label} seat · {geometryStatusMeta[geometryStatus].label} geometry. Demo data,
        not venue-verified.
      </p>
    </section>
  );
}
