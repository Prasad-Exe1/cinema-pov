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
