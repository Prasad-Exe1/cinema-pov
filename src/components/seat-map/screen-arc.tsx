/**
 * Thin glowing white-blue screen arc (nearly full width) with "SCREEN" under
 * it, inside a soft blue-white glow that fades to black.
 */
export function ScreenArc({ widthM }: { widthM: number }) {
  return (
    <div className="relative mx-auto h-[44px] w-full shrink-0" aria-hidden="false">
      <div aria-hidden="true" className="screen-glow pointer-events-none absolute inset-x-[6%] top-[2px] h-[120px]" />
      <svg
        viewBox="0 0 334 26"
        preserveAspectRatio="none"
        aria-hidden="true"
        data-screen-arc=""
        className="absolute left-[28px] right-[28px] top-0 h-[26px] w-[calc(100%-56px)] overflow-visible"
      >
        <defs>
          <linearGradient id="screen-arc-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--color-screen-edge)" stopOpacity="0.85" />
            <stop offset="0.5" stopColor="var(--color-screen)" />
            <stop offset="1" stopColor="var(--color-screen-edge)" stopOpacity="0.85" />
          </linearGradient>
          <filter id="screen-arc-bloom" x="-10%" y="-200%" width="120%" height="500%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        </defs>
        <path d="M1.5 24.5Q167 -13 332.5 24.5" stroke="#bfe0f0" strokeOpacity="0.55" strokeWidth="6" fill="none" filter="url(#screen-arc-bloom)" />
        <path d="M1.5 24.5Q167 -13 332.5 24.5" stroke="url(#screen-arc-stroke)" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      </svg>
      <p className="absolute inset-x-0 top-[19px] flex justify-center">
        <span data-sightline-origin="" className="text-[15px] font-medium leading-5 tracking-[0.02em] text-screen">
          SCREEN
        </span>
        <span className="sr-only">, {widthM.toFixed(1)} metres wide</span>
      </p>
    </div>
  );
}
