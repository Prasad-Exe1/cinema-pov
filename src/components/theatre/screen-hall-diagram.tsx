import { cn } from "@/lib/utils";

/**
 * A small, non-interactive auditorium diagram used in cards and empty states.
 * It is intentionally schematic — it is not the auditorium's real seat map.
 */
export function ScreenHallDiagram({
  className,
  rows = 8,
  seats = 12,
}: {
  className?: string;
  rows?: number;
  seats?: number;
}) {
  const rowItems = Array.from({ length: rows });
  const seatItems = Array.from({ length: seats });

  return (
    <svg
      viewBox="0 0 360 200"
      fill="none"
      aria-hidden="true"
      className={cn("h-auto w-full", className)}
    >
      <defs>
        <linearGradient id="screen-line" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#F2F1EC" stopOpacity="0" />
          <stop offset="0.2" stopColor="#F2F1EC" stopOpacity="0.7" />
          <stop offset="0.8" stopColor="#F2F1EC" stopOpacity="0.7" />
          <stop offset="1" stopColor="#F2F1EC" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="screen-wash" cx="50%" cy="20%" r="65%">
          <stop stopColor="#F2F1EC" stopOpacity="0.08" />
          <stop offset="1" stopColor="#F2F1EC" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="360" height="200" fill="url(#screen-wash)" />
      <path
        d="M56 43C88 20 128 10 180 10C232 10 272 20 304 43"
        stroke="url(#screen-line)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <text
        x="180"
        y="31"
        fill="#6E746F"
        fontFamily="monospace"
        fontSize="7"
        letterSpacing="2.4"
        textAnchor="middle"
      >
        SCREEN
      </text>

      {rowItems.map((_, rowIndex) => {
        const rowSeatCount = Math.max(4, seats - Math.floor((rows - rowIndex) / 2));
        const width = 70 + rowIndex * 20;
        const startX = 180 - width / 2;
        const step = width / Math.max(1, rowSeatCount - 1);
        const y = 62 + rowIndex * 16.4;
        const opacity = 0.24 + rowIndex * 0.025;

        return (
          <g key={rowIndex}>
            {seatItems.slice(0, rowSeatCount).map((__, seatIndex) => (
              <rect
                key={seatIndex}
                x={startX + seatIndex * step - 2.6}
                y={y - 2.8}
                width="5.2"
                height="5.6"
                rx="1.4"
                fill="#F2F1EC"
                fillOpacity={opacity}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
