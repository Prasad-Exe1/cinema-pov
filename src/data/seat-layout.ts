import type {
  Seat,
  SeatCategory,
  SeatMap,
  SeatRow,
  SeatRowCell,
} from "@/types/cinema";

export interface RowDefinition {
  label: string;
  blocks: number[];
  category: SeatCategory;
  /** Overrides keyed by the continuous seat number in this row. */
  overrides?: Record<
    number,
    Partial<Pick<Seat, "category" | "availability">>
  >;
}

interface SeatMapDefinition {
  rows: RowDefinition[];
  seatSpacingM: number;
  aisleWidthM: number;
  note: string;
}

/**
 * Converts human-authored row blocks into concrete seat cells and x positions.
 *
 * Example: blocks [6, 8, 6] with one aisle produces 20 numbered seats and two
 * aisle gaps. Seat x coordinates are centred on the auditorium centreline, so
 * the renderer and the metrics engine agree on every position.
 */
export function buildSeatMap({
  rows,
  seatSpacingM,
  aisleWidthM,
  note,
}: SeatMapDefinition): SeatMap {
  const builtRows = rows.map((row, rowIndex): SeatRow => {
    const totalSeats = row.blocks.reduce((total, count) => total + count, 0);
    const aisleCount = Math.max(0, row.blocks.length - 1);
    const totalWidthM = totalSeats * seatSpacingM + aisleCount * aisleWidthM;

    let cursorM = -totalWidthM / 2;
    let number = 0;
    const cells: SeatRowCell[] = [];

    row.blocks.forEach((blockSize, blockIndex) => {
      for (let index = 0; index < blockSize; index += 1) {
        number += 1;
        const override = row.overrides?.[number];

        cells.push({
          type: "seat",
          seat: {
            id: `${row.label}${number}`,
            rowLabel: row.label,
            rowIndex,
            number,
            category: override?.category ?? row.category,
            availability: override?.availability ?? "available",
            xM: cursorM + seatSpacingM / 2,
          },
        });
        cursorM += seatSpacingM;
      }

      if (blockIndex < row.blocks.length - 1) {
        cells.push({ type: "aisle", widthM: aisleWidthM });
        cursorM += aisleWidthM;
      }
    });

    return {
      label: row.label,
      index: rowIndex,
      cells,
    };
  });

  return {
    screenSide: "top",
    centerlineM: 0,
    rows: builtRows,
    note,
  };
}
