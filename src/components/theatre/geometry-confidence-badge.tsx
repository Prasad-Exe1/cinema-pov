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
      className={className}
    >
      {compact ? meta.shortLabel : `${meta.label} geometry`}
    </Badge>
  );
}

/**
 * The one status pill per theatre card: amber "Estimated Geometry", muted
 * amber-grey "Concept Geometry". (No auditorium in the dataset is verified.)
 */
export function GeometryPill({
  status,
  className,
}: {
  status: GeometryStatus;
  className?: string;
}) {
  const meta = geometryStatusMeta[status];
  return (
    <span
      className={cn("geometry-pill", className)}
      data-tone={status === "concept" ? "concept" : "estimated"}
      title={meta.description}
    >
      <LayoutGrid className="size-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
      {meta.label} Geometry
    </span>
  );
}
