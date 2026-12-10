# Cinema POV — Project Master Context

> Authoritative repository handoff, audited 2026-11-11. **Update 2026-12-09 (feat/ui-parity):** UI brought back to the "CinemaPOV Ref.jpg" design target; sections 2, 7, 9, 11 and issues CP-002/CP-003/CP-004 updated. Git history now exists (see section 16).
>
> Audited 2026-11-11. This document describes the current working tree, not merely commit `ff463a58eed2632433e8e6a3855f780b6292367b`. All paths are repository-relative. The repository is the source of truth where older reports disagree with this document.

## 1. Executive Project Summary

Cinema POV is a mobile-first Next.js web application that lets a user choose a cinema auditorium and seat, then inspect a procedural three-dimensional approximation of the screen and room from that seat. It addresses a gap left by ticketing products: seat charts show availability, but not the likely scale, offset, or vertical angle of the screen. Its intended audience is cinema-goers comparing seats before booking somewhere else; the application deliberately has no checkout, pricing, showtime, or real-time inventory integration.

The current product is a functional, static-data demonstration focused on four named Hyderabad venues and one sample auditorium per venue. The bundled geometry is explicitly estimated or conceptual, not surveyed venue data (`src/data/seed.ts:5-6`, `:179-327`). Users can discover venues, open an auditorium, pan/zoom an accessible seat map, choose an available seat, enter a WebGL POV, rotate the view, inspect metrics, share a seat URL, compare two seats, and return to the map. Invalid theatre/auditorium routes use the Next.js not-found path.

The core architecture is sound for an MVP: Zod-validated domain data feeds both a two-dimensional map and a shared geometry engine; the same seat coordinates determine metrics and the Three.js camera. The selected seat really changes the camera's `x`, `y`, and `z` position (`src/lib/geometry.ts:339-353`). Accuracy is nevertheless limited by synthetic inputs, uniform row equations, a forward-facing rather than screen-centre-facing camera, and absent real-world features such as row-specific depth, screen tilt, occlusions, balconies, and obstacles.

Main technologies are Next.js 16.4.6 App Router, React 19.3.0, TypeScript 5.9.3, Tailwind CSS 4.3.3, React Three Fiber 9.8.2/Three.js 0.187.0, Framer Motion 14.12.0, Zustand 5.1.0, and Zod 4.6.7. The application is statically generated and has no server API, database, authentication, analytics, or third-party data service.

Current maturity is **advanced prototype / demonstrable MVP**, not production venue guidance. Type checking, linting, 13 declared Node test cases across three files, and the production build pass. Browser QA artifacts exist, but their saved interaction report is stale/misconfigured and cannot be treated as a current green E2E suite.

The single most important next priority is to establish a provenance-first, versioned geometry dataset contract and replace at least one demo auditorium with verified measurements. More rendering polish cannot make synthetic input accurate.

## 2. Original Product Vision and Current Scope

| Requirement | Implementation status | Evidence | Missing work |
|---|---|---|---|
| Open-source cinema seat-view simulator | COMPLETE | MIT `LICENSE`; public-facing simulator in `CinemaSimulator` | Publish repository/community policy if externally released |
| Initial Hyderabad focus | COMPLETE | Four Hyderabad theatre records in `src/data/seed.ts:8-61` | Coverage is illustrative, not comprehensive |
| Preview screen appearance before external booking | COMPLETE | Seat map → WebGL POV route | Verified venue geometry and calibrated display assumptions |
| No booking, price, or live availability | COMPLETE | No API/backend; availability field is marked demo-only at `src/types/cinema.ts:29-30` | Keep copy explicit as integrations expand |
| Mobile-first premium dark/noir interface | COMPLETE | Matches "CinemaPOV Ref.jpg" (2026-12-09): graphite + glass surfaces, sampled colour tokens in `src/app/globals.css`, side-by-side parity captures in `visual-qa/parity/` | Formal tokens for the remaining hardcoded component colours |
| Minimalist/monochrome/neutral | PARTIAL | Neutral graphite shell; the only accents are the sampled selection orange and the amber geometry pill/sightline | Animated desert projection is decorative (replaced by the cinematic scene in feat/cinematic-pov); some raw colour literals remain |
| Dynamic 2D-to-3D continuity | COMPLETE with caveat | Shared Framer `layoutId`, map transforms, dynamic screen bridge, camera entry in `cinema-simulator.tsx:286-405` | Automated temporal regression test; exit uses a UI bridge while camera is settled rather than a reverse camera flight |
| Dynamic seat-dependent camera | COMPLETE | `getCameraPose` derives position from seat/row; tests at `src/lib/geometry.test.ts:64-69` | Real per-seat height/depth/yaw data |
| Neutral generic 3D room | COMPLETE | Procedural room, tiering, seats, screen, lighting in `pov-scene.tsx:272-544` | Material calibration and less decorative projection content |
| Multiple theatres/auditoriums | PARTIAL | Four theatres/four auditoriums; one auditorium per venue | More screens and real data |
| Viewing metrics | COMPLETE as heuristic | `deriveSeatMetrics` returns physical-looking angles plus a weighted score | Validate score thresholds; label score as opinion, not standard |
| Seat comparison | COMPLETE | In-experience A/B flow and `CompareSeatPanel`; static `/compare` explainer | Dedicated browser regression coverage and shareable A/B URLs |
| Geometry confidence | PARTIAL | `verified/estimated/concept` model and badges | No record is verified; confidence lacks source/method granularity |
| Community contributions | MISSING | No forms, accounts, API, moderation, or contributor model | Full workflow, provenance, review, versioning |
| Optional login | MISSING | No auth code or dependency | Add only when contribution ownership/sync justifies it |
| Persistence | MISSING | TypeScript seed modules only | Database or versioned data files/API |
| PWA/offline | PLACEHOLDER | Manifest and icons exist | Service worker, cache strategy, install testing |
| Desktop/tablet support | COMPLETE at layout level | Desktop preview side panel and responsive breakpoints | Formal device/browser matrix |
| TV/ten-foot support | MISSING | No remote/spatial navigation or TV breakpoint | Remote focus model and large-display design |

## 3. Complete Repository Inventory

Generated `node_modules/`, `.next/`, `.git/`, and `tsconfig.tsbuildinfo` are intentionally omitted. `(copy 2)/` and `(copy 2).zip` are reference snapshots excluded from TypeScript compilation, not active application source.

```text
.
├── AGENTS.md
├── README.md
├── LICENSE
├── PROJECT_MASTER_CONTEXT.md
├── CINEMA_POV_V2_IMPLEMENTATION_REPORT.md
├── CINEMA_POV_V2_VISUAL_QA.md
├── (copy 2).zip
├── (copy 2)/                         # historical/reference source snapshot
├── package.json / package-lock.json
├── next.config.ts / tsconfig.json / eslint.config.mjs
├── public/
│   ├── icon.svg
│   ├── icon-512.png
│   └── apple-touch-icon.png
├── src/
│   ├── app/
│   │   ├── layout.tsx / globals.css / manifest.ts / not-found.tsx
│   │   ├── page.tsx
│   │   ├── about/page.tsx
│   │   ├── compare/page.tsx
│   │   └── theatres/
│   │       ├── page.tsx
│   │       └── [theatreSlug]/
│   │           ├── page.tsx
│   │           └── [auditoriumSlug]/page.tsx
│   ├── components/
│   │   ├── auditorium/{auditorium-experience,auditorium-specs,cinema-simulator}.tsx
│   │   ├── landing/hero-visual.tsx
│   │   ├── layout/{app-shell,brand,site-footer,site-header}.tsx
│   │   ├── preview/{compare-seat-panel,pov-metrics-sheet,pov-preview-canvas,pov-scene}.tsx
│   │   ├── seat-map/{screen-arc,seat-legend,seat-map,seat-node,seat-row}.tsx
│   │   ├── theatre/{auditorium-card,geometry-confidence-badge,screen-hall-diagram,theatre-card,theatre-list}.tsx
│   │   └── ui/{badge,button,empty-state,skeleton}.tsx
│   ├── data/{seat-layout,seed}.ts
│   ├── hooks/use-media-query.ts
│   ├── lib/{catalog,data,geometry,seat-meta,seat-url,utils}.ts
│   ├── lib/{geometry,seat-url}.test.ts
│   ├── store/{seat-selection,seat-selection.test}.ts
│   └── types/cinema.ts
└── visual-qa/
    ├── capture.mjs / interaction-check.mjs / transition-polish-check.mjs
    ├── baseline/{screenshots,recordings}/
    └── final/{screenshots,recordings,results,transition-polish}/
```

### Significant files and relationships

| Path | Responsibility and important exports | Key dependencies/relationships |
|---|---|---|
| `src/app/layout.tsx` | Root metadata, viewport, Geist fonts, icons, `AppShell` | Reads optional `NEXT_PUBLIC_SITE_URL`; wraps every route |
| `src/app/globals.css` | Tailwind import, colour/radius tokens, base styles, seat visuals, screen/bridge animation, reduced motion | Used globally; component markup also contains Tailwind utilities and raw colours |
| `src/app/page.tsx` | Landing/marketing page, live counts, featured auditorium, process and feature sections | `TheatreList`, `HeroVisual`, data accessors |
| `src/app/theatres/**` | Listing, venue detail, SSG params/metadata, auditorium route | `src/lib/data.ts`; nested route mounts `AuditoriumExperience` |
| `src/components/auditorium/cinema-simulator.tsx` | Canonical client experience: URL restore, focus trap, body lock, phase transitions, map/preview/compare/details/share | Zustand store, geometry, map, dynamic 3D, metrics, Framer Motion |
| `src/components/seat-map/seat-map.tsx` | Responsive map, automatic fit, zoom, horizontal pan, wheel/pinch controls | `SeatRowView`, `SeatLegend`, `ScreenArc` |
| `src/components/preview/pov-preview-canvas.tsx` | Client-only dynamic import, preload API, loading UI, React error boundary | Loads `pov-scene.tsx`; prevents SSR WebGL use |
| `src/components/preview/pov-scene.tsx` | R3F Canvas, camera interpolation/free look, room/screen/seat procedural meshes and projection texture | Three.js; shared geometry helpers |
| `src/lib/geometry.ts` | Seat extraction, physical coordinates, screen edges, angles, heuristic score/recommendation, camera pose, room bounds | Central calculation contract for UI and 3D |
| `src/store/seat-selection.ts` | Zustand finite-phase-like store for map, entry, preview, switching, compare and exit | Tested independently; consumed by `CinemaSimulator` |
| `src/types/cinema.ts` | Zod schemas and inferred types for dataset plus metric/camera interfaces | Runtime validation source of truth |
| `src/data/seat-layout.ts` | Converts compact row block definitions into seats/aisles and centred metre coordinates | Input to seed data |
| `src/data/seed.ts` | Four demo theatres/auditoriums, schema parse, reference/duplicate-seat integrity checks | Only dataset; all records demo |
| `src/lib/catalog.ts` / `data.ts` | Static lookup/query facade and re-exports | Keeps routes detached from raw seed arrays |
| `visual-qa/*.mjs` | Playwright screenshot/video/performance and interaction scripts | Not package scripts and not CI-wired; scripts write artifacts |
| `README.md` | Product/run overview | Mostly current, but verify claims against code |
| V2 reports | Prior implementation and visual QA narratives | Useful history, not authoritative; generated artifacts are not commit-addressed |

`AuditoriumSpecs`, `EmptyState`, `LoadingState`, all `Skeleton` exports, and `src/hooks/use-media-query.ts` have no imports in active source. They are currently dead/reusable code, not mounted features. `(copy 2)/` contains an older `CinemaBookingExperience` architecture and legacy preview components; `tsconfig.json` explicitly excludes it.

## 4. Technology Stack and Dependencies

Installed versions were verified with `npm ls --depth=0`.

| Technology | Installed version | Actual role |
|---|---:|---|
| Node.js | 24.22.2 (audit host) | Build/test runtime; Next declares `>=20.9.0` |
| npm | 11.19.1 | Lockfile v3 package manager |
| Next.js | 16.4.6 | App Router, metadata, SSG, dynamic client chunking, build/server |
| React / React DOM | 19.3.0 | Component/runtime platform |
| TypeScript | 5.9.3 | Strict static checking; ES2017 target, bundler resolution |
| Tailwind CSS | 4.3.3 | Utility styling via `@import "tailwindcss"` |
| `@tailwindcss/turbopack` | 4.3.3 | CSS Turbopack loader configured in `next.config.ts` |
| Three.js / types | 0.187.0 | Meshes, materials, camera math, instancing, canvas texture |
| React Three Fiber | 9.8.2 | React renderer for Three.js and demand-frame Canvas |
| Framer Motion | 14.12.0 | shared-layout and UI transitions, reduced-motion detection |
| Zustand | 5.1.0 | Auditorium selection/transition state |
| Zod | 4.6.7 | Runtime dataset validation and inferred domain types |
| Lucide React | 1.71.0 | Interface icons |
| clsx / tailwind-merge | 2.1.1 / 3.7.0 | `cn()` class composition in `src/lib/utils.ts` |
| Playwright Test | 1.65.0 | Browser API used by visual scripts; no formal Playwright test runner suite |
| ESLint / Next config | 9.39.5 / 16.4.6 | Core Web Vitals and TypeScript lint rules |

There is no database, ORM, backend framework, auth library, analytics SDK, formatter configuration, deployment provider configuration, or texture/model loader. Routing and server rendering are native Next.js. All top-level runtime dependencies have observable imports; some internal helper modules are unused as noted above. No evidence supports calling installed packages outdated or conflicting. Dependency vulnerability status is **UNVERIFIED** because no network audit was performed.

## 5. System Architecture

### High-level architecture

```mermaid
flowchart LR
  Browser --> R[Next App Router / static pages]
  R --> C[Server-rendered discovery components]
  R --> S[CinemaSimulator client island]
  D[Zod-validated TypeScript seed data] --> R
  D --> G[Geometry engine]
  S --> Z[Zustand interaction state]
  S --> M[2D seat map]
  S --> P[Dynamic R3F / Three.js POV]
  G --> M
  G --> P
  S <--> U[seat query parameter + History API]
```

There is no network data-loading layer: imports resolve the in-memory seed synchronously. Discovery routes are server components and statically generated; `CinemaSimulator` is a client component. The R3F scene is dynamically imported with SSR disabled.

### Component hierarchy

```mermaid
flowchart TD
  RootLayout --> AppShell
  AppShell --> Header[SiteHeader on non-auditorium routes]
  AppShell --> Page
  AppShell --> Footer[SiteFooter on non-auditorium routes]
  Page --> AuditoriumExperience
  AuditoriumExperience --> CinemaSimulator
  CinemaSimulator --> SimulatorHeader
  CinemaSimulator --> SeatMap
  SeatMap --> ScreenArc
  SeatMap --> SeatRowView --> SeatNode
  SeatMap --> SeatLegend
  CinemaSimulator --> PovPreviewCanvas --> PovScene
  PovScene --> CameraController
  PovScene --> AuditoriumWorld
  CinemaSimulator --> PovMetricsSheet
  CinemaSimulator --> CompareSeatPanel
  CinemaSimulator --> DetailsPanel
```

`AppShell` recognizes a three-segment `/theatres/.../...` pathname and removes the global header/footer for the full-screen experience (`src/components/layout/app-shell.tsx:8-14`).

### Seat-selection data flow

```mermaid
sequenceDiagram
  actor User
  participant Map as SeatNode/SeatMap
  participant Sim as CinemaSimulator
  participant Store as Zustand store
  participant Geo as geometry.ts
  participant POV as PovScene
  User->>Map: activate available seat
  Map->>Sim: onSelectSeat(seat)
  Sim->>Store: previewSeat(id), beginEntering()
  Sim->>Geo: deriveSeatMetrics + getCameraPose
  Sim->>Sim: push ?seat=ID to history
  Sim->>POV: auditorium, seat, enter mode
  POV->>POV: interpolate overview → physical eye pose
  POV->>Store: finishTransition()
```

### 2D-to-3D preview interaction

```mermaid
stateDiagram-v2
  [*] --> map
  map --> selecting: seat activated
  selecting --> entering: beginEntering
  entering --> preview: camera callback
  preview --> switchingSeat: compare slot changes/cancel
  preview --> map: start compare
  map --> entering: select comparison B
  entering --> comparing: camera callback
  comparing --> switchingSeat: switch A/B
  preview --> exiting: back/Escape/history
  comparing --> exiting: back/Escape/history
  exiting --> map: 900ms UI transition
```

The visible bridge is a combination of map opacity/scale/translation/blur, a shared `cinema-screen-spatial` layout element, and preview container transforms. Entry camera motion takes 1,250ms; UI durations are mostly 620–900ms. On exit, the map/screen bridge reappears while the canvas is passed `settled`, then the store returns to `map` after 900ms (`cinema-simulator.tsx:117-130`, `:286-405`). It is therefore visually continuous but not a literal reverse camera flight.

### Data-loading flow

```mermaid
flowchart TD
  Seed[src/data/seed.ts] --> Parse[cinemaDatasetSchema.parse]
  Parse --> Integrity[theatre reference + duplicate seat checks]
  Integrity --> Catalog[src/lib/catalog.ts]
  Catalog --> Route[Server route lookup / generateStaticParams]
  Route --> Props[Theatre + Auditorium props]
  Props --> Client[CinemaSimulator]
```

State is not persisted. A single active seat survives navigation/share through `?seat=G10`; compare state, expanded sheets, free-look orientation, and zoom do not survive refresh. Static data and calculation logic are reasonably separated: renderers accept typed `Theatre`/`Auditorium` objects, while routes use a catalog facade.

## 6. Complete Functionality Audit

Statuses used here are `COMPLETE`, `PARTIAL`, `PLACEHOLDER`, `MISSING`, `BROKEN`, and `UNVERIFIED`.

### Landing and navigation — COMPLETE

- **Behavior:** `/` presents the product, dataset counts, featured auditorium, process, and three theatre cards. Header links route to theatres, compare, and about; a mobile menu is provided.
- **Entry/files:** `src/app/page.tsx`, `src/components/layout/*`, `src/components/landing/hero-visual.tsx`.
- **Data:** counts are derived from seed accessors, but the hero visual itself contains decorative fixed seat/metric labels rather than live data.
- **Errors/loading:** static render, so no runtime loading or request error state.
- **Responsive:** mobile-first grids become multi-column; global chrome is omitted inside the auditorium.
- **Limitations:** no search, city selector, geolocation, filtering, or external booking handoff.

### Theatre discovery — COMPLETE for bundled data

- `/theatres` lists all four venues and aggregate counts. `TheatreList` can limit cards for the homepage.
- Theatre cards show a diagram, area/district, format/confidence summaries, and navigation.
- Static data means no loading, pagination, empty handling, or user query. `EmptyState` exists but is unused.

### Theatre/auditorium detail — COMPLETE

- Dynamic slug pages are pre-generated. They show venue description, available auditorium card(s), seat totals, source note, and launch link (`src/app/theatres/[theatreSlug]/page.tsx:22-167`).
- Unknown slugs call `notFound()`; route metadata is data-derived.
- Each current venue has exactly one auditorium, so multi-screen presentation is structurally supported but minimally exercised.

### 2D seat map and selection — COMPLETE

- Rows, continuous seat numbers, category styles, unavailable/selected A/B states, screen indicator, legend, map fit, pan, buttons, wheel and pinch zoom are implemented.
- Selecting an available seat immediately starts the POV. Unavailable seats are native disabled buttons.
- Inputs are the generated `SeatMap`; output is a selected `Seat` passed to simulator state.
- No async loading/error state. ResizeObserver recalculates fit. Zoom range is 0.58–1.65.
- Limitations: no arbitrary rotation, multiple screen sides, nonuniform row depth, gaps other than full aisles, companion-seat relationship, or seat-level tooltips.

### 3D POV — COMPLETE as a simulation

- Client-only WebGL scene includes shell, tiered floor, aisles, instanced seats, selected marker, screen, panels, procedural texture, and lights.
- Camera starts at a generated overview and interpolates to the chosen eye point. Drag/pointer and arrow keys change yaw/pitch; reset restores forward orientation.
- `CanvasErrorBoundary` provides a text fallback and metrics remain available.
- Limitations and accuracy are detailed in Section 9. The `active` prop is declared but not consumed by `PovScene`, so hidden-map work is not explicitly suspended.

### Viewing metrics — COMPLETE but heuristic

- The metrics sheet shows recommendation, score, tags, distance, screen fill, off-centre angle, vertical sightline, and confidence/FOV context.
- All metrics are deterministic from auditorium/seat geometry.
- The score weights and thresholds are product heuristics, not cinema standards or user-calibrated comfort measurements.

### A/B comparison — COMPLETE

- From preview, Compare returns to the map in B-selection mode while preserving A. Choosing a different available seat opens comparison, with A/B slot switches moving the camera and a table of differences.
- `src/components/preview/compare-seat-panel.tsx` renders the comparison; store transitions are unit-tested.
- Limitations: pair is not encoded in URL; refresh loses it; no more than two seats.

### Shareable seat links/history — COMPLETE

- Valid `?seat=` restores a preview; invalid/unavailable IDs are removed; selecting pushes a history entry; Back returns to map (`cinema-simulator.tsx:96-213`, `src/lib/seat-url.ts`).
- Web Share is attempted, then clipboard fallback. Failures are swallowed and no success/error toast appears.

### Details and confidence — PARTIAL

- Details overlay exposes screen, room, source note, and update date. Discovery badges explain geometry status.
- The details overlay lacks dialog semantics/focus containment, and source metadata has prose only—no URL, author, method, evidence file, license, or measurement uncertainty.
- `AuditoriumSpecs` exists but is unused.

### Static compare explainer — COMPLETE

- `/compare` describes the flow, renders a data-derived worked example and links into each auditorium.
- It is educational, not a standalone interactive comparison tool.

### About/roadmap — PARTIAL due documentation drift

- `/about` explains purpose, formulas, confidence, limitations, and roadmap.
- Some statements lag current code: it says curvature is not rendered even though `createScreenGeometry` supports it, implies the camera looks at screen centre although target `x` equals seat `x`, and describes shareable links as future despite implementation.

### Authentication, booking, pricing, live inventory — MISSING by design

No auth routes, sessions, accounts, booking APIs, payments, prices, showtimes, or inventory exist. The five unavailable seats are deterministic demonstration states.

## 7. UI/UX Design System Audit

### Tokens and visual language

`src/app/globals.css` (`@theme inline`) defines the graphite base plus colours sampled from "CinemaPOV Ref.jpg" by `scripts/sample-reference-colors.py` (results in `scripts/reference-colors.json`):

| Token | Value | Token | Value |
|---|---:|---|---:|
| background | `#090b0c` | surface | `#16191a` |
| raised | `#222526` | elevated | `#2d3031` |
| line | `#25292a` | line-strong | `#343839` |
| ink | `#f4f4f2` | muted | `#b5b7b7` |
| faint | `#858a8b` | accent (selection/CTA accent) | `#f06f2c` (sampled K12 badge) |
| seat-selected | `#f06f2c` | seat-available | `#3c4b4d` (sampled slate) |
| seat-premium | `#485759` | seat-recliner | `#433327` (sampled warm brown) |
| seat-accessible | `#817e9a` (sampled lavender, row G) | warm (amber pill text) | `#ce8c54` |
| warm-bg (amber pill fill) | `#402913` | sightline | `#df9a62` |
| cta-highlight / top / mid / rim | `#5f6064` / `#4d4e52` / `#3e3e43` / `#4a4b4d` | danger | `#d69595` |

The mint `#74dfa0` accent introduced on 2026-11-12 is gone everywhere, including the 3D selected-seat marker (now orange).

Shared surfaces: `.metal-surface` (opaque graphite card), `.metal-action` (silver CTA pill using the sampled gradient, light text), and the `.glass` modifier that composes with either `.metal-surface` or `.app-icon-button`: `backdrop-filter: blur(20px) saturate(1.2)`, `rgba(255,255,255,.07 → .02)` fill, 1px inner top highlight, deep soft shadow. `.geometry-pill` renders the amber "Estimated Geometry" pill (neutral for concept, bright for verified) via `GeometryPill`.

Geist Sans is the body face and Geist Mono supports numeric/eyebrow text (`src/app/layout.tsx:6-16`). Typography is utility-driven rather than a centralized scale: body generally 12–16px, labels 8–11px, route headings responsive from roughly 32px to 72px, weights 400–700. The page container maxes at 80rem with padding 1rem, 1.5rem at 640px, and 2rem at 1024px (`globals.css:73-92`). Tailwind's 640/768/1024/1280 breakpoints are used; no TV breakpoint exists.

Spacing follows Tailwind's 4px base scale, but raw values such as 22px corners, 10rem sheet height, and many exact opacity/colour literals appear in component markup. Borders are thin gray/white-alpha; shadows/glows are primarily preview overlays. Cards use 16–24px radii. Icons are Lucide outlines.

### Cinematic POV layer and quality tiers (feat/cinematic-pov, 2026-12-09)

The POV aims for the reference's third phone: a projector beam through haze, a bright screen, dark audience silhouettes and deep blacks. It stays within the existing rendering constraints: `frameloop="demand"`, no shadows, no postprocessing library, about 21–26 draw calls. Everything animated runs on one shared ~10 FPS scene clock (`useSceneClockSource` in `src/components/preview/cinematic-effects.tsx`). The clock updates a shared `uTime` uniform and the procedural projection texture, then calls `invalidate()`. It stops under the existing pause conditions (inactive preview, `prefers-reduced-motion`, `hardwareConcurrency <= 4`, Save-Data); in that case one static frame is rendered.

**Tiers** (`src/lib/quality.ts`, hook `useQualityTier`):
- The heuristic uses Save-Data → low; ≤2 cores or ≤2 GB → low; reduced motion, ≤4 cores or ≤4 GB → medium; otherwise high.
- On the first POV mount, a one-time 30-frame FPS probe (`QualityProbe` in `pov-scene.tsx`) lowers the tier: one step if the average frame is over 34 ms, straight to low if over 66 ms.
- The result is persisted in sessionStorage (`cinema-pov-quality`, wrapped in try/catch).
- Dev builds also accept `?quality=low|medium|high`.

| Feature | High | Medium | Low |
|---|---|---|---|
| Canvas DPR | 1–1.5 | 1–1.25 | 1 |
| Projector beam (ceiling-hung housing over the front third of the room + lens glow sprite + additive frustum ShaderMaterial; hot at the lens, fading to the screen, soft edges, edge-on faces faded) | ±3 % flicker | ±3 % flicker | static |
| Dust motes (`THREE.Points`, drift + twinkle in the vertex shader) | 400 | 200 | off |
| Audience silhouettes (instanced head sphere + capsule shoulders, `#07090a`) | all rows | all rows | the 3 rows ahead only |
| Screen glow (wide additive halo behind the screen + faint haze bloom 1.4 m in front) + cool front-row spill from the existing screen point light; bright projection palette | on | on | on |
| Ceiling downlights (1 instanced mesh, 8 dim discs) | on | on | on |
| Velvet seats (`#3d070c` standard, `#45080d` premium, `#33060a` recliner) | MeshPhysicalMaterial sheen | standard material | standard material |
| Vignette (CSS radial gradient) | on | on | on |
| Film grain (128px noise PNG generated once, `steps(8)`, opacity .05; hidden for reduced motion) | on | on | off |
| Haze video (`HAZE_VIDEO_ENABLED` in `src/lib/media-config.ts`) | if the file exists | if the file exists | off |

**Framing (matches reference phone 3).** `PREVIEW_CAMERA_FOV` (58°) now applies to the narrower viewport axis. Three's `fov` is vertical, so in portrait `ResponsiveLens` widens it until the horizontal field is 58°. Previously a 390×844 phone saw only ~28° across, and the screen filled the frame with no ceiling, projector or audience visible. Landscape and desktop framing are unchanged, and so are the camera pose and `geometry.ts`. Stadium rake means silhouettes sit below the screen's bottom edge, rather than overlapping it as in the (flat-floor) reference image; this follows the geometry.

**Audience rules** (`src/lib/audience.ts`, unit-tested):
- Deterministic: a seat is occupied when the FNV-1a hash of `auditoriumId:seatId` is below 0.35.
- Only available, non-wheelchair seats are filled.
- The selected seat, its two row neighbours and the nearest seat directly in front always stay empty.
- Each silhouette gets a hashed scale of ±6 % and a yaw of ±8°.

**Grade:**
- `toneMappingExposure` 0.98, fog `#030506` from 20 m to 62 m.
- Ambient light 0.16 and hemisphere light 0.26.
- The warm house light is dimmed to 9.
- The screen point light is lowered to about 22 % of the screen height and moved 3.2 m out, so it rims the front rows and the silhouettes.
- No new lights were added.

**Overlays** (`src/components/preview/cinematic-overlays.tsx`):
- These are CSS layers over the canvas container.
- The haze video uses `muted loop playsInline`, `mix-blend-mode: screen` and opacity .35. It picks `/media/overlays/haze-916.mp4` in portrait and `haze-169.mp4` in landscape, falling back to the other if only one exists.
- `getOverlayMedia()` (`src/lib/media-manifest.ts`, server-only, `node:fs`) checks at build time that the files exist. A missing file is therefore never requested: no element, no 404, no console error.

**Draw-call reductions:**
- The tiered floor went from 2 meshes per row to 2 instanced meshes.
- The 12 acoustic panels became 1 instanced mesh.

**Measured** with `npm run qa -- visual-qa/cinematic-tiers.mjs`: AMB Screen 1, 390×844 at DPR 1, headless Chromium with SwiftShader. Raw data is in `visual-qa/cinematic/results.json`; screenshots are `visual-qa/cinematic/{tier}-{seat}.png`. "Render" is `gl.render` plus a 1-pixel `readPixels` sync, averaged over 120 frames.

| Tier | Draw calls (G10 / A4) | Triangles (G10) | Render ms avg (G10 / A4) |
|---|---|---|---|
| High | 26 / 24 | ~607k | 741 / 675 |
| Medium | 26 / 24 | ~607k | 744 / 674 |
| Low | 25 / 21 | ~572k | 685 / 624 |
| High, sheen off | 26 | ~607k | 729 |

These numbers were measured before the final framing pass. That pass adds about 4 draw calls (ceiling mount, lens sprite, haze bloom plane, downlights), so the expected range is about 25–30. Re-run `npm run qa -- visual-qa/cinematic-tiers.mjs` to refresh them.

**Reading these numbers:**
- SwiftShader is a CPU rasteriser, so absolute frame times are meaningless for real GPUs. Only the relative differences are informative.
- Sheen costs about 2 %, within noise, so it stays on for high.
- Real-device numbers are **unverified**.
- About 560k triangles come from the pre-existing seat geometry on every tier. A seat LOD is the obvious next optimisation.

### Components and interaction patterns

- Buttons: shared `Button` variants plus many bespoke circular controls. Main icon controls are typically 44px; map zoom controls are 36px.
- Cards: theatre/auditorium and content cards use border + dark raised surfaces.
- Pills/badges: geometry status, categories, scores, and tags.
- Bottom sheet: mobile metrics sheet collapses to 10rem and expands to `min(62dvh, 560px)`; desktop uses a 380/420px side panel.
- Navigation: sticky global header outside simulator; local back/share/details/reset controls inside it.
- Seat states: category shape/colour, unavailable hatch/dim, primary/secondary rings, wheelchair iconography.
- Animation: screen arc draw 0.86s/breathe 3.2s; loading bridge 1.15s; map/preview transforms 0.62–0.9s; camera entry/exit code 1.25s; seat switch 380–720ms. Global and Framer reduced-motion paths collapse them.

### Device behavior

- **Mobile:** single full-screen canvas, bottom sheet, horizontally pannable map, fitted zoom, compact top controls.
- **Tablet:** larger seat tokens after 768px and expanded grid space; no distinct tablet interaction model.
- **Desktop:** two-column POV with side metrics and larger route layouts.
- **TV:** no implementation.

The intended dark/noir direction is met and now tracks the reference composition (see `visual-qa/parity/parity-all.png`). Seats are small round dots; the selected seat is an orange rounded-square badge with its label (~1.8x the dot) and an amber SVG sightline drawn from the screen-arc centre to it. Touch targets are decoupled from visuals: each enabled seat button has an invisible `::after` hit box of at least 44px; visible dots always paint above neighbouring hit boxes, and where hit boxes overlap `SeatMap` re-targets pointer clicks to the nearest seat centre (keyboard activation is untouched). The 3D atmosphere (beam, haze, silhouettes, grade) is described in the cinematic layer subsection above.

**Copy and HUD (2026-12-09).** Map sheet: drag-handle pill, "Row K, Seat 12", "18.5 m from the screen", full-width silver "Experience POV" + camera icon, "Swap seats to compare". POV (collapsed sheet = reference HUD): circular glass back button, centred "{seat} Perspective", glass strip with Distance ("18.5m"), Vertical Angle (signed pitch, "+12°") and Position ("Center" when the off-centre angle is ≤ 3°, otherwise "Left 7°"/"Right 7°", side from `seat.xM` vs `seatMap.centerlineM`; helpers in `src/lib/hud-metrics.ts`), three glass buttons (Rotate Camera = recentre + focus canvas + drag hint, A/B Compare, Share View) and a "{short name} · Hyderabad" footer. Swipe-up still expands to the full metrics, score, seat stepper, geometry details and compare panel. Desktop (lg+) keeps `DesktopPreviewPanel` with the same title, strip, toolbar, colours and a seat stepper.

## 8. 2D Seat-Map Engine

### Generation and coordinate mapping

Human-authored `RowDefinition` records specify a label, block seat counts, category, and optional per-number overrides (`src/data/seat-layout.ts:9-18`). For each row:

```text
totalSeats = sum(blocks)
aisleCount = blocks.length - 1
totalWidthM = totalSeats * seatSpacingM + aisleCount * aisleWidthM
cursorM = -totalWidthM / 2
seat.xM = cursorM + seatSpacingM / 2
```

After each seat the cursor advances by pitch; between blocks it inserts an aisle cell and advances by aisle width (`seat-layout.ts:40-73`). Numbers are continuous across blocks. This makes each row symmetric around `x=0`; row index is array order and label is supplied manually. `screenSide` is fixed to `top`.

Vertical/depth mapping is not stored per seat. The 3D engine derives:

```text
z = firstRowDistanceM + rowIndex * rowSpacingM
y_eye = defaultEyeHeightM + rowIndex * rowRiseM
```

Thus 2D `xM`, row index, and auditorium-wide rise/spacing provide the 3D position. Units are metres.

### Rendering and scaling

`SeatRowView` maps aisle physical width to CSS width approximately as `widthM / seatSpacingM * (seat-size + gap)` (`seat-row.tsx:26-35`). Seat tokens use CSS custom properties for size, gap, and zoom. `SeatMap` measures the unscaled `scrollWidth`, fits available width down to 58%, and watches resizes. Users can zoom to 165%, pan horizontally, use Ctrl/Meta-wheel, or pinch. There is no vertical pan because the entire row stack is in normal flow.

### Dataset characteristics

All layouts are manually configured examples transformed deterministically, not venue floor plans. Counts verified from row definitions are:

| Auditorium | Rows | Seats | Unavailable demo seats |
|---|---:|---:|---:|
| AMB Screen 1 | 13 | 206 | 2 |
| Prasads Screen 4 | 17 | 282 | 1 |
| PVR Audi 6 | 9 | 100 | 1 |
| INOX Screen 2 | 8 | 82 | 1 |
| **Total** | **47** | **670** | **5** |

Eight edge seats are categorized wheelchair across four maps. Disabled state is sample availability, not sales inventory. Multiple blocks are supported, but current rows all have exactly two blocks and one centre aisle. Missing capabilities include row-specific `z`, stagger, curve, rake variations, cross aisles, void cells, companions, obstructions, numbering discontinuities, and arbitrary screen orientation.

## 9. 3D Auditorium and Camera Engine

### Coordinate system and camera

The screen centreline is `x=0`, screen plane centre is at `z=0`, positive `z` extends toward the rear, and `y` is height. All geometry inputs are metres. R3F uses a perspective camera with vertical FOV 58°, near 0.05m, far 120m, and initial position `[0, 1.2, 12]`; DPR is capped at 1.5 and `frameloop="demand"` (`pov-scene.tsx:35-45`). Tone mapping is ACES Filmic with exposure 1.18.

For seat `s` in row `r`:

```text
camera.position = [s.xM,
                   defaultEyeHeightM + r * rowRiseM,
                   firstRowDistanceM + r * rowSpacingM]
camera.target   = [s.xM,
                   screen.bottomHeightM + screen.heightM / 2,
                   0]
```

**The seat truly changes physical camera position.** Side seats change `x`, later rows change `z` and `y`. Target `x` intentionally equals seat `x`, so the seated default looks straight toward the front wall, not inward at screen centre (`geometry.ts:347-352`). The screen therefore remains visibly off-axis for a side seat. Pointer/arrow free-look modifies quaternion only, not eye position.

### Screen geometry and projection math

Flat screens span configured width/height at `z=0`. Curved screens interpret width as arc length, cap half-arc to `0.45π`, and compute:

```text
halfArc = min(width / (2 * radius), 0.45π)
x_edge  = ± radius * sin(halfArc)
z_edge  = radius * (1 - cos(halfArc))
```

The 3D screen tessellates the same curve into 48 segments (`pov-scene.tsx:474-490`). Horizontal screen fill is the bearing difference to separate left/right edges. Vertical extent is the 3D angular separation between centre-top and centre-bottom. Off-axis angle is `atan2(|x|, z)`, pitch is `atan2(screenCenterY-eyeY, z)`, and depth ratio is `z/screenWidth` (`geometry.ts:127-200`). These are mathematically consistent perspective inputs, not arbitrary visual zoom. However, browser viewport aspect changes horizontal camera coverage while the metrics report physical screen angular width; the UI does not simulate a human binocular field or display calibration.

All current seed screens are flat, so curved support is tested synthetically but not exercised in product data. Vertical extent uses screen centreline top/bottom; curved-screen vertical variation is not modeled.

### Scene construction

- `RoomShell`: floor, front/back/side walls, ceiling using neutral dark standard materials.
- `TieredFloor`: one box platform per row using row depth/rise.
- `Aisles`: planes inferred from gaps between unique seat `x` values plus configured side aisles.
- `CinemaSeats`: reusable `RoundedBoxGeometry` parts rendered as instanced meshes; category-specific scales/colours and wheelchair rings; geometry is disposed on cleanup.
- `ProjectionScreen`: procedural 960px canvas texture with dunes, sun and figure animation; texture/geometry disposed.
- Lighting: ambient, hemisphere and point lights; no shadows.
- Selected-seat marker: orange `#f06f2c`, matching the 2D badge (was mint until 2026-12-09). Geometry formulas and the camera-pose invariant were not changed by the UI parity work.

The aisle inference can create misleading longitudinal aisles for tapered rows because it unions `x` coordinates from rows of different widths, then interprets global gaps above `1.45 * pitch` (`pov-scene.tsx:340-358`). The scene does not use external GLTFs/textures.

### Transitions and performance

Entry camera overview is approximately `[seat.x*0.1, max(17, width*0.82), depth*0.62]`. A cubic Bezier path interpolates overview to eye over 1,250ms; seat switching uses a 380–720ms interpolation based on travel distance. Reduced motion snaps to destination. Demand rendering is invalidated during camera/input/texture updates.

The procedural texture updates every 100ms unless reduced motion, `hardwareConcurrency <= 4`, or data-saver is active (`pov-scene.tsx:492-514`). A confirmed implementation gap is that `PovScene` declares an `active` prop but does not destructure/use it (`:20-31`), so the hidden map state does not explicitly stop texture interval activity after the scene chunk is mounted.

### Accuracy gaps and extension path

Absent parameters include row-specific depth/rise, seat yaw, seat cushion eye offset, screen tilt/yaw, image active area/masking, curved-screen vertical surface, floor profile, columns/rails/balconies, viewer body/head, other patrons, line-of-sight occlusion, lens distortion, and uncertainty bounds. Room shell dimensions are padded heuristics (`geometry.ts:356-376`).

Supporting verified dimensions does not require rewriting the renderer. Extend the Zod schema with optional row/seat world coordinates and screen transform/obstacle records; normalize old uniform layouts into the same coordinate model; make geometry helpers consume normalized world data; add provenance/uncertainty; then render obstacles and run sightline tests. Preserve `Auditorium` as data and keep `CinemaSimulator`/`PovScene` prop-driven.

## 10. Data Models and Theatre Dataset

### Actual model graph

```mermaid
erDiagram
  THEATRE ||--o{ AUDITORIUM : theatreId
  AUDITORIUM ||--|| SCREEN_SPEC : has
  AUDITORIUM ||--|| ROOM_GEOMETRY : has
  AUDITORIUM ||--|| SEAT_MAP : has
  SEAT_MAP ||--|{ SEAT_ROW : rows
  SEAT_ROW ||--|{ SEAT_OR_AISLE : cells
  SEAT_OR_AISLE o|--|| SEAT : seat
```

`src/types/cinema.ts` defines runtime Zod schemas and inferred TypeScript types:

- `GeometryStatus`: `verified | estimated | concept`.
- `SeatCategory`: `standard | premium | recliner | wheelchair`.
- `SeatAvailability`: `available | unavailable`.
- `Seat`: stable ID, row label/index, positive number, category, availability, centre `xM`.
- `SeatRowCell`: discriminated seat or positive-width aisle.
- `SeatRow`: label, nonnegative index, nonempty cells.
- `SeatMap`: fixed top screen side, centreline, rows, note.
- `ScreenSpec`: width/height/aspect label/bottom height, flat or curved+radius, projection and sound labels.
- `RoomGeometry`: first-row distance, uniform spacing/rise, seat width/pitch, eye height, side aisle width, rear wall distance.
- `Theatre`: ID, name/slug, city/area/district, description, source notes, demo flag.
- `Auditorium`: ID/foreign key/name/slug/format, confidence, screen, room, seat map, source notes, update string, demo flag.
- `PreviewMetrics`, `Recommendation`, `CameraPose`: calculated, not persisted.

Dataset validation runs at module load. It checks primitive ranges, auditorium theatre references, and duplicate seat IDs per auditorium (`seed.ts:330-361`). It does **not** enforce global unique IDs/slugs, sequential row indices, seat row metadata consistency, valid ISO date, truthful aspect ratio, room depth beyond last row, unique numbers, or category/availability policy.

There are no City or District entities, user/contributor/source models, physical measurement records, revision history, confidence per field, or license per datum. Location values are strings on `Theatre`.

All four venues use real-looking names but every record has `isDemo: true`; two auditoriums are `estimated`, two `concept`, zero `verified`. No URLs or primary sources are recorded. The MIT project license does not establish rights/provenance for venue facts. The data is best described as fictional/estimated demonstration geometry associated with named places.

Fields needed for realistic work include source URL/document, source author/owner/license, collection method/date, verifier, confidence/uncertainty per dimension, row-specific world transform, individual seat `x/y/z/yaw`, cross aisles/voids, screen transform and active image area, floor profile, obstructions, accessible companion relationships, and version/migration identifiers.

## 11. User Interaction Flow

1. **Landing (`/`)**: static links navigate to `/theatres` or the featured auditorium. URL changes normally; no user state exists.
2. **Theatres (`/theatres`)**: user opens `/theatres/[theatreSlug]`. Invalid slug renders not-found.
3. **Venue detail**: auditorium card/link opens the nested route. AppShell removes global chrome.
4. **Seat map**: `CinemaSimulator` initializes the store for the auditorium and preloads the 3D chunk during idle. If `?seat=` is valid/available, it restores preview; otherwise it sanitizes the URL.
5. **Seat selection**: tapping a seat stages it (`selectSeat`): the orange badge and amber sightline appear and the bottom sheet shows "Row K, Seat 12 / 18.5 m from the screen". **Experience POV** calls `previewSeat`, pushes `?seat=ID`, transitions map → preview, and the camera completes the store phase. Deep links and compare-B selection still enter immediately.
6. **POV ("{seat} Perspective")**: the collapsed HUD shows Distance / Vertical Angle / Position plus Rotate Camera, A/B Compare and Share View; swipe up for score, metrics, seat stepper, geometry details and reset. Free look, reset, details, share, comparison and map-return controls remain. URL does not change for free look or sheet state.
7. **Compare**: action goes back to map with A retained; B selection opens comparison. Switching A/B changes camera but not URL.
8. **Back/Escape**: History Back or local control starts exit; the map reappears after transition and seat focus is restored. Browser Back from a deep link also returns to the route's map state because simulator seeds a base history entry.

A refresh with `?seat=ID` restores the single-seat preview. A refresh while comparing preserves only the currently encoded primary seat and loses B/store mode. Map zoom, details, metrics expansion, and camera orientation are ephemeral. Share failure has no visible feedback. There are no async data errors or offline states; WebGL failure retains metric UI via the error boundary.

Dead ends/nonfunctional controls were not found in the canonical simulator by source inspection. The `/compare` page itself explains and links; it does not accept seat input directly, which may surprise users expecting a standalone tool.

## 12. Performance and Optimization

### Code-level observations

- 3D is dynamically imported with `ssr:false` and proactively warmed during idle (`pov-preview-canvas.tsx:9-20`, `cinema-simulator.tsx:74-94`).
- `frameloop="demand"`, capped DPR, disabled shadows, procedural assets, and instanced seat submeshes reduce continuous GPU/render cost.
- Geometry and projection resources are memoized/disposed; no network textures/models exist.
- All 670 dataset seats are static server data, but only one auditorium renders at a time.
- Camera uses refs and invalidation rather than React state per animation frame.
- The animated texture's 100ms interval and missing `active` use are avoidable background work.
- Seat recommendation repeatedly recalculates the current best inside `reduce` (`geometry.ts:325-335`), approximately doubling work rather than caching scores; negligible at current scale.
- `Aisles` and seat instance matrices are rebuilt when auditorium changes, not every ordinary frame.

The production output contained 1,762,911 bytes of uncompressed `.next/static/chunks/*.js` across all chunks; the largest generated chunk was 938,782 bytes. This is **not** a route transfer-size or compressed initial-bundle measurement and must not be reported as one. Next's build output did not provide per-route client sizes. `.next` disk usage (684MB during audit) includes build/cache artifacts and is likewise not a user download size.

Saved `visual-qa/final/results/capture-results.json` reports very poor/incomplete rAF samples (for example four frames for a transition and p95 up to 1,916.5ms), but the artifacts are not tied to a commit and conflict with the failed saved interaction run. Treat them as diagnostic history, not valid benchmarks. No CPU/GPU memory profile, Lighthouse run, network trace, or representative mobile-device measurement exists.

## 13. Accessibility and Cross-Device Support

### Implemented

- Semantic links/buttons/headings, descriptive seat labels, `aria-pressed`, native disabled seats, grouped row labels, labelled canvas and zoom region.
- Visible global focus outline; skip link on non-auditorium pages.
- Preview dialog role/label, initial close-button focus, Tab containment, Escape close, body scroll lock, trigger focus restoration (`cinema-simulator.tsx:215-256`).
- Keyboard arrow free-look and reset.
- CSS and Framer reduced-motion support.
- WebGL error fallback retains nonvisual metrics.
- Responsive mobile/desktop structures and viewport-safe units.

### Gaps/risks

- ~~Auto-fitted seat buttons can be much smaller than 44×44 CSS px~~ — fixed 2026-12-09 with ≥44px hit boxes and nearest-seat resolution.
- Dense seat grids require many Tab presses; no roving tabindex or row/seat keyboard navigation.
- Free-look has no spoken orientation state and canvas content cannot be understood by a screen reader; metrics are the alternative, not a complete scene description.
- Details overlay is visually modal but lacks `role="dialog"`, focus trap, Escape-specific close and focus return.
- Faint text `#6e746f` on `#080909` should be contrast-measured; no automated axe/contrast test exists.
- Browser compatibility is unverified beyond existing headless Chromium artifacts. Safari/iOS WebGL, Firefox, Android GPU limits, keyboard-only desktop, screen readers and TV remotes have no recorded tests.
- PWA manifest locks portrait orientation, which is not necessarily desirable on tablets.

## 14. Security, Privacy, and Legal Considerations

| Area | Evidence-based finding | Severity |
|---|---|---|
| Authentication/authorization | None exists and no protected data/action exists | Informational |
| Secrets/env | Only public `NEXT_PUBLIC_SITE_URL` is read; no secrets found in inspected source | Low |
| APIs/input | No API routes. The seat query is normalized and matched to a known available seat before use; React escapes displayed strings | Low |
| XSS | No `dangerouslySetInnerHTML`, user HTML, eval, or remote content found | Low based on current scope |
| Browser capabilities | Share/clipboard are user-triggered; errors swallowed; no data sent to app servers | Low |
| CSP/security headers | No explicit CSP, Permissions-Policy, or security header configuration | Potential medium before production |
| Dependencies | Lockfile present; vulnerability audit not run, so risk is unverified | UNVERIFIED |
| Privacy | No accounts, tracking, analytics, cookies, storage, or telemetry in source | Low |
| Data ownership/provenance | Named venues are paired with unsourced demo claims; no per-dataset license | High product/legal risk |
| Projection/content | Procedural original-looking graphic, no third-party movie asset | Low |
| Scraping | No scraper or external API workflow found | None currently |
| Contributions | Not implemented; future UGC would need terms, moderation, ownership, abuse and privacy handling | Future risk |

The repository is MIT-licensed (`LICENSE`), but that license covers project material and does not prove permission or accuracy for venue names/facts. Prominent demo labels and a publication policy are necessary before public trust claims. No security vulnerability is asserted solely from absence of headers; production hosting requirements are unknown.

## 15. Testing and Code Quality

### Existing automated coverage

- `src/lib/geometry.test.ts`: six tests for metre row/eye calculations, physical camera pose, flat/off-centre/vertical angles, and curved edges.
- `src/lib/seat-url.test.ts`: three tests for read/normalize, query/hash preservation, and seat removal.
- `src/store/seat-selection.test.ts`: four tests covering deterministic lifecycle, rapid seat changes, A/B selection/switching, and return preservation. Together the three files declare 13 `test()` cases; Node's invocation reports the three files as three passing top-level subtests.
- Playwright scripts generate screenshots/video and interaction results, but are not `*.spec` tests, not invoked by `npm test`, and not wired to CI.

Missing coverage: React component tests, route tests, accessibility/axe tests, visual diff thresholds, actual WebGL camera pixel assertions, geometry property tests, dataset integrity edge cases, mobile GPU/device tests, performance budgets, and supported-browser E2E.

### Commands executed on 2026-11-11

| Command | Result |
|---|---|
| `npm ls --depth=0` | PASS; no missing top-level dependency reported |
| `npm run typecheck` | PASS |
| `npm test` | PASS; 3 file-level subtests, 13 declared `test()` cases in source, 0 failures |
| `npm run lint` | PASS |
| `npm run build` | PASS; Next 16.4.6 Turbopack, 16 static pages generated |
| attempted local production Playwright smoke | INCONCLUSIVE; Chromium initially failed restricted sandbox startup; approved retry completed without captured output, and the short-lived server was unavailable for subsequent curl |

The build proves compilation/type/SSG success, not end-user correctness. No packages were installed and no source/configuration was changed during this audit.

The saved `visual-qa/final/results/interaction-results.json` has four failed checks and repeated HMR WebSocket errors pointing to port 3000 although its scripts default to 3100. It is stale or misconfigured evidence. Conversely, `capture-results.json` records screenshots and no console errors. Neither should supersede current source/native checks.

## 16. Git History and Implementation Timeline

**Update 2026-12-09:** the local copy had no `.git` directory, so the repository was re-initialised: `main` starts with "chore: baseline of current Cinema POV working tree (2026-11-12 state)" and is published as `Prasad-Exe1/cinema-pov`. Work continues on stacked branches `feat/ui-parity` → `feat/cinematic-pov` → `feat/screen-content`, each with its own PR. The history below describes the 2026-11-11 audit state.

- Branch: `main`.
- HEAD/latest commit: `ff463a58eed2632433e8e6a3855f780b6292367b` — `Initial commit from Create Next App`.
- That is the only commit. It contains the generic scaffold, not the current product.
- Nearly the complete Cinema POV implementation is uncommitted/untracked. Tracked modifications include README/config/package files, root app files and icon changes; routes, components, data, tests, visual QA, reports and reference copy are untracked.
- `git diff --stat` can only see tracked deltas: 14 files, 1,343 insertions and 117 deletions. It omits the much larger untracked application.
- Reference `(copy 2).zip` is dated 2026-11-10 internally. Its `AuditoriumExperience` mounts a booking-style component, whereas current active source mounts `CinemaSimulator`. Current code also adds tests, seat URL support and transition/interaction polish absent from that snapshot.

Because no meaningful implementation commits exist, architectural motives and a reliable milestone timeline cannot be reconstructed from Git. Prior V2 reports and file timestamps suggest iterative visual/transition work, but they are not durable version history and should not be presented as authored decisions. Preserve the working tree; do not reset to HEAD.

## 17. Known Issues and Technical Debt

### Confirmed issues

| ID | Severity | Problem | Evidence | Impact | Recommended fix |
|---|---|---|---|---|---|
| CP-001 | CRITICAL | No verified geometry or provenance | All records demo; statuses only estimated/concept in `seed.ts` | Core output may not resemble named venues | Define provenance schema and verify one auditorium end-to-end |
| CP-002 | MEDIUM (was HIGH) | **PARTLY RESOLVED 2026-12-09.** `npm run qa` (`visual-qa/run-qa.mjs`) starts `next start` on :3100 and runs interaction, final-design, transition, capture and parity scripts against the current build; locators updated ("Experience POV", "{seat} Perspective", `section[aria-label="Seat map"]`). Results JSON is regenerated per run | Still plain scripts, not a Playwright test runner, and not wired to CI | Convert to `@playwright/test` specs with `webServer` config and run in CI |
| CP-003 | — | **RESOLVED 2026-12-09.** Seat dots stay small but every enabled seat has a ≥44px invisible `::after` hit box; dots paint above neighbouring hit boxes and overlapping boxes resolve to the nearest seat centre (`seat-map.tsx` `resolveNearestSeat`) | — | Roving tabindex for dense maps is still open (section 13) |
| CP-004 | — | **RESOLVED (verified 2026-12-09).** `PovScene` consumes `active`; the projection texture interval stops while the map is shown (`pov-scene.tsx` `ProjectionScreen`) | — | Broader quality gating is part of feat/cinematic-pov |
| CP-005 | MEDIUM | About/roadmap copy contradicts current implementation | Curvature/share/camera statements vs code | Misleads users and engineers | Update docs from tested behavior |
| CP-006 | MEDIUM | Details overlay lacks modal accessibility | `DetailsPanel` at `cinema-simulator.tsx:694-714` | Keyboard/focus context can escape | Add dialog semantics, trap, Escape and restoration |
| CP-007 | MEDIUM | Uniform geometry cannot represent real rooms | Schema stores only row index and `xM` | Accuracy ceiling; no obstruction/sightline modeling | Add normalized per-row/per-seat coordinates and obstacles |
| CP-008 | MEDIUM | Aisle mesh inference may invent aisles for tapered rows | Global unique-x gap logic in `pov-scene.tsx:340-358` | 3D room can diverge from 2D blocks | Build aisles from explicit aisle/cross-aisle geometry |
| CP-009 | MEDIUM | Compare state is not shareable/persistent | Only one `seat` URL parameter | Refresh/back can lose B and mode | Encode validated A/B parameters or documented state |
| CP-010 | MEDIUM | Many source files and the entire product are outside Git history | `git status` and single scaffold commit | Loss/review/rollback risk | Commit coherent current baseline after owner review |
| CP-011 | LOW | Share failures give no feedback | caught/optional calls at `cinema-simulator.tsx:266-277` | User cannot know whether URL copied | Add accessible success/failure status |
| CP-012 | LOW | Dead modules increase ambiguity | Unused specs, hooks, empty/skeleton components | Maintenance noise | Remove or deliberately integrate after baseline commit |
| CP-013 | LOW | Recommended-seat reduction recalculates best score | `geometry.ts:331-334` | Avoidable CPU for larger maps | Precompute scores in one pass |

### Potential risks requiring validation

- Faint text contrast, iOS Safari WebGL, Android low-end GPU memory, free-look usability, and transition smoothness need measurement; source inspection alone cannot label them broken.
- Explicit security headers may be supplied by an eventual host; repository absence is not proof of deployed absence.
- Saved visual performance numbers are too inconsistent for a confirmed performance defect.

## 18. Feature Completeness Matrix

| Desired capability | Status | Evidence/current behavior |
|---|---|---|
| Theatre discovery | COMPLETE | Four static Hyderabad theatre cards/routes |
| Auditorium discovery | COMPLETE | One auditorium per venue, statically generated |
| Seat-map visualization | COMPLETE | Categories, aisles, availability, fit/zoom/pan |
| Seat selection | COMPLETE | Accessible buttons and deterministic state |
| 3D POV rendering | COMPLETE | Procedural R3F room and fallback |
| Accurate camera placement | PARTIAL | Correct within model; model inputs are synthetic/uniform |
| Viewing metrics | COMPLETE/PARTIAL accuracy | Edge-bearing math plus unvalidated score heuristic |
| Seat comparison | COMPLETE | In-experience A/B panel and camera switches |
| Geometry confidence labels | COMPLETE UI / PARTIAL data | Status shown; no field-level evidence and zero verified records |
| Responsive design | COMPLETE at code level | Mobile bottom sheet, desktop side panel, adaptive map |
| Mobile interactions | PARTIAL | Pan/pinch/sheet work; seat hit targets too small |
| Desktop interactions | COMPLETE at code level | Keyboard/free-look/side panel |
| TV support | MISSING | No remote or ten-foot UI |
| Data contribution workflow | MISSING | No UI/API/model/moderation |
| Theatre data persistence | MISSING | Bundled TypeScript only |
| Optional login | MISSING | No identity layer |
| Accessibility | PARTIAL | Strong preview focus/labels/reduced motion; size/details gaps |
| Offline/PWA | PLACEHOLDER | Manifest/icons only |
| Shareable single seat | COMPLETE | Validated query + Share/clipboard |
| Shareable comparison | MISSING | B/mode not in URL |
| Booking/pricing/live availability | OUT OF SCOPE | Intentionally absent; unavailable states are demo |

## 19. Prioritized Development Roadmap

### P0: Critical fixes

**P0.1 — Make the working product recoverable and testable.** Objective: owner-review and commit the canonical current implementation, excluding generated/reference artifacts as appropriate. Reason: one scaffold commit does not protect the product. Dependencies: decide whether `(copy 2)` and 26MB QA media belong in Git/LFS. Likely files: `.gitignore`, all current source/tests/docs. Acceptance: clean intentional status, reproducible clone, passing native checks. Tests: fresh install, typecheck, test, lint, build.

**P0.2 — Establish a trustworthy browser suite.** Objective: convert interaction scripts into Playwright specs with web-server lifecycle and no port ambiguity. Files: `visual-qa/*.mjs`, new Playwright config/tests, `package.json`. Acceptance: valid/invalid deep links, map↔POV, reduced motion, compare, focus/Escape and WebGL fallback pass in CI; artifacts attach on failure. Testing: Chromium mobile/desktop first, then Firefox/WebKit where WebGL permits.

**P0.3 — Fix minimum interactive seat targets.** Objective: preserve dense geometry while making each seat reliably selectable. Files: seat map components/CSS. Acceptance: visual layout remains faithful, hit regions are at least 44px or an equivalent accessible selection method exists at all fitted zooms; no overlapping wrong-seat targets. Testing: 320/390px touch and keyboard regression.

### P1: Core MVP completion

**P1.1 — Introduce provenance-first geometry v2.** Objective: model source, method, license, verifier, uncertainty and revision alongside normalized coordinates. Dependencies: agree publication policy. Files: `types/cinema.ts`, data builders/seed, details/confidence UI. Acceptance: schemas reject missing provenance for `verified`; old demo data explicitly migrates as concept/estimated. Tests: schema/integrity/migration fixtures.

**P1.2 — Verify one real auditorium.** Objective: collect lawful measurements and replace one demo layout. Dependencies: venue/source access and P1.1. Files: dataset and possibly normalizer. Acceptance: every displayed dimension traceable; seat numbering/layout checked; confidence visible. Tests: coordinate snapshots, sampled physical calculations, human review.

**P1.3 — Close remaining modal/share accessibility gaps.** Objective: accessible details dialog, status feedback, map keyboard efficiency. Files: `cinema-simulator.tsx`, seat map. Acceptance: focus and announcements meet documented workflow; automated axe plus manual keyboard/screen-reader checks.

### P2: Accuracy and experience improvements

**P2.1 — Normalize row/seat world geometry.** Support row-specific `z/y`, seat yaw, cross aisles, voids and arbitrary blocks while retaining backward adapter. Files: schema, builder, geometry, map, scene. Acceptance: both renderers consume one normalized geometry; no inferred false aisles. Tests: irregular-layout fixtures and visual snapshots.

**P2.2 — Add screen transforms and sightline/occlusion modeling.** Model tilt, active image area, rails/columns/balconies and viewer clearance. Acceptance: metrics distinguish geometric view angle from blocked view and expose uncertainty. Tests: analytic fixtures and known drawings.

**P2.3 — Profile and gate 3D activity.** Use `active`, adaptive quality, texture cadence and device testing. Acceptance: no animation timer when hidden/reduced/data-saver; defined frame/memory budgets on representative devices. Tests: performance trace and lifecycle assertions.

**P2.4 — Stabilize transition regression coverage.** Test map-screen bridge timing and reverse transition visually at reduced/normal motion without changing free-look semantics. Acceptance: no blank/delayed frame; focus and history complete at phase boundary. Tests: video-frame/screenshot checkpoints.

### P3: Community and scalability

**P3.1 — Persistent versioned catalogue.** Add a backend only after schemas/provenance are stable. Acceptance: immutable revisions, moderation status, migrations, read caching and rollback. Security/API tests required.

**P3.2 — Contribution and moderation workflow.** Submission forms, evidence attachments, licensing consent, validation, reviewer diff and abuse controls. Dependencies: persistence/identity policy. Acceptance: unreviewed data never appears as verified.

**P3.3 — Optional identity.** Add login for contributors/saved comparisons, not basic viewing. Acceptance: anonymous simulator remains fully usable; privacy/security review and deletion/export behavior documented.

**P3.4 — Expand geography and device reach.** City/district entities, search/filter, more venues, optional offline catalogue and TV navigation after core accuracy is proven.

## 20. Recommended Next Engineering Task

**Build the provenance-first geometry-v2 schema and migrate the four demo records without changing rendering behavior.**

It is the highest-value next task because the product already renders and transitions convincingly, while its decisive limitation is that every output is based on unsourced demo geometry. Browser tests are operationally urgent, but accuracy cannot progress until the data contract can record what was measured, by whom, how, under what license, with what uncertainty and revision.

Implementation approach:

1. Add `GeometrySource`, `FieldConfidence`/uncertainty and dataset revision schemas to `src/types/cinema.ts`.
2. Introduce optional normalized row/seat coordinates in a backward-compatible form; keep current uniform room fields during migration.
3. Add cross-record checks for unique IDs/slugs, date format, row/seat consistency and room bounds.
4. Migrate `src/data/seed.ts` records as explicitly demo-derived sources—do not promote them to verified.
5. Surface method/source/license/update/uncertainty in `GeometryConfidenceBadge`, `DetailsPanel`, auditorium cards and About copy.
6. Add schema/integrity tests before collecting a real venue record.

Expected result: render output remains the same, but the project can safely accept verified data without ambiguous prose or a future schema rewrite. Verify with fixture rejection/acceptance tests, existing geometry/store/URL tests, typecheck, lint, build, and a rendered comparison confirming no visual regression.

## 21. How to Run the Project

### Prerequisites

- Node.js `>=20.9.0` (from installed Next package); audit host used 24.22.2.
- npm; lockfile v3. Use the lockfile rather than substituting package managers without review.
- A WebGL-capable browser for POV. Headless visual scripts require Playwright Chromium already installed or `npx playwright install chromium` (network/download may be needed).

### Commands

```bash
npm install             # or npm ci for an exact clean install
npm run dev             # development server, normally http://localhost:3000
npm run typecheck
npm test
npm run lint
npm run build
npm run start           # production server after build
```

Installation was not rerun during audit because dependencies were present. Typecheck, test, lint, and build were verified. `npm run dev`/long-running production serving were not fully revalidated as user flows in this audit.

Only `NEXT_PUBLIC_SITE_URL` is referenced. It controls metadata base and defaults to `http://localhost:3000`; it is public and not a secret. No `.env` file is required for core operation.

Useful routes:

- `/`
- `/theatres`
- `/theatres/amb-cinemas-gachibowli`
- `/theatres/amb-cinemas-gachibowli/screen-1-dolby`
- same auditorium with `?seat=G10`
- `/compare`
- `/about`

Common issues: WebGL/SwiftShader may be unavailable in restricted containers; the 3D boundary then shows fallback. Visual scripts default to port 3100, while ordinary dev defaults to 3000—set `CINEMA_POV_BASE_URL` consistently. Do not include `(copy 2)` in active imports; it is excluded and represents a different UI generation.

## 22. Decision Log

| Decision | Repository evidence | Documented rationale | Trade-offs/future implication |
|---|---|---|---|
| Next App Router + SSG discovery | route tree and `generateStaticParams` | No project-specific rationale recorded | Fast/simple static catalogue; rebuild required for seed changes |
| Client island for auditorium | `AuditoriumExperience` → `CinemaSimulator` | Interaction/WebGL require client runtime | Keeps discovery light; simulator bundle remains substantial |
| TypeScript seed + Zod | types/data modules | README emphasizes validated deterministic demo | Safe prototype, no persistence/contribution path |
| One shared geometry engine | metrics/camera imports | Source comments call it single source of truth | Strong consistency; schema limitations affect everything |
| Forward-facing side-seat camera | `target: [seat.xM,...]` and test | Comment explicitly preserves off-axis position | More physically honest than auto-centering; may surprise users |
| Procedural neutral scene | no model assets; scene code | Product vision/README | Small asset surface and parametric control; limited realism |
| Instanced seats/demand frames | `pov-scene.tsx` | Performance intent evident, rationale not historically recorded | Good scaling; lifecycle gating still incomplete |
| Zustand phase state | `seat-selection.ts` | Rationale unknown | Testable transitions; UI timers/history remain split across component/store |
| URL stores one active seat | `seat-url.ts` and simulator | Share/back behavior evident | Simple deep links; comparison not persistent |
| Shared-layout screen bridge | `layoutId="cinema-screen-spatial"` | Prior reports emphasize continuity | Convincing UI continuity; exit is not reverse camera motion |
| Hide global chrome in simulator | `AppShell` | Immersive intent evident | More canvas space; local controls must carry all navigation/accessibility |
| Confidence tiers | schemas/badges/About | Trust model is documented | Too coarse without sources/uncertainty |
| Manifest without service worker | `manifest.ts`, icons | Rationale unknown | Install metadata only; not offline PWA |
| Keep copy-2 reference outside TS | `tsconfig.json` exclusion | It is a comparison/reference implementation | Useful visual reference but high confusion/repository weight |

## 23. Master Context for the Next AI Engineer

You are working on a static, geometry-led cinema seat-view prototype—not a booking app. The canonical active experience is `src/components/auditorium/cinema-simulator.tsx`, mounted through `auditorium-experience.tsx`. Ignore the booking-style source inside `(copy 2)/` unless explicitly asked to compare historical transitions; it is not compiled.

What works: all public routes build statically; four demo venues and 670 seats render; map selection opens a real seat-positioned Three.js camera; metrics, free look, URL restore/share, Back/Escape, reduced motion and A/B comparison are implemented. Native typecheck/test/lint/build all pass as of this audit.

Understand these files first:

1. `src/types/cinema.ts` — domain contract.
2. `src/data/seat-layout.ts` and `seed.ts` — how synthetic physical coordinates arise.
3. `src/lib/geometry.ts` — formulas and camera source of truth.
4. `src/store/seat-selection.ts` — phase semantics.
5. `src/components/auditorium/cinema-simulator.tsx` — history/focus/transitions/composition.
6. `src/components/preview/pov-scene.tsx` — physical renderer/camera/free look.
7. `src/components/seat-map/*` — accessible 2D representation.

Preserve metre units, explicit geometry confidence, camera/metric shared helpers, neutral materials, no-booking scope, reduced motion, focus restoration, and the distinction between unavailable demo seats and live inventory. Do not add a visually plausible hardcoded camera offset that bypasses `getCameraPose`. Do not auto-aim side seats at screen centre without a deliberate product/model change. Do not call named-venue geometry accurate or verified. Do not import from `(copy 2)` into active code. Do not trust the saved interaction JSON as current pass evidence.

Avoid changing transition animation and free-look controls together: they are separate concerns. The current user-facing continuity uses shared layout/UI transforms; POV free look only changes orientation after arrival. If asked to change one, protect the other with focused tests.

Build next: a provenance/version/uncertainty data contract, then one verified auditorium. Assumptions requiring external validation are all physical dimensions, venue format labels, venue naming permission/data license, scoring comfort thresholds, mobile performance, contrast, and cross-browser WebGL behavior.

## 24. Quick Reference

| Item | Reference |
|---|---|
| Install/dev | `npm install`; `npm run dev` |
| Quality | `npm run typecheck`; `npm test`; `npm run lint`; `npm run build` |
| Runtime | Node >=20.9.0; audit used 24.22.2 |
| Primary route | `/theatres/[theatreSlug]/[auditoriumSlug]` |
| Active orchestrator | `src/components/auditorium/cinema-simulator.tsx` |
| 2D map | `src/components/seat-map/seat-map.tsx` and siblings |
| 3D scene | `src/components/preview/pov-scene.tsx` |
| Dynamic loader/fallback | `src/components/preview/pov-preview-canvas.tsx` |
| State store | `useSeatSelection`; phases in `src/store/seat-selection.ts` |
| Main types | `Theatre`, `Auditorium`, `SeatMap`, `Seat`, `ScreenSpec`, `RoomGeometry`, `PreviewMetrics`, `CameraPose` |
| Geometry | `deriveSeatMetrics`, `getCameraPose`, `getScreenEdgePoints`, `getRowDistanceM`, `getEyeHeightM`, `getRoomBounds` |
| Data | `src/data/seed.ts`; 4 theatres, 4 auditoriums, 670 demo seats |
| Config | `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs` |
| Public env | `NEXT_PUBLIC_SITE_URL` only |
| Backend/auth | None |
| Known blockers | No verified/provenanced data; unreliable saved E2E evidence; undersized seat targets; almost all work uncommitted |
| Next priority | Provenance-first geometry v2, then verify one real auditorium |
| Commit context | `main` at `ff463a58eed2632433e8e6a3855f780b6292367b`; product lives mainly in working tree |

### Audit limitations

No secrets were printed or copied. No external websites, venue sources, physical auditoriums, dependency vulnerability service, real mobile device, Safari/Firefox, screen reader, or deployed environment was inspected. A fresh headless browser smoke run was inconclusive because of the execution sandbox/server lifecycle; existing media were inspected as repository artifacts but not regenerated. Claims above are therefore explicitly divided between verified code/build behavior, saved historical artifacts, and items needing external/runtime validation.
