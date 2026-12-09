import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus, ScanLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { geometryStatusMeta } from "@/lib/geometry";
import { GeometryConfidenceBadge } from "@/components/theatre/geometry-confidence-badge";

export const metadata: Metadata = {
  title: "Method & limits",
  description:
    "How Cinema POV derives seat perspective, labels geometry confidence, and what the first version does not model.",
};

export default function AboutPage() {
  return (
    <div className="page-container pb-20 pt-10 sm:pt-14">
      <div className="max-w-3xl">
        <Badge tone="outline" dot>
          Method & limits
        </Badge>
        <h1 className="mt-5 text-4xl font-medium tracking-[-0.055em] sm:text-5xl">
          A model you can inspect.
        </h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-muted sm:text-base sm:leading-8">
          Cinema POV is a viewing tool, not a booking platform. It turns a small
          set of auditorium measurements into a consistent first-person view and
          a set of understandable seat metrics. This page explains exactly how,
          and where the model stops.
        </p>
      </div>

      <section className="mt-12 grid gap-4 md:grid-cols-2" aria-labelledby="scope">
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <p className="eyebrow">What it is</p>
          <h2 id="scope" className="mt-2 text-lg font-medium">
            A sightline decision aid.
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            {[
              "A theatre and auditorium explorer for Hyderabad.",
              "An interactive seat map with sample layouts.",
              "A geometry-derived first-person screen preview.",
              "A way to compare two seats by view, not price.",
            ].map((item) => (
              <li key={item} className="flex gap-2.5">
                <Check className="mt-0.5 size-3.5 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-[#0a0c0b] p-5 sm:p-6">
          <p className="eyebrow">What it is not</p>
          <h2 className="mt-2 text-lg font-medium">
            Not a ticket inventory.
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            {[
              "No bookings, payments, or checkout.",
              "No price comparison.",
              "No live seat availability.",
              "No claim that a layout is real unless marked verified.",
            ].map((item) => (
              <li key={item} className="flex gap-2.5">
                <Minus className="mt-0.5 size-3.5 shrink-0 text-faint" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-14 border-t border-line/80 pt-10" aria-labelledby="geometry">
        <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="eyebrow">The engine</p>
            <h2
              id="geometry"
              className="mt-3 text-2xl font-medium tracking-[-0.04em] sm:text-3xl"
            >
              From seat coordinates to a frame.
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              The 2D map, metrics panel, and 3D camera share one source of
              geometry. There is no separate “cinematic” camera animation that
              fakes the result.
            </p>
          </div>

          <div className="space-y-3">
            <Step
              number="01"
              title="Place the seat"
              body="Each seat has a row index and a horizontal offset in metres from the auditorium centreline. Rows are ordered from the screen outward."
            />
            <Step
              number="02"
              title="Place the eye"
              body="Distance to the screen comes from first-row distance plus row pitch. Eye height comes from the seated eye height plus the row rise."
            />
            <Step
              number="03"
              title="Aim the camera"
              body="The camera looks from that eye point to the centre of the screen. Horizontal offset produces yaw; screen height and row elevation produce pitch."
            />
            <Step
              number="04"
              title="Derive the reading"
              body="The same coordinates produce distance, screen-fill angle, off-centre angle, pitch, and the v1 immersion heuristic."
            />
          </div>
        </div>

        <div className="mt-8 grid gap-3 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 sm:p-6">
          <Formula
            title="Horizontal offset angle"
            formula="θ = atan(|x| / d)"
            note="x = seat offset from centre; d = distance to screen."
          />
          <Formula
            title="Screen fill angle"
            formula="α = 2 · atan((w / 2) / d)"
            note="w = screen width; a wider α means the screen occupies more of your vision."
          />
          <Formula
            title="Sightline pitch"
            formula="φ = atan((yc − ye) / d)"
            note="yc = screen centre height; ye = eye height. Positive means looking up."
          />
          <Formula
            title="V1 score"
            formula="0.36·angle + 0.34·centre + 0.16·pitch + 0.14·depth"
            note="A transparent heuristic out of 100, not a measure of comfort."
          />
        </div>
      </section>

      <section className="mt-14 border-t border-line/80 pt-10" aria-labelledby="confidence">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Confidence</p>
            <h2
              id="confidence"
              className="mt-3 text-2xl font-medium tracking-[-0.04em] sm:text-3xl"
            >
              Never a false certainty.
            </h2>
          </div>
          <p className="max-w-md text-xs leading-5 text-faint">
            Confidence is attached to the auditorium geometry, not to the
            quality of the cinema. A concept layout can still be useful; it is
            simply not evidence.
          </p>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {(["verified", "estimated", "concept"] as const).map((status) => (
            <div
              key={status}
              className="rounded-2xl border border-line bg-surface p-5"
            >
              <GeometryConfidenceBadge status={status} />
              <p className="mt-4 text-sm leading-6 text-muted">
                {geometryStatusMeta[status].description}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl border border-warm/20 bg-warm/[0.04] px-4 py-3 text-[11px] leading-5 text-warm/85">
          Current seed data contains no verified auditoriums. The demo uses
          estimated and concept geometry, clearly labelled throughout the app.
        </p>
      </section>

      <section className="mt-14 border-t border-line/80 pt-10" aria-labelledby="limits">
        <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="eyebrow">V1 limits</p>
            <h2
              id="limits"
              className="mt-3 text-2xl font-medium tracking-[-0.04em] sm:text-3xl"
            >
              What the model leaves out.
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              These omissions are intentional. The first version favours a
              clear, predictable model over decorative complexity.
            </p>
          </div>

          <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {[
              "A single eye point; no stereo or head movement.",
              "A flat screen plane; curvature is stored but not yet rendered.",
              "Uniform rows; no missing seats, columns, or structural obstructions.",
              "No seat recline, occupant height, or aisle sightline variation.",
              "No venue-specific lighting, acoustics, or interior styling.",
              "No live availability, pricing, or ticketing integration.",
            ].map((item) => (
              <li
                key={item}
                className="flex gap-2.5 border-b border-line/70 pb-3 text-xs leading-5 text-muted"
              >
                <ScanLine className="mt-0.5 size-3.5 shrink-0 text-faint" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-14 border-t border-line/80 pt-10" aria-labelledby="roadmap">
        <p className="eyebrow">Next</p>
        <h2
          id="roadmap"
          className="mt-3 text-2xl font-medium tracking-[-0.04em] sm:text-3xl"
        >
          From a demo to a public dataset.
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <RoadmapCard
            phase="01"
            title="Refine the geometry"
            items={[
              "Curved-screen projection",
              "Recline and seat-height variants",
              "Obstruction and aisle awareness",
              "Unit tests against measured rooms",
            ]}
          />
          <RoadmapCard
            phase="02"
            title="Open the dataset"
            items={[
              "Versioned auditorium records",
              "Source links and review dates",
              "Contribution guidelines",
              "Community verification workflow",
            ]}
          />
          <RoadmapCard
            phase="03"
            title="Make it durable"
            items={[
              "Supabase persistence",
              "Moderation and change history",
              "Shareable seat links",
              "Optional external booking links",
            ]}
          />
        </div>
      </section>

      <section className="mt-12 flex flex-col justify-between gap-6 rounded-2xl border border-line bg-surface px-5 py-6 sm:flex-row sm:items-center sm:px-7">
        <div>
          <p className="eyebrow">Built to be forked</p>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Next.js, TypeScript, Tailwind, Zustand, and React Three Fiber. The
            dataset, geometry engine, and renderer are deliberately separate so
            better measurements can replace demo values without rewriting the
            product.
          </p>
        </div>
        <Link
          href="/theatres"
          className={buttonVariants({
            variant: "primary",
            size: "md",
            className: "shrink-0",
          })}
        >
          Explore theatres
          <ArrowRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}

function Step({
  number,
  title,
  body,
}: {
  number: string;
  title: string;
  body: string;
}) {
  return (
    <div className="grid grid-cols-[36px_1fr] gap-3 rounded-xl border border-line/80 bg-surface px-4 py-4">
      <span className="font-mono text-[9px] text-accent/75">{number}</span>
      <div>
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-muted">{body}</p>
      </div>
    </div>
  );
}

function Formula({
  title,
  formula,
  note,
}: {
  title: string;
  formula: string;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-line/80 bg-background/30 p-4">
      <p className="font-mono text-[8px] uppercase tracking-[0.13em] text-faint">
        {title}
      </p>
      <code className="mt-2 block overflow-x-auto whitespace-nowrap font-mono text-sm text-ink">
        {formula}
      </code>
      <p className="mt-2 text-[10px] leading-4 text-faint">{note}</p>
    </div>
  );
}

function RoadmapCard({
  phase,
  title,
  items,
}: {
  phase: string;
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] text-accent/75">{phase}</span>
        <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">
          Planned
        </span>
      </div>
      <h3 className="mt-4 text-base font-medium">{title}</h3>
      <ul className="mt-3 space-y-2 text-[11px] leading-5 text-muted">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-2 size-0.5 shrink-0 rounded-full bg-faint" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
