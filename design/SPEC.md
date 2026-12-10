# Cinema POV UI v3.1: measured spec

Source: `design/reference/Reference.png` (2720×1530, three phones). Crops come from
`tools/crop-reference.py`, colours from `tools/sample-reference.py`
(`design/reference/colors.json`). The phone screens are about 579×1283 px. CSS scale
is 0.6736, so each screen is 390×864 CSS px, including a 47 px status bar. Our
390×844 viewport has no status bar, so app y ≈ reference y − 30…40.

All values below are reference CSS px.

## Type
- Family: **Figtree** (next/font, variable, normal and italic). At 41 px the
  headline measures 313 px wide against the reference's 311. Outfit is too
  geometric (round "a", "y"). Plus Jakarta Sans is about 6% too wide.
- Wordmark: Figtree italic, 28 px, medium.
- Every label is in sentence case. No eyebrows, no letter-spaced uppercase.

## Tokens (sampled)
| Token | Value | Where |
|---|---|---|
| background | `#030405` | page |
| surface / raised | `#141514` / `#1b1c1b` | card fill, card top |
| line | `#292a2c` | card edge |
| hairline | `#505559` | map hairline |
| warm-bg / warm / warm-icon | `#3b2511` / `#edb47d` / `#f79334` | geometry pill |
| soft / muted | `#d9d9d9` / `#c2c2c2` | subtitle, sheet secondary |
| accent / accent-glow | `#f96c24` / `#a44418` | selected-seat badge |
| sightline | `#d89a75` | 1 px line from screen to seat |
| screen / screen-edge | `#e6f4f7` / `#cadfec` | screen arc |
| sheet | `#3d3d42` | map bottom sheet (glass, lighter) |
| strip / strip-low | `#353738` → `#242424` | POV metrics strip |
| metal | ends `#8f9092`, centre `#222221` | silver CTA |
| seat dots | slate `#3e4146`, teal `#3f5255`, olive `#555649`, warm `#503929`, lavender `#8487a0` | categories |

## Screen 1: landing
| Element | y (top/centre) | Size |
|---|---|---|
| Wordmark | 112 c | 28 px italic |
| Headline (2 lines) | 225 / 273 c | 41 px bold, lh 48 |
| Subtitle (2 lines) | 324 / 348 c | 18.5 px, lh 24, `#d9d9d9` |
| Search pill | 397–446 | h 50, x 22–371, full radius |
| Card 1 / 2 | 485–595 / 609–719 | h 110, gap 14, radius ≈ 22 |
| Card name | 518 c | 22.5 px regular |
| Card pill | 557 c | h 28, x 38–202 |
| CTA | 754–815 | h 61, silver metal, 22 px |

## Screen 2: seat map
| Element | Position | Size |
|---|---|---|
| Back button | centre (48, 95) | 52 px glass circle |
| Title "Cinema POV" | 95 c | 30 px semibold |
| Subtitle | 127 c | 16.5 px muted |
| Screen arc | x 28–362, peak 172, ends 195 | glowing blue-white |
| "SCREEN" | 199 c | 15 px |
| Hairline | 273, x 51–360 | 1 px `#505559` |
| Rows A–N | 291–580 | pitch 26.3 |
| Columns | x 58–355 | pitch 21.2, dots ≈ 12.5 px |
| Row letters | x 30 | 14.5 px muted |
| Badge | centre (277, 528) | ≈ 36×27, radius 8, orange |
| Sheet | top 642, inset 4–6, radius ≈ 30 | glass, lighter |
| Sheet title / subtitle | 678 / 705 c | 27 px / 17 px |
| CTA | 735–795, x 21–371 | h 60 |
| Hint | 813 c | 14 px |

## Screen 3: POV
| Element | Position | Size |
|---|---|---|
| Back button | centre (46, 96) | 52 px |
| Title "{seat} Perspective" | 96 c | 28–30 px bold |
| Metrics strip | 663–733, x 19–369 | h 70, radius 24; labels 15 px, values 22.5 px |
| Buttons (3) | 745–808 | h 63, ≈ 110 wide, gap 9, radius 20 |
| Footer | 830 c | 15 px muted |

## Desktop
The same mobile UI sits in a centred 430 px column (`.app-frame`, `contain: layout`
so fixed children anchor to the column) on a `#000` backdrop.

## Known intentional differences
- The mockup puts the K12 badge in row L. The app puts it in row K, where the data has it.
- The mockup shows a 12×16 grid. Prasads Screen 4 is 17 rows × 20 seats (the data),
  so the dot pitch is smaller.
- The mockup says "IMAX" and "Estimated Geometry" for Prasads. The app says
  "Screen 4 · Large Screen" and "Concept Geometry", which is honest to the data.
- The POV picture is procedural. No reel or poster ships with the repo
  (`public/media/reels/poster-leviathan.jpg` is used when present).
