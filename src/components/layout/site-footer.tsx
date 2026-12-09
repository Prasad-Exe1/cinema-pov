import Link from "next/link";
import { Wordmark } from "./brand";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line/80">
      <div className="page-container py-10 sm:py-12">
        <div className="grid gap-10 md:grid-cols-[1.25fr_1fr]">
          <div>
            <Wordmark />
            <p className="mt-5 max-w-md text-sm leading-6 text-muted">
              A cinema seat-view study for Hyderabad. Understand the frame
              before you choose the seat.
            </p>
            <p className="mt-4 max-w-md text-xs leading-5 text-faint">
              Independent product prototype. Not affiliated with any cinema
              chain or ticketing platform. Geometry is estimated or conceptual
              unless explicitly marked verified.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm">
            <div>
              <p className="eyebrow">Explore</p>
              <div className="mt-4 flex flex-col gap-3">
                <Link className="text-muted hover:text-ink" href="/theatres">
                  Theatres
                </Link>
                <Link className="text-muted hover:text-ink" href="/compare">
                  Compare seats
                </Link>
                <Link className="text-muted hover:text-ink" href="/about">
                  Method & limits
                </Link>
              </div>
            </div>
            <div>
              <p className="eyebrow">City</p>
              <div className="mt-4 flex flex-col gap-3 text-muted">
                <span>Hyderabad</span>
                <span className="text-faint">More cities later</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line/70 pt-5 text-[10px] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono uppercase tracking-[0.12em]">
            Know your view · {new Date().getFullYear()}
          </p>
          <p>Demo geometry, not live availability.</p>
        </div>
      </div>
    </footer>
  );
}
