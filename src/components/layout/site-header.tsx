"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/theatres", label: "Theatres" },
  { href: "/compare", label: "Compare" },
  { href: "/about", label: "Method" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.055] bg-[#050607]/96">
      <div className="page-container grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex items-center">
          <span className="hidden items-center gap-2 font-mono text-[8px] uppercase tracking-[0.15em] text-faint sm:inline-flex">
            <span className="size-1 rounded-full bg-accent" /> Hyderabad
          </span>
        </div>

        <Link href="/" aria-label="Cinema POV home" className="rounded-md px-2 py-1 text-[15px] font-medium italic tracking-[-0.03em] text-ink focus-visible:outline-offset-4" onClick={() => setOpen(false)}>
          Cinema POV
        </Link>

        <div className="flex justify-end">
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={cn("rounded-full px-3 py-2 text-[10px] transition-colors", isActive(pathname, link.href) ? "bg-white/[0.06] text-ink" : "text-muted hover:bg-white/[0.035] hover:text-ink")}>{link.label}</Link>
            ))}
          </nav>
          <button type="button" className="inline-flex size-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-muted md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen((value) => !value)}>
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div id="mobile-navigation" initial={reduceMotion ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduceMotion ? undefined : { opacity: 0, height: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden border-t border-white/[0.055] bg-[#090b0c] md:hidden">
            <nav aria-label="Mobile navigation" className="page-container flex flex-col py-3">
              {links.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={cn("flex items-center justify-between border-b border-line/60 py-3.5 text-sm last:border-0", isActive(pathname, link.href) ? "text-accent" : "text-ink")}>
                  {link.label}<span className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint">Open</span>
                </Link>
              ))}
              <p className="py-2 font-mono text-[8px] uppercase tracking-[0.14em] text-faint">Hyderabad · Demo geometry · No booking</p>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
