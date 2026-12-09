"use client";

import { X } from "lucide-react";
import type { PreviewMetrics } from "@/types/cinema";
import type { CompareSlot } from "@/lib/seat-meta";
import {
  formatDegrees,
  formatMetres,
} from "@/lib/geometry";
import { cn } from "@/lib/utils";

export function CompareSeatPanel({
  metricsA,
  metricsB,
  activeSlot,
  onSlotChange,
  onChooseSeat,
  onCancel,
  onClearB,
}: {
  metricsA: PreviewMetrics | null;
  metricsB: PreviewMetrics | null;
  activeSlot: CompareSlot;
  onSlotChange: (slot: CompareSlot) => void;
  onChooseSeat: () => void;
  onCancel: () => void;
  onClearB: () => void;
}) {
  return (
    <section
      className="rounded-t-2xl border-t border-line bg-surface px-4 pb-5 pt-3 sm:px-5 lg:rounded-b-2xl lg:border-x lg:border-b lg:border-t-0"
      aria-label="Seat comparison"
    >
      <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-line-strong lg:hidden" />

      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Sightline comparison</p>
          <h2 className="mt-1.5 text-lg font-medium tracking-[-0.025em]">
            Two seats, one screen
          </h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex size-8 items-center justify-center rounded-full border border-line text-faint hover:border-line-strong hover:text-ink"
          aria-label="Exit compare mode"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <SlotButton
          label="A"
          seatId={metricsA?.seat.id ?? "—"}
          score={metricsA?.immersionScore}
          active={activeSlot === "primary"}
          onClick={() => onSlotChange("primary")}
          disabled={!metricsA}
        />
        <SlotButton
          label="B"
          seatId={metricsB?.seat.id ?? "Choose B"}
          score={metricsB?.immersionScore}
          active={activeSlot === "secondary"}
          onClick={() =>
            metricsB ? onSlotChange("secondary") : onChooseSeat()
          }
        />
      </div>

      {metricsA && metricsB ? (
        <>
          <div className="mt-4 overflow-hidden rounded-xl border border-line/80">
            <ComparisonRow
              label="Distance"
              a={formatMetres(metricsA.distanceToScreenM)}
              b={formatMetres(metricsB.distanceToScreenM)}
            />
            <ComparisonRow
              label="Screen fill"
              a={`${Math.round(metricsA.horizontalScreenAngleDeg)}°`}
              b={`${Math.round(metricsB.horizontalScreenAngleDeg)}°`}
            />
            <ComparisonRow
              label="Off-centre"
              a={formatDegrees(metricsA.horizontalAngleDeg)}
              b={formatDegrees(metricsB.horizontalAngleDeg)}
            />
            <ComparisonRow
              label="Sightline"
              a={`${metricsA.verticalPitchDeg >= 0 ? "+" : ""}${formatDegrees(metricsA.verticalPitchDeg)}`}
              b={`${metricsB.verticalPitchDeg >= 0 ? "+" : ""}${formatDegrees(metricsB.verticalPitchDeg)}`}
            />
            <ComparisonRow
              label="Vertical extent"
              a={formatDegrees(metricsA.verticalScreenAngleDeg)}
              b={formatDegrees(metricsB.verticalScreenAngleDeg)}
            />
            <ComparisonRow
              label="Score"
              a={`${metricsA.immersionScore}/100`}
              b={`${metricsB.immersionScore}/100`}
              last
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[9px] leading-4 text-faint">
              Scores are a v1 heuristic, not a verdict on comfort.
            </p>
            <button
              type="button"
              onClick={onClearB}
              className="shrink-0 text-[10px] text-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
            >
              Replace B
            </button>
          </div>
        </>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-line-strong px-4 py-5">
          <p className="text-sm font-medium text-ink">Choose a second seat</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Tap any available seat in the map. Seat A stays fixed while you
            compare the sightlines.
          </p>
          <button
            type="button"
            onClick={onChooseSeat}
            className="mt-3 text-[11px] text-accent underline decoration-accent/35 underline-offset-4 hover:decoration-accent"
          >
            Go to seat map
          </button>
        </div>
      )}
    </section>
  );
}

function SlotButton({
  label,
  seatId,
  score,
  active,
  onClick,
  disabled,
}: {
  label: "A" | "B";
  seatId: string;
  score?: number;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "rounded-xl border px-3 py-3 text-left transition-colors disabled:cursor-default disabled:opacity-50",
        active
          ? "border-accent/60 bg-accent/[0.07]"
          : "border-line bg-background/30 hover:border-line-strong",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex size-5 items-center justify-center rounded-full font-mono text-[9px]",
            active ? "bg-accent text-on-accent" : "bg-line text-muted",
          )}
        >
          {label}
        </span>
        {typeof score === "number" ? (
          <span className="font-mono text-[9px] text-faint">{score}/100</span>
        ) : null}
      </span>
      <span className="mt-2 block text-sm font-medium text-ink">{seatId}</span>
      <span className="mt-0.5 block text-[9px] text-faint">
        {typeof score === "number" ? "Tap to preview" : "Not selected"}
      </span>
    </button>
  );
}

function ComparisonRow({
  label,
  a,
  b,
  last,
}: {
  label: string;
  a: string;
  b: string;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5",
        !last && "border-b border-line/70",
      )}
    >
      <span className="text-xs text-ink">{a}</span>
      <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">
        {label}
      </span>
      <span className="text-right text-xs text-ink">{b}</span>
    </div>
  );
}
