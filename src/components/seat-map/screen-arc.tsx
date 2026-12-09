"use client";

export function ScreenArc({ widthM }: { widthM: number }) {
  return (
    <div className="relative mx-auto h-20 w-full max-w-2xl">
      {/* Soft spill of light falling from the screen onto the first rows. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[6%] top-3 h-24 rounded-[50%] bg-[radial-gradient(ellipse_at_top,rgba(229,236,238,0.13),transparent_70%)]"
      />
      <svg
        viewBox="0 0 600 48"
        preserveAspectRatio="none"
        aria-hidden="true"
        data-screen-arc=""
        className="screen-arc-glow absolute inset-x-0 top-1 h-9 w-full overflow-visible"
      >
        <defs>
          <linearGradient id="screen-arc-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#E5ECEE" stopOpacity="0" />
            <stop offset="0.18" stopColor="#F4F7F7" stopOpacity="0.9" />
            <stop offset="0.82" stopColor="#F4F7F7" stopOpacity="0.9" />
            <stop offset="1" stopColor="#E5ECEE" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M2 46C110 8 214 2 300 2C386 2 490 8 598 46"
          stroke="url(#screen-arc-gradient)"
          strokeWidth="2"
          fill="none"
        />
      </svg>
      <div className="absolute inset-x-0 top-12 flex flex-col items-center">
        <span className="text-[9px] font-medium uppercase tracking-[0.42em] text-faint">
          Screen
        </span>
        <span className="sr-only">{widthM.toFixed(1)} metres wide</span>
      </div>
    </div>
  );
}
