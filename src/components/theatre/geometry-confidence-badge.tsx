import { LayoutGrid } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { geometryStatusMeta } from "@/lib/geometry";
import { geometryStatusTone } from "@/lib/seat-meta";
import type { GeometryStatus } from "@/types/cinema";
import { cn } from "@/lib/utils";

export function GeometryConfidenceBadge({
  status,
  compact = false,
  className,
}: {
  status: GeometryStatus;
  compact?: boolean;
  className?: string;
}) {
  const meta = geometryStatusMeta[status];

  return (
    <Badge
      tone={geometryStatusTone[status]}
      dot={!compact}
      title={meta.description}
      className={cn("normal-case tracking-[0.1em]", className)}
    >
      {compact ? meta.shortLabel : `${meta.label} geometry`}
    </Badge>
  );
}

/**
 * Reference-style geometry pill: amber "Estimated Geometry", neutral
 * "Concept Geometry", bright "Verified Geometry". Used on discovery cards.
 */
export function GeometryPill({
  status,
  className,
}: {
  status: GeometryStatus;
  className?: string;
}) {
  const meta = geometryStatusMeta[status];
  const tone = status === "estimated" ? "amber" : status === "verified" ? "verified" : "neutral";
  return (
    <span className={cn("geometry-pill", className)} data-tone={tone} title={meta.description}>
      <LayoutGrid className="size-3 shrink-0" aria-hidden="true" />
      {meta.label} Geometry
    </span>
  );
}
