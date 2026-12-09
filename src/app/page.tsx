import Link from "next/link";
import { ArrowRight, Columns2, Eye, ScanLine } from "lucide-react";
import { DiscoveryDirectory } from "@/components/landing/discovery-directory";
import { TheatreList } from "@/components/theatre/theatre-list";
import { getAllSeats, getAuditoriums, getAuditoriumsWithTheatre, getTheatres } from "@/lib/data";

export default function HomePage() {
  const theatres = getTheatres();
  const auditoriums = getAuditoriums();
  const linked = getAuditoriumsWithTheatre();
  const spotlight = linked[0];
  const totalSeats = auditoriums.reduce((total, auditorium) => total + getAllSeats(auditorium).length, 0);
  const items = theatres.map((theatre) => ({
    theatre,
    auditorium: linked.find((item) => item.theatre.id === theatre.id)?.auditorium ?? null,
  }));
  const featuredHref = spotlight ? `/theatres/${spotlight.theatre.slug}/${spotlight.auditorium.slug}` : "/theatres";

  return (
    <>
      <section className="relative min-h-[calc(100dvh-3.5rem)] overflow-hidden border-b border-line/70 bg-[#050607]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_50%_0%,rgba(199,217,224,0.055),transparent_68%)]" />
        <div className="mx-auto flex w-full max-w-[560px] flex-col px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-16">
          <div className="mt-5 sm:mt-8">
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">Discover · Hyderabad</p>
            <h1 className="mt-4 max-w-[10ch] text-[clamp(2rem,9vw,2.7rem)] font-semibold leading-[1.01] tracking-[-0.055em] text-ink">
              Know your view before you book.
            </h1>
            <p className="mt-4 max-w-[35rem] text-[13px] leading-[1.65] text-muted">
              Explore cinema auditoriums in Hyderabad in 3D and preview your perspective.
            </p>
          </div>

          <DiscoveryDirectory items={items} featuredHref={featuredHref} />

          <dl className="mt-8 grid grid-cols-3 border-t border-white/[0.07] pt-4">
            <Stat label="Theatres" value={theatres.length} />
            <Stat label="Auditoriums" value={auditoriums.length} />
            <Stat label="Seats" value={totalSeats} />
          </dl>
        </div>
      </section>

      <section className="page-container py-14 sm:py-18">
        <div className="grid gap-9 lg:grid-cols-[0.72fr_1.28fr] lg:items-end">
          <div>
            <p className="eyebrow">Discover → Select → Experience</p>
            <h2 className="mt-3 max-w-sm text-[28px] font-medium leading-[1.08] tracking-[-0.045em] text-ink sm:text-4xl">The seat changes the frame.</h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-muted">A seat map explains where you are. Cinema POV shows what that position does to screen scale, distance and angle.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Journey icon={<ScanLine className="size-4" />} index="01" title="Discover" body="Choose a mapped Hyderabad auditorium." />
            <Journey icon={<Columns2 className="size-4" />} index="02" title="Select" body="Navigate its real demo seat layout." />
            <Journey icon={<Eye className="size-4" />} index="03" title="Experience" body="Enter the geometry-led seated view." />
          </div>
        </div>
      </section>

      <section className="border-y border-line/70 bg-[#07090a]">
        <div className="page-container py-14 sm:py-18">
          <div className="flex items-end justify-between gap-4">
            <div><p className="eyebrow">All mapped venues</p><h2 className="mt-3 text-2xl font-medium tracking-[-0.04em] text-ink sm:text-3xl">Hyderabad screens</h2></div>
            <Link href="/theatres" className="inline-flex items-center gap-2 text-xs text-muted hover:text-ink">Directory <ArrowRight className="size-3.5" /></Link>
          </div>
          <div className="mt-7"><TheatreList /></div>
        </div>
      </section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <div className="text-center first:text-left last:text-right"><dt className="font-mono text-[7px] uppercase tracking-[0.16em] text-faint">{label}</dt><dd className="mt-1 text-sm text-ink">{value}</dd></div>;
}

function Journey({ icon, index, title, body }: { icon: React.ReactNode; index: string; title: string; body: string }) {
  return <article className="metal-surface rounded-[18px] p-4"><div className="flex items-center justify-between text-metal-light"><span>{icon}</span><span className="font-mono text-[8px] text-faint">{index}</span></div><h3 className="mt-6 text-sm font-medium text-ink">{title}</h3><p className="mt-1.5 text-[11px] leading-5 text-muted">{body}</p></article>;
}
