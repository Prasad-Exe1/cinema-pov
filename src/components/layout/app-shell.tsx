"use client";

import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Routes that are one of the three main screens: no chrome at all. */
function isMainScreen(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  return pathname === "/" || (parts[0] === "theatres" && parts.length === 3);
}

/**
 * Mobile-first frame. Main screens render bare inside the column; secondary
 * routes (/theatres, /compare, /about) get one quiet back bar instead of the
 * old top nav and footer.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (isMainScreen(pathname)) {
    return <div className="app-frame">{children}</div>;
  }

  return (
    <div className="app-frame flex flex-col">
      <a
        href="#main-content"
        className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-full bg-ink px-4 py-2 text-xs font-medium text-background transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 bg-background/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <Link href="/" aria-label="Back to Cinema POV" className="icon-button glass size-11">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Link>
        <span className="text-[19px] font-medium italic tracking-[-0.01em]">Cinema POV</span>
      </header>
      <main id="main-content" className="flex-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  );
}
