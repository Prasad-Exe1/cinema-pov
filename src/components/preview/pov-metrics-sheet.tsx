import { MoveHorizontal, Ruler, Scan, ScanLine, TrendingUp } from "lucide-react";
import type { PreviewMetrics } from "@/types/cinema";
import { GeometryConfidenceBadge } from "@/components/theatre/geometry-confidence-badge";
import { Badge } from "@/components/ui/badge";
import {
  formatDegrees,
  formatMetres,
  PREVIEW_CAMERA_FOV,
} from "@/lib/geometry";
import { seatCategoryMeta } from "@/lib/seat-meta";
import type { GeometryStatus } from "@/types/cinema";
import { cn } from "@/lib/utils";

function scoreColor(score: number) {
  if (score >= 80) return "var(--color-ink)";
  if (score >= 62) return "var(--color-warm)";
  return "var(--color-faint)";
}

export function PovMetricsSheet({
  metrics,
  geometryStatus,
  onClose,
}: {
  metrics: PreviewMetrics;
  geometryStatus: GeometryStatus;
  onClose?: () => void;
}) {
  const { seat, recommendation } = metrics;
  const category = seatCategoryMeta[seat.category];

  return (
    <section
      aria-label={`Viewing metrics for seat ${seat.id}`}
      className="rounded-t-2xl border-t border-line bg-surface px-4 pb-5 pt-3 sm:px-5 lg:rounded-b-2xl lg:border-x lg:border-b lg:border-t-0 lg:pb-5"
    >
      <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-line-strong lg:hidden" />

      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-medium tracking-[-0.03em] text-ink">
              {seat.id}
            </h2>
            <Badge tone="outline">{category.label}</Badge>
          </div>
          <p className="mt-1 text-xs text-faint">
            Row {seat.rowLabel} · seat {seat.number}
          </p>
        </div>
        <div
          className="relative flex size-17 shrink-0 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(${scoreColor(metrics.immersionScore)} ${metrics.immersionScore}%, #252a27 0)`,
          }}
          aria-label={`Estimated immersion score ${metrics.immersionScore} out of 100`}
        >
          <div className="absolute inset-[3px] rounded-full bg-surface" />
          <div className="relative text-center">
            <span className="block text-lg font-medium leading-none text-ink">
              {metrics.immersionScore}
            </span>
            <span className="mt-1 block font-mono text-[7px] uppercase tracking-[0.12em] text-faint">
              score
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-accent" />
          <h3 className="text-sm font-medium text-ink">
            {recommendation.label}
          </h3>
        </div>
        <p className="mt-1.5 text-xs leading-5 text-muted">
          {recommendation.summary}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {metrics.tags.map((tag) => (
          <Badge key={tag} tone="outline" className="normal-case tracking-[0.08em]">
            {tag}
          </Badge>
        ))}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-2">
        <Metric
          icon={<Ruler className="size-3.5" />}
          label="Distance"
          value={formatMetres(metrics.distanceToScreenM)}
          detail="eye to screen"
        />
        <Metric
          icon={<ScanLine className="size-3.5" />}
          label="Vertical extent"
          value={formatDegrees(metrics.verticalScreenAngleDeg)}
          detail="top-to-bottom angle"
        />
        <Metric
          icon={<Scan className="size-3.5" />}
          label="Screen angle"
          value={formatDegrees(metrics.horizontalScreenAngleDeg)}
          detail="horizontal fill"
        />
        <Metric
          icon={<MoveHorizontal className="size-3.5" />}
          label="Off-centre"
          value={formatDegrees(metrics.horizontalAngleDeg)}
          detail={`${formatMetres(Math.abs(metrics.horizontalOffsetM))} from centre`}
        />
        <Metric
          icon={<TrendingUp className="size-3.5" />}
          label="Sightline"
          value={`${metrics.verticalPitchDeg >= 0 ? "+" : ""}${formatDegrees(metrics.verticalPitchDeg)}`}
          detail={metrics.verticalPitchDeg >= 0 ? "upward pitch" : "downward pitch"}
        />
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4">
        <GeometryConfidenceBadge status={geometryStatus} compact />
        <span className="text-[9px] leading-4 text-faint">
          View model v1 · {PREVIEW_CAMERA_FOV}° camera FOV
        </span>
      </div>

      {onClose ? (
        <button
          type="button"
          className="sr-only"
          onClick={onClose}
          tabIndex={-1}
        >
          Close seat details
        </button>
      ) : null}
    </section>
  );
}

function Metric({
  icon,
  label,
  value,
  detail,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-line/80 bg-background/30 px-3 py-3",
        className,
      )}
    >
      <dt className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.13em] text-faint">
        <span className="text-faint/70">{icon}</span>
        {label}
      </dt>
      <dd className="mt-1.5 text-base font-medium tracking-[-0.02em] text-ink">
        {value}
      </dd>
      <dd className="mt-0.5 text-[9px] text-faint">{detail}</dd>
    </div>
  );
}
