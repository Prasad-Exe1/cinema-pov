import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Columns2,
  MoveHorizontal,
  ScanLine,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { GeometryConfidenceBadge } from "@/components/theatre/geometry-confidence-badge";
import { getAuditoriumsWithTheatre, getSeatById } from "@/lib/data";
import { deriveSeatMetrics, formatDegrees, formatMetres } from "@/lib/geometry";
import { getAuditoriumSeatCount } from "@/lib/data";

export const metadata: Metadata = {
  title: "Compare seats",
  description:
    "Compare cinema seats by distance, screen fill, off-centre angle, and sightline before choosing.",
};

export default function ComparePage() {
  const auditoriums = getAuditoriumsWithTheatre();
  const example = auditoriums[0];
  const seatA = example
    ? getSeatById(example.auditorium, "G10")
    : null;
  const seatB = example
    ? getSeatById(example.auditorium, "A4")
    : null;
  const metricsA =
    example && seatA
      ? deriveSeatMetrics(example.auditorium, seatA)
      : null;
  const metricsB =
    example && seatB
      ? deriveSeatMetrics(example.auditorium, seatB)
      : null;

  return (
    <div className="page-container pb-16 pt-10 sm:pt-14">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <Badge tone="accent" dot>
            Compare mode
          </Badge>
          <h1 className="mt-5 text-4xl font-medium tracking-[-0.055em] sm:text-5xl">
            Two seats. One screen.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-muted">
            A seat map can show that one seat is closer to the centre. It
            cannot show how that changes the frame. Compare any two seats in
            the same auditorium from the full preview.
          </p>

          <div className="mt-7 space-y-3">
            {[
              {
                icon: <ScanLine className="size-3.5" />,
                text: "Open an auditorium and select seat A.",
              },
              {
                icon: <Columns2 className="size-3.5" />,
                text: "Start compare mode, then tap a second seat for B.",
              },
              {
                icon: <MoveHorizontal className="size-3.5" />,
                text: "Switch between both views and read the metric table.",
              },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-3 border-b border-line/70 pb-3 text-xs text-muted last:border-0"
              >
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-line text-faint">
                  {item.icon}
                </span>
                {item.text}
              </div>
            ))}
          </div>
        </div>

        {example && metricsA && metricsB ? (
          <ExampleCompare
            theatreName={example.theatre.name}
            auditoriumName={example.auditorium.name}
            href={`/theatres/${example.theatre.slug}/${example.auditorium.slug}`}
            metricsA={metricsA}
            metricsB={metricsB}
          />
        ) : null}
      </div>

      <section className="mt-16 border-t border-line/80 pt-10" aria-labelledby="compare-screens">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Start comparing</p>
            <h2
              id="compare-screens"
              className="mt-3 text-2xl font-medium tracking-[-0.035em] sm:text-3xl"
            >
              Choose an auditorium.
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-5 text-faint">
            Compare mode is available inside every seat map. Your A/B pair
            stays in the session while you explore.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {auditoriums.map(({ theatre, auditorium }) => (
            <Link
              key={auditorium.id}
              href={`/theatres/${theatre.slug}/${auditorium.slug}`}
              className="group flex items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-4 transition-colors hover:border-line-strong"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  {auditorium.name}
                </p>
                <p className="mt-1 truncate text-[10px] text-faint">
                  {theatre.name} · {getAuditoriumSeatCount(auditorium)} seats
                </p>
                <div className="mt-2">
                  <GeometryConfidenceBadge
                    status={auditorium.geometryStatus}
                    compact
                  />
                </div>
              </div>
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-faint transition-colors group-hover:border-line-strong group-hover:text-ink">
                <ArrowUpRight className="size-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12 flex flex-col justify-between gap-5 rounded-2xl border border-line bg-surface px-5 py-6 sm:flex-row sm:items-center sm:px-7">
        <div>
          <p className="text-sm font-medium text-ink">Metrics, not verdicts.</p>
          <p className="mt-1 max-w-lg text-xs leading-5 text-muted">
            Immersion scores are a transparent v1 heuristic. The raw geometry
            — distance, screen fill, offset, and pitch — is what matters most.
          </p>
        </div>
        <Link
          href="/about"
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: "shrink-0",
          })}
        >
          Read the method
          <ArrowRight className="size-3.5" />
        </Link>
      </section>
    </div>
  );
}

function ExampleCompare({
  theatreName,
  auditoriumName,
  href,
  metricsA,
  metricsB,
}: {
  theatreName: string;
  auditoriumName: string;
  href: string;
  metricsA: ReturnType<typeof deriveSeatMetrics>;
  metricsB: ReturnType<typeof deriveSeatMetrics>;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Columns2 className="size-3.5 text-faint" />
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
            Example comparison
          </span>
        </div>
        <Badge tone="outline">Concept geometry</Badge>
      </div>

      <div className="grid grid-cols-2 gap-px bg-line/70">
        <ExampleSeatPanel
          label="A"
          metrics={metricsA}
          frameInset={metricsA.horizontalScreenAngleDeg}
        />
        <ExampleSeatPanel
          label="B"
          metrics={metricsB}
          frameInset={metricsB.horizontalScreenAngleDeg}
        />
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-line/70 px-4 py-2.5 text-[10px]">
        <span className="text-ink">{formatMetres(metricsA.distanceToScreenM)}</span>
        <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">
          Distance
        </span>
        <span className="text-right text-ink">
          {formatMetres(metricsB.distanceToScreenM)}
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-line/70 px-4 py-2.5 text-[10px]">
        <span className="text-ink">
          {formatDegrees(metricsA.horizontalAngleDeg)} off
        </span>
        <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">
          Offset
        </span>
        <span className="text-right text-ink">
          {formatDegrees(metricsB.horizontalAngleDeg)} off
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-line/70 px-4 py-2.5 text-[10px]">
        <span className="text-accent">{metricsA.immersionScore}/100</span>
        <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">
          Score
        </span>
        <span className="text-right text-accent">
          {metricsB.immersionScore}/100
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line/70 px-4 py-3">
        <p className="truncate text-[9px] text-faint">
          {theatreName} · {auditoriumName}
        </p>
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-[10px] text-accent hover:text-accent-strong"
        >
          Open this screen
          <ArrowRight className="size-3" />
        </Link>
      </div>
    </div>
  );
}

function ExampleSeatPanel({
  label,
  metrics,
  frameInset,
}: {
  label: "A" | "B";
  metrics: ReturnType<typeof deriveSeatMetrics>;
  frameInset: number;
}) {
  const scale = Math.min(0.18, Math.max(0.015, 42 / frameInset / 90));

  return (
    <div className="bg-[#090b0a] p-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent font-mono text-[8px] text-on-accent">
          {label}
        </span>
        <span className="font-mono text-[9px] text-muted">{metrics.seat.id}</span>
      </div>
      <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-md border border-line bg-black">
        <div className="absolute inset-0 bg-grid-faint opacity-20" />
        <div
          className="absolute left-1/2 top-[18%] w-[84%] -translate-x-1/2 overflow-hidden rounded-[1px] border border-white/10 bg-[#070908] shadow-[0_0_26px_rgba(226,220,201,0.12)]"
          style={{
            aspectRatio: "2.39 / 1",
            transform: `translateX(-50%) scale(${1 + scale})`,
          }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_64%_40%,rgba(250,246,229,0.9)_0%,rgba(226,221,202,0.4)_11%,rgba(150,149,135,0.14)_34%,rgba(10,12,11,0.94)_72%,#070908_100%)]" />
          <div
            className="absolute inset-x-0 top-[58%] h-[34%] bg-[#101513]"
            style={{
              clipPath:
                "polygon(0 100%, 0 54%, 12% 40%, 26% 64%, 41% 32%, 55% 60%, 69% 44%, 83% 68%, 100% 42%, 100% 100%)",
            }}
          />
          <div
            className="absolute inset-x-0 top-[62%] h-[30%] bg-[#0a0d0c]"
            style={{
              clipPath:
                "polygon(0 100%, 0 62%, 16% 48%, 31% 70%, 47% 44%, 63% 66%, 78% 50%, 100% 64%, 100% 100%)",
            }}
          />
          <div className="absolute inset-x-0 top-[64%] h-px bg-white/20" />
          <div className="absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-black/60 to-transparent" />
        </div>
        <div className="absolute inset-x-3 bottom-2 flex flex-col gap-1">
          {[5, 6, 7].map((count, row) => (
            <div
              key={count}
              className="mx-auto flex justify-between"
              style={{ width: `${55 + row * 16}%` }}
            >
              {Array.from({ length: count }).map((_, index) => (
                <span
                  key={index}
                  className="h-1 w-[12%] rounded-[1px] bg-[#343936]"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-[8px] text-faint">
        <span>{formatMetres(metrics.distanceToScreenM)}</span>
        <span>{Math.round(metrics.horizontalScreenAngleDeg)}° fill</span>
      </div>
    </div>
  );
}
