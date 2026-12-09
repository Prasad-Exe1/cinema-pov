import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuditoriumExperience } from "@/components/auditorium/auditorium-experience";
import { getAuditoriumBySlugs, getAuditoriums } from "@/lib/data";
import { getTheatreForAuditorium } from "@/lib/data";
import { getOverlayMedia } from "@/lib/media-manifest";

export function generateStaticParams() {
  return getAuditoriums().flatMap((auditorium) => {
    const theatre = getTheatreForAuditorium(auditorium.id);
    if (!theatre) return [];
    return [
      {
        theatreSlug: theatre.slug,
        auditoriumSlug: auditorium.slug,
      },
    ];
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ theatreSlug: string; auditoriumSlug: string }>;
}): Promise<Metadata> {
  const { theatreSlug, auditoriumSlug } = await params;
  const result = getAuditoriumBySlugs(theatreSlug, auditoriumSlug);
  if (!result) return { title: "Auditorium not found" };

  const { theatre, auditorium } = result;
  return {
    title: `${auditorium.name} · ${theatre.name}`,
    description: `Interactive seat map and first-person screen preview for ${auditorium.name} at ${theatre.name}, ${theatre.area}. ${auditorium.geometryStatus} geometry.`,
    openGraph: {
      title: `${auditorium.name} seat view · ${theatre.name}`,
      description:
        "Explore the auditorium layout and preview the screen from any seat.",
    },
  };
}

export default async function AuditoriumPage({
  params,
}: {
  params: Promise<{ theatreSlug: string; auditoriumSlug: string }>;
}) {
  const { theatreSlug, auditoriumSlug } = await params;
  const result = getAuditoriumBySlugs(theatreSlug, auditoriumSlug);
  if (!result) notFound();

  return (
    <AuditoriumExperience
      theatre={result.theatre}
      auditorium={result.auditorium}
      media={getOverlayMedia()}
    />
  );
}
