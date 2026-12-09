# Cinema POV

**Know your view before you choose the seat.**

Cinema POV is an open-source, mobile-first seat-view simulator for Hyderabad cinema auditoriums. It turns a small, explicit set of room measurements into an interactive seat map, a first-person screen preview, and a set of geometry-derived viewing metrics.

It is a viewing and comparison tool — **not** a booking, pricing, or live-availability product.

---

## What it does

- Search and browse demo theatres and auditoriums across Hyderabad.
- Inspect a responsive seat map with standard, premium, recliner, and wheelchair seats.
- Stage any available seat on the map, preview its distance, and enter the 3D sightline via **View seat**.
- Descend from an overhead auditorium view into the selected physical eye position.
- Drag or use arrow keys to look around while remaining seated, then reset the view.
- Read distance, screen-fill angle, off-centre angle, sightline pitch, and a transparent v1 immersion score.
- Compare two seats (A/B) inside the same auditorium and switch between their views.
- Share deep links (`?seat=G10`) with Web Share / clipboard fallback and browser Back navigation.
- See an explicit confidence label on every auditorium: **Verified**, **Estimated**, or **Concept**.

## What it does not do

- Sell tickets, process payments, or show live seat inventory.
- Compare prices or integrate with BookMyShow, District, or venue APIs.
- Claim that demo geometry is measured. All current records are demonstration data and are labelled as `estimated` or `concept`.
- Model every real-world obstruction, acoustic property, or seat variant yet.

---

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| State | Zustand |
| 3D | React Three Fiber + Three.js |
| Motion | Framer Motion |
| Validation | Zod |
| Icons | lucide-react |

## Getting started

Requirements: Node.js 20.9+ and npm.

```bash
git clone <repository-url>
cd cinema-pov
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional environment variable:

```bash
# Used for absolute metadata / Open Graph URLs in production.
NEXT_PUBLIC_SITE_URL=https://your-domain.example
```

### Scripts

```bash
npm run dev        # Start the development server
npm run build      # Production build
npm run start      # Serve the production build
npm run lint       # ESLint
npm run typecheck  # TypeScript, no emit
npm test           # Geometry, seat URL, and selection-store tests (14 cases)
```

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Product overview, live seed counts, featured theatres, and the flow. |
| `/theatres` | All demo theatres with screen counts and seat totals. |
| `/theatres/[theatreSlug]` | Theatre detail and auditorium list. |
| `/theatres/[theatreSlug]/[auditoriumSlug]` | Seat map, 3D POV preview, metrics, and A/B compare mode. |
| `/compare` | Explanation of compare mode plus a worked example and auditorium directory. |
| `/about` | Geometry method, confidence definitions, limits, and roadmap. |

---

## Project structure

```text
src/
├─ app/                      # App Router pages, metadata, manifest
│  ├─ page.tsx
│  ├─ theatres/
│  ├─ compare/
│  ├─ about/
│  ├─ globals.css            # Design tokens and seat-map styles
│  └─ layout.tsx
├─ components/
│  ├─ auditorium/            # Canonical simulator controller (CinemaSimulator) and unused specs
│  ├─ landing/               # Live search/filter DiscoveryDirectory and unused hero visual
│  ├─ layout/                # Shell, header, footer, brand
│  ├─ preview/               # 3D world, camera controller, metrics, compare
│  ├─ seat-map/              # Interactive map, rows, nodes, legend, screen arc
│  ├─ theatre/               # Theatre / auditorium cards and diagrams
│  └─ ui/                    # Small design-system primitives
├─ data/
│  ├─ seed.ts                # Validated demo theatres and auditoriums
│  └─ seat-layout.ts         # Deterministic row / aisle / seat generation
├─ hooks/                    # Unused media query and scroll-lock helpers
├─ lib/
│  ├─ catalog.ts             # Read-only data access
│  ├─ data.ts                # Public data helpers
│  ├─ geometry.ts            # Shared metrics + camera pose + scoring
│  ├─ seat-meta.ts           # Seat category labels
│  ├─ seat-url.ts            # Query parameter parsing and URL builder
│  └─ utils.ts
├─ store/
│  └─ seat-selection.ts      # Authoritative simulator state machine
└─ types/
   └─ cinema.ts              # Zod schemas and inferred domain types
```

---

## The geometry model

One coordinate model drives the 2D map, the metrics panel, and the 3D camera. There is no separate “cinematic” animation that fakes the result.

Given a seat at horizontal offset `x`, distance to screen `d`, eye height `ye`, screen centre height `yc`, and actual screen edge points:

```text
horizontal offset angle   θ = atan(|x| / d)
screen fill angle         α = |bearing(right edge) − bearing(left edge)|
vertical screen extent    β = angle(top-edge vector, bottom-edge vector)
sightline pitch           φ = atan((yc − ye) / d)
```

The camera is placed at `[x, ye, d]` and initially faces straight ahead toward `[x, yc, 0]`. This intentionally preserves the displacement visible from side seats instead of silently rotating every view toward screen centre. The preview uses a fixed **58° vertical FOV**. Free-look changes orientation only; it never moves the eye point.

Flat screens use their configured left/right/top/bottom edges. Curved screens use a tessellated arc derived from the configured radius, and the same curved edge positions feed the horizontal-angle calculation.

The v1 immersion score is an explicitly labelled heuristic:

```text
0.36 · angle fit + 0.34 · centre fit + 0.16 · pitch fit + 0.14 · depth fit
```

It is useful for sorting and comparison inside this tool. It is **not** a comfort verdict or a scientifically validated measure.

### Assumptions

- A single eye point per seat.
- Uniform row spacing and rise.
- Direct line of sight with no obstructions.
- Seated eye height is a room-level default, not an occupant measurement.
- Screen orientation is normal to the room centreline; per-venue yaw/tilt is not yet modeled.

These assumptions are visible in the app on `/about`.

---

## Data model and confidence

Domain types live in `src/types/cinema.ts` and are defined with Zod:

- `Theatre` — venue identity, area, description, source notes.
- `Auditorium` — screen, room geometry, seat map, confidence, and notes.
- `ScreenSpec` — width, height, aspect ratio, bottom height, curvature, formats.
- `RoomGeometry` — row distances, row pitch, row rise, seat pitch, eye height.
- `SeatMap` / `SeatRow` / `Seat` — rows, aisles, categories, availability, and offset from centreline.
- `PreviewMetrics` / `Recommendation` / `CameraPose` — derived, not stored.

The seed dataset is validated at module load, and an integrity pass rejects duplicate seat IDs or auditoriums that reference a missing theatre.

### Confidence labels

| Label | Meaning |
| --- | --- |
| **Verified** | Checked against a measured plan or trusted venue source. |
| **Estimated** | Approximated from known formats or typical proportions. |
| **Concept** | An illustrative layout created to demonstrate the product. |

The current demo contains **no verified auditoriums**. Do not treat any layout or screen dimension here as a real venue survey.

### Adding or replacing data

1. Add or edit an auditorium in `src/data/seed.ts`.
2. Keep the record valid against `Auditorium` in `src/types/cinema.ts`.
3. Use `buildSeatMap()` for rows, blocks, aisles, categories, and sample overrides.
4. Set `geometryStatus` honestly and update `sourceNotes` / `lastUpdated`.
5. Run `npm run typecheck` and `npm run build`.

No component needs to change: pages, cards, metrics, and the 3D scene all read from the same data helpers.

---

## Design system

The interface uses a dark graphite/noir palette with restrained contrast and procedural 3D materials.

- **Ink / surfaces:** near-black graphite (`#090b0c` background, `#16191a` surface) with subtle hairline borders.
- **Selection & highlights:** mint accent (`#74dfa0`) for active/selected seats and primary POV action; red-tinted recliners (`#5b2a31` on map, `#7d1219`/`#9a141c`/`#a3161f` upholstery in 3D).
- **Warm amber (`#f2a04a`):** used for mid-range scores and `estimated` geometry warnings.
- **Typography:** Geist Sans for interface text, Geist Mono for metadata and technical labels.
- **Layout:** mobile-first, with a staged selection action bar and draggable mobile POV metrics sheet; desktop uses a side metrics rail beside the 3D viewport; large displays get more breathing room rather than more density.
- **Motion:** 3D map tilt + cubic-Bézier overhead-to-seated camera dive, with global `prefers-reduced-motion` handling.

Design tokens are defined in `src/app/globals.css` and exposed to Tailwind through `@theme inline`.

---

## Accessibility and performance

- Every seat is a real button with an accessible name including row, number, category, and availability.
- Selection changes are announced through a polite live region.
- The preview is a focus-trapped dialog: Escape and browser Back return to the map, body scroll is locked, and focus returns to the selected seat.
- Decorative visuals are hidden from assistive technology.
- `prefers-reduced-motion` is respected globally.
- The 3D scene is dynamically imported only when preview is opened.
- Three.js rendering uses `frameloop="demand"`, explicit invalidation, shared procedural geometry, instanced seat parts, adaptive capped DPR, and a 10 FPS procedural canvas texture (with static fallback when inactive, reduced-motion, `saveData`, or `hardwareConcurrency <= 4`).
- WebGL failure is caught and replaced with a readable fallback; metrics remain usable.

---

## Known limitations

- No measured Hyderabad auditorium dataset yet.
- No obstructions, columns, balcony overhangs, or aisle sightline differences.
- No recline, occupant height, or per-seat eye-height variation.
- No venue-specific interior styling, lighting design, or acoustics.
- Curved screens are supported geometrically, but no current seed auditorium uses verified curvature measurements.
- The original landscape projection is a lightweight 10 FPS procedural canvas rather than video, preserving continuity with minimal mobile cost.
- No live availability, pricing, accounts, or booking integration.
- The immersion score is a transparent v1 heuristic, not an industry standard.

## Roadmap

1. **Geometry** — recline and eye-height variants, obstruction awareness, screen orientation, and tests against measured rooms.
2. **Open dataset** — versioned auditorium records, source links and review dates, contribution guidelines, community verification.
3. **Durability** — Supabase persistence, moderation and change history, shareable A/B comparison links, optional external booking links.

See [PROJECT_MASTER_CONTEXT.md](./PROJECT_MASTER_CONTEXT.md) for the full technical audit and architecture reference.

---

## Contributing

Contributions are welcome, especially measured auditorium data with a citable source.

- Keep geometry and rendering separate.
- Never mark a record `verified` without a source.
- Add a note explaining where the numbers came from.
- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` before opening a pull request.

## License

MIT. See [LICENSE](./LICENSE).

Cinema POV is an independent project. It is not affiliated with any cinema chain or ticketing platform.
