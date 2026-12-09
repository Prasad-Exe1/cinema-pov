import { Badge } from "@/components/ui/badge";
import { GeometryConfidenceBadge } from "@/components/theatre/geometry-confidence-badge";

const rows = [
  { count: 9, width: 50, opacity: 0.75 },
  { count: 11, width: 60, opacity: 0.8 },
  { count: 13, width: 70, opacity: 0.86 },
  { count: 15, width: 82, opacity: 0.92 },
  { count: 17, width: 94, opacity: 1 },
];

export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[540px]">
      <div
        className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(circle,rgba(167,217,182,0.07),transparent_64%)] blur-2xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-[26px] border border-line bg-[#080a09] shadow-[0_34px_90px_rgba(0,0,0,0.55)]">
        <div className="flex items-center justify-between border-b border-line/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-accent" />
            <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted">
              Sample viewport
            </span>
          </div>
          <GeometryConfidenceBadge status="estimated" compact />
        </div>

        <div className="relative aspect-[4/3] overflow-hidden bg-[#070808]">
          <div className="absolute inset-0 bg-grid-faint opacity-20" />
          <div className="absolute inset-x-[7%] top-[8%]">
            <div className="relative aspect-[2.39/1] overflow-hidden rounded-[2px] border border-white/10 bg-[#0a0c0b] shadow-[0_0_50px_rgba(226,220,201,0.16)]">
              <div className="absolute inset-0 bg-[linear-gradient(180deg,#262b27_0%,#101412_52%,#050606_100%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_64%_37%,rgba(255,252,237,0.98),rgba(218,211,190,0.62)_9%,rgba(104,101,90,0.12)_30%,transparent_54%)]" />
              <div className="absolute inset-x-0 top-[62%] h-px bg-white/20" />
              <svg
                viewBox="0 0 400 60"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-x-0 top-[58%] h-[28%] w-full text-[#070908]"
              >
                <path
                  d="M0 60V36L34 23L72 31L108 14L146 29L188 18L232 34L270 22L310 33L350 17L400 30V60Z"
                  fill="currentColor"
                />
                <path
                  d="M0 60V44L42 34L92 42L130 29L178 42L226 33L262 46L314 34L354 44L400 37V60Z"
                  fill="currentColor"
                  opacity="0.82"
                />
              </svg>
              <div className="absolute inset-x-0 bottom-[16%] h-[24%] bg-[linear-gradient(180deg,rgba(220,214,195,0.05),rgba(0,0,0,0.08))]" />
              <div className="absolute inset-x-0 bottom-[28%] mx-auto h-px w-[26%] bg-white/20" />
              <span className="absolute left-[3%] top-[7%] font-mono text-[6px] uppercase tracking-[0.22em] text-white/35">
                Study 01
              </span>
            </div>
            <div className="mt-2 text-center font-mono text-[7px] uppercase tracking-[0.28em] text-faint/70">
              Screen
            </div>
          </div>

          <div className="absolute inset-x-[10%] bottom-0 flex flex-col items-center gap-[5px]">
            {rows.map((row, rowIndex) => (
              <div
                key={rowIndex}
                className="flex justify-between"
                style={{ width: `${row.width}%`, opacity: row.opacity }}
                aria-hidden="true"
              >
                {Array.from({ length: row.count }).map((_, seatIndex) => {
                  const isSelected = rowIndex === 3 && seatIndex === 7;
                  return (
                    <span
                      key={seatIndex}
                      className={
                        isSelected
                          ? "relative h-3.5 w-[5.5%] rounded-[2px] bg-accent shadow-[0_0_14px_rgba(167,217,182,0.65)]"
                          : "h-2.5 w-[5%] rounded-[2px] border border-white/[0.055] bg-[#262b28]"
                      }
                    >
                      {isSelected ? (
                        <span className="absolute -inset-1 rounded-[3px] border border-accent/40" />
                      ) : null}
                    </span>
                  );
                })}
              </div>
            ))}
            <div className="h-6" />
          </div>

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070808] via-transparent to-transparent" />

          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.12em] text-white/75 backdrop-blur-sm">
            <span className="size-1 rounded-full bg-accent" />
            G12 · centre
          </div>
          <div className="absolute right-3 top-3 rounded-full border border-white/10 bg-black/45 px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.12em] text-white/45 backdrop-blur-sm">
            Seat view
          </div>

          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[7px] uppercase tracking-[0.14em] text-white/35">
                Approx. screen fill
              </p>
              <p className="mt-0.5 text-xl font-medium tracking-[-0.04em] text-white/90">
                41°
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[7px] uppercase tracking-[0.14em] text-white/35">
                Distance
              </p>
              <p className="mt-0.5 text-sm text-white/70">14.8 m</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-line/80">
          {[
            ["Seat", "G12"],
            ["Angle", "18° off"],
            ["Score", "84 / 100"],
          ].map(([label, value], index) => (
            <div
              key={label}
              className={`px-3 py-3 ${index < 2 ? "border-r border-line/70" : ""}`}
            >
              <p className="font-mono text-[7px] uppercase tracking-[0.14em] text-faint">
                {label}
              </p>
              <p className="mt-1 text-xs text-ink">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute -bottom-4 -left-3 hidden rounded-xl border border-line bg-surface/95 px-3 py-2.5 shadow-xl backdrop-blur-sm sm:block">
        <p className="font-mono text-[7px] uppercase tracking-[0.14em] text-faint">
          Selected seat
        </p>
        <p className="mt-1 text-xs text-ink">G12 · Premium</p>
      </div>

      <div className="absolute -right-2 top-16 hidden rounded-full border border-line bg-surface/95 p-1 shadow-xl sm:block">
        <Badge tone="accent" dot>
          Estimate
        </Badge>
      </div>
    </div>
  );
}
