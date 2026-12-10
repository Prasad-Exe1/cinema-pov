# Cinema POV: everything done, from the master prompt to UI v3.1

This is a complete record of the work done on Cinema POV in this engagement. It runs from the first instruction ("Cinema POV Claude Code Master Prompt.md, run this for everything and do it properly") to the UI v3.1 rebuild and PR #3. It covers what was asked, what was built, every spec value used, the decisions and the reasons for them, the bugs found and fixed, what was verified and how, and what is still open.

Dates: work ran on 2026-12-09 and 2026-12-10. Repo: https://github.com/Prasad-Exe1/cinema-pov (public).

---

## 0. Contents

1. Timeline at a glance
2. Standing rules followed throughout
3. Prompt 0: GitHub setup and baseline
4. Prompt A: UI parity (`feat/ui-parity`, PR #1)
5. Prompt B: cinematic POV and quality tiers (`feat/cinematic-pov`, PR #2)
6. Vercel hosting (24/7 site)
7. UI v3.1 rebuild (`feat/ui-v3`, PR #3)
   - 7.1 What the v3.1 prompt asked for
   - 7.2 Branch setup and porting
   - 7.3 Step 0: measuring the reference
   - 7.4 Design tokens and primitives (`globals.css`)
   - 7.5 App shell and layout
   - 7.6 Screen 1: landing
   - 7.7 Screen 2: seat map
   - 7.8 Screen 3: POV HUD
   - 7.9 3D room and screen picture
   - 7.10 Audience and media plumbing
   - 7.11 Dead code removal and secondary page sweep
   - 7.12 Verify loop: `qa:v3`, parity iterations 1–4
   - 7.13 Older QA scripts
   - 7.14 Small-phone bug found and fixed
   - 7.15 Master context updates
   - 7.16 Commits, push, Vercel, PR
8. Remaining differences from the reference (honest list)
9. Files: added, changed, deleted
10. Process problems and how they were corrected
11. How to run, test and view
12. What is still open

---

## 1. Timeline at a glance

| # | Step | Branch / place | Result |
|---|---|---|---|
| 1 | Prompt 0: GitHub auth, baseline commit, repo creation | `main` | `e6fd6c0` "chore: baseline of current Cinema POV working tree (2026-11-12 state)", 78 files, 16,685 lines |
| 2 | Prompt A: UI parity with `CinemaPOV Ref.jpg` | `feat/ui-parity` → PR #1 (base `main`) | 11 commits, open, not merged |
| 3 | Prompt B: cinematic POV layer + quality tiers | `feat/cinematic-pov` → PR #2 (base `feat/ui-parity`) | 8 commits on top of A, open, not merged |
| 4 | User feedback: "you are getting stuck", "the image for reference is exactly how I need the UI" | n/a | Switched to background jobs; reference treated as the exact target |
| 5 | User: "make a vercel site … hosted 24/7" | Vercel project `cinema-pov` | Production + "latest branch" domains live |
| 6 | UI v3.1 rebuild prompt (also saved as `Cinema POV UI v3.1 Rebuild Prompt.md`) | `feat/ui-v3` → PR #3 (base `main`) | 10 commits, 85 files changed, +4,037 / −2,357 lines |
| 7 | User: "leave quality check I can view it" | n/a | Stopped the long QA suite, pushed, opened PR #3 |
| 8 | This document | `AFTER_V3.md` | n/a |

Prompt C (screen content, geometry v2, room view, offline PWA, `feat/screen-content`) has **not** started.

---

## 2. Standing rules followed throughout

These came from the master prompt, the v3.1 prompt and the user's feedback, and were applied to every step:

- Never print tokens or credentials.
- Never push to `main` after the baseline. One branch per phase.
- Never merge a PR. Never delete branches. Never force-push.
- Before every push, `npm run typecheck && npm test && npm run lint` must pass; otherwise don't push.
- Small Conventional Commit messages ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- PR bodies end with "🤖 Generated with [Claude Code](https://claude.com/claude-code)".
- Don't commit secrets: `.vercel/` is gitignored.
- Hard product rules:
  - No booking, pricing, inventory, auth or backend.
  - Never mark an auditorium "verified".
  - Never rename anything to "IMAX".
- Protected and unchanged in every phase:
  - `src/lib/geometry.ts`, including the formulas and the `getCameraPose` invariant
  - `src/store/seat-selection.ts`
  - `src/lib/seat-url.ts`
  - `src/data/*`
  - `src/types/*`
  - the existing tests
  - the stack: Next.js 16.4.6 App Router, React 19.3, TypeScript, Tailwind 4, R3F 9.8 / Three 0.187, Framer Motion, Zustand, Zod, lucide-react
- No new heavy dependencies were added in any phase.
- From user feedback: no long blocking waits. Long jobs run in the background, and the user reviews visually on Vercel.

---

## 3. Prompt 0: GitHub setup and baseline

What Prompt 0 asked for: only git and GitHub work, with no app code changes:

1. check `gh` auth and the `repo` scope;
2. set the git identity locally;
3. add the `.gitignore` lines;
4. make the baseline commit;
5. create the repo on the logged-in account;
6. set topics;
7. report.

What happened:
- `gh` was authenticated, with `repo` scope. The account in use is **Prasad-Exe1**.
- **Repo location quirk.** The app's files were in `Old Files for Ref/`, a local-only snapshot with no `.git`. They were copied to the root of `/home/fat/Documents/CinemaPOV`, and the repo was re-initialised. The prompt mentions commit `ff463a5` ("Initial commit from Create Next App"), but it did not exist in this snapshot, so the baseline is a fresh root commit. `Old Files for Ref/` and the master prompt `.md` stay local and gitignored. `tsconfig` and `eslint` were later told to ignore `Old Files for Ref/` (commit `e334c05`).
- **.gitignore additions:**
  ```
  visual-qa/**/*.png
  visual-qa/**/*.webm
  visual-qa/**/*.mp4
  !visual-qa/parity/
  !visual-qa/parity/**
  ```
- Branch `main`. Baseline commit `e6fd6c0` "chore: baseline of current Cinema POV working tree (2026-11-12 state)": 78 files, +16,685 lines.
- Repo created: `Prasad-Exe1/cinema-pov` (public). Description: "Mobile-first PWA that lets you preview the 3D view from any cinema seat. Viewing aid only: no booking, pricing or live inventory." Topics: nextjs, threejs, react-three-fiber, pwa, cinema. The existing MIT LICENSE was kept.

---

## 4. Prompt A: UI parity (`feat/ui-parity`, PR #1)

**Goal.** Bring the mobile UI back to the `CinemaPOV Ref.jpg` design. This reversed the 2026-11-12 divergence: mint accent, "View seat", "View from …".

**PR.** #1 "feat: UI parity with CinemaPOV Ref.jpg (map, POV HUD, discover)", `feat/ui-parity` → `main`. Open.

**Commits (oldest first):**

| Hash | Message |
|---|---|
| e334c05 | chore: exclude local reference folder from tsc and eslint |
| a02af46 | chore(design): sample reference colours with a PIL script |
| efcd985 | style(tokens): sampled seat, amber and CTA tokens; glass modifier; orange accent replaces mint |
| 19c1f93 | feat(seat-map): dot seats, orange label badge, amber sightline, 44px hit areas with nearest-seat resolver |
| fc82b6e | feat(hud): position, signed vertical angle and short-name helpers with tests |
| 687fddf | feat(pov): reference HUD (glass back, {seat} Perspective, metrics strip, glass actions, venue footer) and Experience POV map sheet |
| 86791d7 | feat(discover): centred hero, glass search, amber Estimated Geometry pills; orange replaces mint across UI and 3D marker |
| 840fb91 | fix(ui): dots above hit boxes, badge immune to hover, reference arc/search/CTA tuning, orange selected chair in 3D |
| f330c16 | fix(map): render fixed action sheet outside transformed wrapper; desktop seat stepper |
| 4ffc54b | docs(context): UI parity update (sections 2, 7, 9, 11, 16; CP-002/003/004) |
| 519aa8b | test(visual-qa): Experience POV / Perspective locators, section-based map wait, qa runner on :3100, parity captures |

**What changed:**
- **Sampled colours.** `scripts/sample-reference-colors.py` (PIL) writes `scripts/reference-colors.json`. New tokens:
  - `--color-seat-selected #f06f2c`, `--color-seat-available #3c4b4d`, `--color-seat-recliner #433327`, `--color-seat-accessible #817e9a`
  - amber pill `#ce8c54` on `#402913`
  - sightline `#df9a62`
  - CTA gradient stops

  Orange replaced mint everywhere, including the 3D marker and the selected chair.
- **Copy.** "Experience POV" (lucide camera icon), "{seat} Perspective", "Swap seats to compare".
- **2D map.**
  - Seats became round dots. The selected seat became an orange rounded-square badge with its label: about 1.8× the dot, with a glow and the seat-pop animation.
  - An amber SVG sightline runs from the screen-arc centre to the seat. Its endpoints come from DOM rects in a layout effect that re-runs on selection, zoom, scroll and resize. It is drawn with `stroke-dashoffset` over 500 ms, is static under reduced motion, and is `aria-hidden` with no pointer events.
- **Touch targets (CP-003).** Every enabled seat got an invisible `::after` hit box of at least 44 px. Visible dots paint above neighbouring hit boxes. A nearest-seat resolver on the rows container re-targets clicks where hit boxes overlap. Keyboard activation is unchanged.
- **Map sheet.**
  - Contents: drag handle, "Row K, Seat 12", "18.5 m from the screen", a silver `.metal-action` "Experience POV" button with a camera icon, and "Swap seats to compare".
  - Fixed a bug: the sheet now renders outside the transformed map wrapper. Before, it was clipped at the bottom.
- **POV HUD:**
  - glass circular back button and a centred "{seat} Perspective" title;
  - glass strip: Distance "18.5m", Vertical Angle (signed pitch, "+12°"), Position ("Center" when the angle is 3° or less, otherwise "Left/Right N°", with the side from `seat.xM` vs `seatMap.centerlineM`);
  - three glass buttons: Rotate Camera (recentres, focuses the canvas, shows a drag hint), A/B Compare, Share View;
  - footer "{short name} · Hyderabad";
  - an A/B switch in compare mode;
  - swipe-up for full details.

  The helpers are in `src/lib/hud-metrics.ts`, with 5 unit tests.
- **Landing.**
  - Centred hero and the search placeholder "Search Hyderabad theatres… (e.g. Prasads)".
  - Metallic search field and name-first cards.
  - Pills: amber "Estimated Geometry" or neutral "Concept Geometry". The `/theatres` cards use the same pill.
- **Glass.** A `.glass` modifier: blur(20px) saturate(1.2), a .07→.02 white fill, a 1px top highlight and a deep shadow.
- **Desktop.** `DesktopPreviewPanel` restyled to match, with a seat stepper.
- **QA.**
  - `visual-qa/qa-helpers.mjs`, `visual-qa/parity.mjs` and `npm run qa` (`visual-qa/run-qa.mjs` starts `next start` on :3100).
  - The scripts look for "Experience POV" and "{seat} Perspective", and use `section[aria-label="Seat map"]`.
- **Docs.** `PROJECT_MASTER_CONTEXT.md` sections 2, 7, 9, 11, 13 and 16 and CP-002/003/004.

**Checks at PR #1:**
- typecheck, test (19 tests), lint and build;
- `npm run qa`: interaction, final-design (7 viewports, no overflow), transition, capture (390×844 + 1440×900) and parity, with no console errors.

**Known gaps listed in PR #1:**
- Map shape follows the real tapered layouts, not the mockup's uniform grid.
- Distances come from the data: K12 is 20.5 m, not 18.5 m.
- Prasads is "concept", so it gets the neutral pill.
- The global header and stats row were kept.
- The 3D scene was still dunes (left for Prompt B).
- QA scripts are plain Node, not wired to CI.

> PR #1 is superseded by PR #3 (v3.1). The branch is left untouched, as instructed.

---

## 5. Prompt B: cinematic POV and quality tiers (`feat/cinematic-pov`, PR #2)

**Goal.** Match the third phone of the reference: projector beam through haze, a bright glowing screen, audience silhouettes and deep blacks, with device quality tiers.

**PR.** #2 "feat(pov): cinematic POV layer + quality tiers (reference phone 3)", `feat/cinematic-pov` → `feat/ui-parity`. Open.

**Commits (on top of A):**

| Hash | Message |
|---|---|
| db91b70 | feat(quality): high/medium/low tiers from device signals, FPS probe hook-in, sessionStorage persistence |
| 6257832 | feat(pov): projector beam, dust motes, audience silhouettes, screen glow on a shared 10 FPS clock; instanced floor/panels; velvet grade |
| a368b8f | feat(pov): vignette, 8-step film grain and optional haze video overlay (server-checked, no request when missing) |
| e523e11 | refactor(pov): move audience selection to src/lib/audience with unit tests; sync benchmark via readPixels |
| 462befa | test(visual-qa): per-tier POV captures for G10/A4 with draw calls and 120-frame benchmark |
| 4820db5 | docs(context): section 7 cinematic layer, tier table and SwiftShader measurements |
| 3a26f38 | feat(pov): match reference phone 3 framing: 58° lens on the narrow axis, ceiling-hung projector cone, two-layer screen haze, downlights, darker velvet |
| f3dc701 | docs(context): section 7 framing, ceiling projector and haze layers |

**What changed:**
- **Framing fix.** Three's FOV is vertical, so a portrait phone saw only about 28° across and the screen filled the frame. `ResponsiveLens` now applies the fixed 58° to the narrower viewport axis. The camera pose and `geometry.ts` are untouched.
- **Quality tiers** (`src/lib/quality.ts`, `useQualityTier`):
  - Heuristic from Save-Data, `hardwareConcurrency`, `deviceMemory` and reduced motion.
  - A one-time 30-frame FPS probe can lower the tier (thresholds 34 ms / 66 ms).
  - Persisted in sessionStorage. Dev builds accept `?quality=low|medium|high`.
- **Shared scene clock.** One 100 ms interval drives shader `uTime`, the projection texture and the flicker, then calls `invalidate()`. It is paused when inactive, under reduced motion, with ≤4 cores, or with Save-Data.
- **Projector beam.**
  - Housing plus a lens glow sprite.
  - An additive frustum `ShaderMaterial`: hot at the lens, fading toward the screen, soft edges.
  - Faces seen edge-on are faded out. This fixed hard lines along the beam edges: facing fade plus sin² edge.
  - ±3% flicker on high and medium.
- **Dust motes.** `THREE.Points` in the beam: 400 on high, 200 on medium, 0 on low.
- **Audience** (`src/lib/audience.ts`, unit-tested):
  - FNV-1a deterministic hash, about 35% occupancy.
  - The selected seat, its neighbours and the seat directly ahead stay empty.
  - Instanced head and shoulders, scale ±6%, yaw ±8°. Low tier fills only the 3 rows ahead.
- **Screen glow.** A wide additive halo and a haze bloom; the screen point light spills onto the front rows.
- **Downlights.** One instanced mesh.
- **Grade.**
  - Exposure 0.98, fog `#030506`, deep red velvet seats.
  - `MeshPhysicalMaterial` sheen on high only (about 2% cost).
  - Dimmed warm house light.
- **CSS overlays.**
  - Vignette.
  - Film grain: noise PNG, `steps(8)`, opacity .05.
  - Optional haze video (`HAZE_VIDEO_ENABLED`, screen blend at .35). Its file existence is checked on the server (`getOverlayMedia`), so a missing file is never requested.
- **Draw calls.** The tiered floor and acoustic panels are instanced.
- **QA.** `visual-qa/cinematic-tiers.mjs`: G10 and A4 at each tier, `renderer.info`, and a 120-frame benchmark.

**Measurements** (SwiftShader, 390×844 @1x, AMB Screen 1):

| Tier | Draw calls (G10 / A4) | Triangles (G10) | Avg ms over 120 frames (G10 / A4) |
|---|---|---|---|
| High | 26 / 24 | ~607k | 741 / 675 |
| Medium | 26 / 24 | ~607k | 744 / 674 |
| Low | 25 / 21 | ~572k | 685 / 624 |
| High, no sheen | 26 | ~607k | 729 |

The final framing pass added about 4 draw calls, for an expected 25–30, still under 60. These are SwiftShader CPU numbers; real-device performance has not been verified.

---

## 6. Vercel hosting (24/7 site)

The user asked for "a vercel site so that all the changes you do in github I can simply see it there".

- Vercel project **`cinema-pov`** on account `raprexe-6297`, linked to GitHub `Prasad-Exe1/cinema-pov`. Every push auto-deploys. Node is pinned to 24.x.
- **Production** (public, follows `main`): https://cinema-pov-two.vercel.app. It was verified to return 200 with no console errors.
- **Latest work:** https://cinema-pov-latest.vercel.app. This project domain has `gitBranch` set to the newest feature branch, and it is now `feat/ui-v3`. Branch and preview URLs are behind Vercel Deployment Protection (302 to login), so view them while logged in to Vercel.
- **How it is retargeted:** `npx -y vercel@latest api /v9/projects/cinema-pov/domains/cinema-pov-latest.vercel.app -X PATCH --input file.json < /dev/null` with `{"gitBranch":"<branch>"}`. The CLI prints hint lines before the JSON, so the output is filtered with `grep '^{'`.
- **Deploying a ref without a push:** POST `/v13/deployments` with `gitSource {type: github, org: Prasad-Exe1, repo: cinema-pov, ref}`.
- **Setup problems:**
  - `vercel link` hung on an interactive prompt. The project was linked anyway, and the stuck process was killed.
  - The first `vercel login` didn't produce auth credentials. The user re-ran `! npx vercel login`, and that worked.
- `.vercel/` is gitignored, so no credentials were committed.

---

## 7. UI v3.1 rebuild (`feat/ui-v3`, PR #3)

### 7.1 What the v3.1 prompt asked for

The full text is in `Cinema POV UI v3.1 Rebuild Prompt.md`. In short:

- **Target.** The reference image (`Reference!!.png`, a mockup of three phones) is the exact target.
- **Branch.** Rebuild from `main` on `feat/ui-v3`. Leave `feat/ui-parity` alone; v3 supersedes it.
- **Fix:**
  - generic dashboard look, mint accents, uppercase eyebrows;
  - top nav, big tiles, zoom buttons;
  - desktop split POV;
  - the flat room and the dunes picture;
  - old copy.
- **Desktop.** The same mobile UI in a centred 430 px column on a near-black backdrop.
- **Anti-slop rules:**
  - accents limited to orange, amber, cool blue-white and silver;
  - no eyebrows, stat tiles, feature cards, arrow-circle buttons, top nav, or footer on the main screens;
  - at most one pill per card;
  - large type and one clear action per screen;
  - never paste the reference image into the app.
- **Step 0.**
  - Crop the phones and sample tokens.
  - Write `design/SPEC.md`.
  - Test Figtree, Outfit and Plus Jakarta Sans. The wordmark is italic.
- **Screens and specs.** Landing, seat map with bottom sheet, and POV, all with exact copy and sizes (see 7.6–7.8).
- **3D:**
  - near-black hazy room, under-lit velvet;
  - bright curved screen with glow and spill;
  - beam with lens and housing, motes, ±3% flicker;
  - about 35% deterministic audience, never within 2 seats of you;
  - vignette and grain, quality tiers;
  - poster image if present, else a procedural misty blue-white picture with a soft silhouette;
  - no dunes and no moon;
  - never crash or log errors on missing files;
  - frameloop demand, no shadows, no postprocessing, ≤60 draw calls.
- **Motion.** Staggered entrance, press scale 0.97, spring sheet, sightline draw, camera dive, cross-fades, all respecting reduced motion.
- **Verify loop.**
  - `visual-qa/v3.mjs`: Playwright at 390×844, deviceScaleFactor 3, SwiftShader; flow "/" → Prasads → K12 → POV; plus a 1440×900 shot. Run with `npm run qa:v3`.
  - Side-by-sides in `visual-qa/parity/`, at least 3 iterations, screenshots kept.
  - Fix or delete the old QA scripts.
  - All gates pass.
  - Master context sections 2, 7, 9 and 11 updated; CP-002 and CP-004 closed.
  - PR with before/after screenshots, a differences table and the Vercel URL.
- **Optional.** A `poster-leviathan.jpg` image. It can't be generated here, so this is stated rather than done.

### 7.2 Branch setup and porting

- `feat/ui-v3` was created from `main` (baseline `e6fd6c0`).
- **Commit `a8925e4`**: "chore(ui-v3): port quality tiers, cinematic scene, HUD helpers and nearest-seat map from feat/cinematic-pov". 45 files, +2,797 / −393.
  - Copied from `feat/cinematic-pov`: `src`, `package.json`, `.gitignore`, `tsconfig.json`, `eslint.config.mjs`, `public/media`, `scripts`.
  - Also copied: `visual-qa/qa-helpers`, `run-qa`, `cinematic-tiers`, `interaction-check`, `final-design-check`, `transition-polish-check`, `capture`.
  - The protected files were checked and are byte-identical to `main`.
- **Why port instead of redo.** The cinematic and tier work in PR #2 was correct, tested and measured. v3.1 changes the look and layout, not that engine.

### 7.3 Step 0: measuring the reference

**`design/reference/Reference.png`** is a copy of `Reference!!.png` (2720×1530).

**`tools/crop-reference.py`** (PIL only, because numpy isn't installed):
- Finds the phone screens in three horizontal bands. Phone 2 is computed centred between phones 1 and 3, because direct detection made it too wide.
- Writes `design/reference/phone{1,2,3}.png`, `phone{n}@390.png` (scaled to 390 CSS px wide) and `phones.json`.
- Screen boxes in source px:

  | Phone | Box |
  |---|---|
  | 1 | [316, 129, 895, 1412] |
  | 2 | [1069, 129, 1648, 1412] |
  | 3 | [1823, 129, 2403, 1412] |

  Each is about 579×1283. The CSS scale is 0.6736, so a screen is **390×864 CSS px**, including a 47 px status bar. Our 390×844 viewport has no status bar, so app y ≈ reference y − 30…40.

**`tools/sample-reference.py`** writes `design/reference/colors.json`. Key samples:

| What | Value |
|---|---|
| Page | `#030405` |
| Card fill / top / edge | `#141514` / `#1b1c1b` / `#292a2c` |
| Pill fill / text / icon | `#3b2511` / `#edb47d` / `#f79334` |
| Subtitle / placeholder | `#d9d9d9` / `#babbbd` |
| CTA top / upper / centre / ends | `#8f9092` / `#4a4a4a` / `#222221` / `#8f8f93` |
| Screen arc centre / end | `#e6f4f7` / `#cadfec` |
| Map hairline | `#505559` |
| Seat dots | slate `#3e4146`, teal `#3f5255`, olive `#515145` / `#555649`, warm `#503929`, lavender `#8487a0`, orange-brown `#945939` |
| Badge fill / glow | `#f96c24` / `#a44418` |
| Sightline | `#d89a75` |
| Map sheet fill / muted / hint | `#3d3d42` / `#c2c2c2` / `#b7b9b8` |
| POV strip | `#353738` → `#242424` |
| POV label / footer / screen | `#c6c6c6` / `#c7c8ca` / `#e7f5fc` |
| (Invalid) search.fill | `#707170`: the sample landed on text, so it was discarded |

**Font test.** Figtree, Outfit and Plus Jakarta Sans were rendered at the headline size.
- **Figtree won:** the headline measures 313 px wide vs the reference's 311 px.
- Outfit is too geometric (round "a" and "y").
- Plus Jakarta Sans is about 6% too wide.

**Measured layout.** In reference CSS px; this is also in `design/SPEC.md`.

Landing:

| Element | y | Size |
|---|---|---|
| Wordmark | 112 (centre) | ~28 px italic |
| Headline lines | 225 / 273 (centres) | 41 px bold, line-height 48 |
| Subtitle lines | 324 / 348 (centres) | ~18.5 px, line-height 24 |
| Search | 397–446 | 50 px tall, x 22–371 |
| Card 1 / card 2 | 485–595 / 609–719 | 110 px, gap 14, radius ~22 |
| Card name | 518 | ~22.5 px |
| Card pill | 557 (centre) | 28 px tall, x 38–202 |
| CTA | 754–815 | 61 px tall |

Seat map:

| Element | Position | Size |
|---|---|---|
| Back button | centre (48, 95) | ~52 px |
| Title | y 95 | 30 px semibold |
| Subtitle | y 127 | 16.5 px |
| Arc | x 28–362, peak y 172, ends y 195 | n/a |
| "SCREEN" | y 199 | 15 px |
| Hairline | y 273, x 51–360 | 1 px |
| Rows A–N | y 291–580 | pitch 26.3 |
| Columns | x 58–355 | pitch 21.2, dots ~12.5 px |
| Row letters | x 30 | n/a |
| Badge | centre (277, 528) | ~36×27 |
| Sheet | top 642, inset ~4–6 | radius ~30 |
| Sheet title / subtitle | y 678 / 705 | 27 px / 17 px |
| CTA | 735–795, x 21–371 | 60 px tall |
| Hint | y 813 | n/a |

POV:

| Element | Position | Size |
|---|---|---|
| Back button | (46, 96) | 52 px |
| Title | centred | 30 px bold |
| Strip | 663–733, x 19–369 | 70 px tall, radius 24; labels 15 px, values 22.5 px |
| Buttons | 745–808 | 63 px tall, ~110 wide, gap 9, radius 20 |
| Footer | y 830 | n/a |

### 7.4 Design tokens and primitives (`src/app/globals.css`, fully rewritten)

**Tokens** (Tailwind 4 `@theme inline`):

| Group | Values |
|---|---|
| Font | `--font-sans: var(--font-figtree)` |
| Surfaces | background `#030405`, backdrop `#000`, surface `#141514`, raised `#1b1c1b`, line `#232426`, line-strong `#343538`, hairline `#505559` |
| Text | ink `#fff`, soft `#d9d9d9`, muted `#c3c4c5`, faint `#8e9092` |
| Accent | accent `#f96c24`, accent-strong `#e45a16`, accent-glow `#a44418`, on-accent `#fff`, sightline `#e0a07a` |
| Warm / concept | warm `#edb47d`, warm-icon `#f79334`, warm-bg `#3b2511`, concept `#b9a58f`, concept-bg `#2a241d` |
| Screen | screen `#e6f4f7`, screen-edge `#cadfec` |
| Seats | standard `#3e5155`, premium `#56574a`, recliner `#5a3f2c`, accessible `#8487a0`, excluded `#16181a`, selected (= accent). `seat-available` is kept as an alias. |
| Sheet / metal | sheet `#3d3d42`, strip `#353738`, strip-low `#242424`, metal-light / mid / dark, projection |

**Layout classes:**
- `.app-frame`: `contain: layout`, so `position: fixed` children anchor to the column. At ≥768 px: max-width 430 px, centred, with a shadow on the black backdrop.
- `.app-screen`: 100dvh, overflow hidden, padding-top = safe area, overscroll none.
- `.page-container`, `.panel`.
- `.eyebrow`: neutralised to 13 px faint sentence case. It is kept only for secondary pages.

**Primitives:**
- **`.glass`.** Hairline border rgba(255,255,255,.08); gradient .075→.022 white over rgba(18,19,20,.62); `backdrop-filter: blur(20px) saturate(1.2)`; inset top highlight; drop shadow.
- **`.glass-light`.** A lighter variant for the map sheet and search.
- **`.metal-surface`.**
- **`.metal-button`** (the silver CTA). Final values after the parity iterations:
  - Background: a vertical sheen `linear-gradient(180deg, rgba(255,255,255,.1), transparent 46%, rgba(0,0,0,.12))` over a horizontal brushed gradient `#9c9da0 0% → #6a6b6e 6% → #3e3e40 16% → #272728 32% → #252526 50% → (mirror) → #9c9da0 100%`.
  - Shadows: inset top 1 px white .42, inset bottom 1 px black .5, drop `0 12px 28px -10px rgba(0,0,0,.85)`.
  - `::before` is a soft blurred elliptical top sheen (radial white .2 → 0, `blur(3px)`) with no hard edge.
  - Active state: scale .97. Disabled state is styled.
- **`.icon-button`, `.app-icon-button`.**

**Pills.** `.geometry-pill` is amber; `[data-tone="concept"]` is muted amber-grey.

**Map pieces:**
- **`.screen-glow`.** Final value: `radial-gradient(56% 78% at 50% 4%, rgba(190,220,236,.46), rgba(120,150,168,.17) 46%, transparent 78%)`.
- **`.seat-dot`.**
  - Absolutely positioned, `translate(-50%,-50%)`, size `--dot-size`.
  - Colour from `data-category`. There are unavailable, hover and secondary states.
- **The primary-state badge** (`data-state="primary"`):
  - Orange, min-width 36 px, height 27 px, padding 0 .45em, radius .5rem, font .875rem semibold.
  - Glow, `badge-pop` spring animation, and a `::after` `badge-ripple`.
- **`.legend-dot`, `.sightline-draw`** (a ~500 ms dash-draw).

**Other:**
- `.fade-under`: list mask. Final: black until `100% − 9.5rem`, transparent at `100% − 6.5rem`.
- `.pov-vignette`, `.pov-grain` (`steps(8)`).
- `.perspective-bridge*`.
- `.bg-grid-faint`: turned into a no-op.
- `.animate-shimmer`.
- Reduced-motion overrides for every animation.

### 7.5 App shell and layout

- **`src/app/layout.tsx`:**
  - Font: `Figtree({ variable: "--font-figtree", subsets: ["latin"], style: ["normal","italic"], display: "swap" })`.
  - `themeColor #030405`; `className = "${figtree.variable} h-full antialiased"`.
  - The old `data-scroll-behavior` was removed.
- **`src/app/manifest.ts`:** colours set to `#030405`.
- **`src/components/layout/app-shell.tsx`** (rewritten):
  - `isMainScreen` covers `/` and `/theatres/[t]/[a]`. Main screens render inside `<div className="app-frame">`, with no header and no footer.
  - Secondary routes (`/theatres`, `/theatres/[t]`, `/compare`, `/about`, 404) get a slim sticky back bar: a glass ChevronLeft link to `/` plus the italic "Cinema POV" wordmark.
- **Deleted (git rm):** `site-header.tsx`, `site-footer.tsx`, `brand.tsx`.

### 7.6 Screen 1: landing

**`src/app/page.tsx`.** Builds items from `getTheatres()` plus `getAuditoriumsWithTheatre()`, sorts `FEATURED_FIRST = "prasads-multiplex-abids"` first, and renders `<LandingScreen items={items} />`.

**`src/components/landing/landing-screen.tsx`** (new client component):
- **Staggered Framer entrance** via `enter(index)`.
- **Small "i" info link** to `/about`, top right. This is how `/theatres`, `/compare` and `/about` stay reachable without a nav.
- **Wordmark** "Cinema POV": Figtree italic, ~28 px.
- **Headline** "Know your view before you book.": 41 px / 48 px, bold.
- **Subtitle** "Explore cinema auditoriums in Hyderabad in 3D and preview your perspective.": 18.5 px, soft colour.
- **Search:**
  - A `<label>` styled `glass glass-light`, 50 px tall, fully rounded, `mt-[clamp(16px,4.4dvh,37px)]`, `pl-[16px] pr-[12px]`, gap-2.
  - Search icon 20 px, stroke 1.9.
  - Input 14 px with tracking −0.005em, so the placeholder "Search Hyderabad theatres… (e.g. Prasads)" fits.
  - Filters over name, area, district, auditorium name and formatLabel.
- **List:**
  - Only the list scrolls, under `.fade-under`; `pb-40`; the `ul` has gap 14 px.
  - Each card is a `<button>`: `glass`, 110 px tall, radius 23 px, `aria-pressed`, a selected highlight, `active:scale-[.97]`, the name at ~22.5 px and exactly one `GeometryPill`.
- **Bottom gradient:** `h-28`, background → background/70 → transparent.
- **CTA:**
  - A fixed `metal-button` `<Link>` "Discover Seat View", 61 px tall, 22 px text.
  - Positioned at `bottom-[calc(max(env(safe-area-inset-bottom),15px)+34px)]`.
  - Opens the selected theatre's first auditorium. Prasads is selected by default.
- **Disclaimer.** Not on the landing. It lives on `/about` and in the POV footer ("demo geometry").

**`src/components/theatre/geometry-confidence-badge.tsx`.** `GeometryPill` was rewritten: `data-tone = status === "concept" ? "concept" : "estimated"`, a lucide `LayoutGrid` icon (size-3.5, stroke 2.4), and the text "{label} Geometry".

### 7.7 Screen 2: seat map

The screen is assembled in `cinema-simulator.tsx`, with the grid in `seat-map.tsx`.

**Header (`MapHeader`):**
- Glass back `<Link href="/">` (52 px, `aria-label="Back to theatres"`).
- "Cinema POV" at 30 px semibold.
- `<h1>` subtitle "{theatre.name} / {auditorium.name}" at 16 px muted. It is not truncated; the earlier `px-12` was removed in iteration 2, so "Prasads Multiplex / Screen 4 · Large Screen" now fits.

**`src/components/seat-map/screen-arc.tsx`** (rewritten):
- A 44 px-tall wrapper with a `.screen-glow` div behind.
- An SVG (viewBox 334×26) with a quadratic arc: a blurred bloom path plus a 3.4 px gradient stroke, inset 28 px left and right.
- The "SCREEN" span at 15 px, top 19 px, carries `data-sightline-origin`.

**Hairline.** `mx-[18px] mt-[46px]`, 1 px, `bg-hairline/80`.

**`src/components/seat-map/seat-map.tsx`** (rewritten):
- **Props:** `{ auditorium, primarySeatId, compareSeatId, compareMode, onSelect }`.
- **Constants:** `HIT_RADIUS_PX = 22`, `MAX_ROW_PITCH_PX = 26`, `MAX_PX_PER_M = 36`.
- **Layout memo:** `byRow` (seats sorted by `xM`), `spanM = 2 × max|xM| + seatSpacingM`, categories and `byId`.
- **Grid:**
  - Rows are absolutely positioned at `top: calc(i/(n−1) × (100% − 12px) + 6px)`.
  - Row letters sit at left 0, 16 px wide, 14.5 px muted.
  - Dots go in a container at `left-[30px]`, centred, width `min(100%, spanM × 36px)`, with `container-type: inline-size`.
  - Each dot has `left = 50% + xM/spanM × 100%`.
  - Dot size uses container query units: `--dot-size: clamp(8px, calc(100cqw / spanM × seatSpacing × 0.74), 12.5px)`. This is how Prasads' 17 rows × 20 seats fit 390 px with no zoom and no horizontal scroll.
- **Grid height:** `max(rows × 16px, min(100%, rows × 26px))`. The wrapper is `flex-1 overflow-y-auto overflow-x-hidden overscroll-contain`. The 16 px floor was added after the small-phone bug (7.14).
- **Taps:**
  - `onGridClick` ignores `detail === 0` (keyboard), then finds the nearest non-unavailable `button.seat-dot` whose centre is within 22 px of the pointer.
  - `choose()` does three things: it focuses the dot, calls `navigator.vibrate(8)` and calls `onSelect`.
  - The buttons' own `onClick` only acts for keyboard activation (`detail === 0`).
- **Keyboard (roving tabindex):**
  - `rovingId` = the focused seat, else the primary seat, else the first available seat. Only that dot has `tabIndex = 0`.
  - Left/Right/Home/End move within the row.
  - Up/Down jump to the nearest-x available seat in the next row that has one.
- **ARIA:**
  - Each dot has `aria-label` "Row G, seat 10, standard", with ", selected", ", selected as seat B" or ", excluded sample position" appended as needed.
  - `aria-pressed`, `data-seat-id`, `data-category`, `data-state`.
  - The primary dot shows its label (e.g. "K12") inside the orange badge.
  - The grid is `role="group"` labelled "{auditorium} seats, {n} rows", and each row is a group "Row X".
  - A screen-reader instruction paragraph explains the keys and that the excluded positions are sample data.
- **Sightline (`useSightline`):**
  - An SVG overlay covering the section, `aria-hidden`, with no pointer events.
  - A 1.25 px line from `[data-sightline-origin]` (the bottom of the SCREEN label) to the badge centre. Gradient: sightline colour 100% at the seat, 55% at 0.6, 8% at the screen.
  - Positions are measured from DOM rects with `requestAnimationFrame`, and re-measured on window resize, ResizeObserver, and capture-phase scroll inside the section (so it follows the grid when it scrolls).
  - `key = seat id`, so the ~500 ms draw replays on each selection.

**`src/components/seat-map/seat-legend.tsx`** (rewritten). One line of 7 px legend dots plus 12 px faint labels, in the order Standard, Premium, Recliner, Accessible.

**Deleted (git rm):** `seat-row.tsx`, `seat-node.tsx`.

**Bottom sheet (`MapSheet` in the simulator):**
- `glass glass-light`, fixed, `inset-x-[6px]`, `bottom-[max(safe-area,6px)]`, radius 34 px. The column reserves `--map-sheet-h: 226px` above it.
- **Content:**
  - drag handle;
  - title "Row K, Seat 12" at 27 px;
  - subtitle "20.5m from the screen" at 17 px, formatted with the shared `formatHudDistance` (no space, as in the reference);
  - silver `metal-button` "Experience POV" with a lucide `Video` icon, 60 px tall, 22.5 px text;
  - "Swap seats to compare" hint.
- **With no seat:** "Choose a seat" and a disabled CTA.
- **In compare mode:** "Cancel compare" instead.
- **Motion:** a spring y-animation 18 → 0 on the first selection, and cross-faded text on later selections.

### 7.8 Screen 3: POV HUD (`cinema-simulator.tsx`, presentation rewritten)

The logic was kept verbatim; only `detailsOpen` was removed.

- **Removed:** `DesktopPreviewPanel` (desktop split), `DetailsPanel`, `MiniSeatMap`, `PreviewActions` and the info button.
- **Structure.** `<main className="app-screen">` contains:
  1. the Framer "dive" wrapper with MapHeader + SeatMap;
  2. MapSheet;
  3. the preview `motion.section` (`fixed inset-0 z-50`) with `PovPreviewCanvas`, a top gradient, the drag hint, `PovTopBar` and `PovHud`.
- **`PovTopBar`:**
  - Glass back button, 52 px, `aria-label="Back to seat map"`.
  - "{seat} Perspective" title: 28 px bold, tracking −0.012em, a soft text-shadow for legibility over the scene.
- **`PovHud`:**
  - **Metrics strip** (`HudMetricsStrip`). A `<button>` with `aria-label="Show/Hide seat details for K12"` and `aria-expanded`. Glass, 70 px tall, radius 24, three columns with hairline dividers:
    - "Distance:" / "20.5m"
    - "Vertical Angle:" / "+7°"
    - "Position:" / "Center" (within 3°), otherwise "Left 7°" / "Right 5°"

    Labels are 15 px muted; values are 22.5 px.
  - **Three `HudButton`s:** 63 px tall, radius 20, labels 14.5 px with icons: Rotate Camera (`RefreshCcw`), A/B Compare (`Shuffle`), Share View (`Link2`).
  - **Footer:** "{short theatre name} · {city} · demo geometry", e.g. "Prasads Multiplex · Hyderabad · demo geometry".
  - **`CompareSwitch`** (A/B, `role="group"` "Compare seats") above the strip in compare mode. `SwapText` cross-fades the values.
- **`SeatDetailsSheet`** opens when you tap the strip:
  - glass sheet, labelled "Seat {id} details";
  - previous/next seat stepper ("Previous seat", "Next seat") and close ("Close seat details");
  - `CompareSeatPanel` (in compare mode) or `PovMetricsSheet`;
  - screen and rows notes plus `sourceNotes`;
  - a "Change seat" button.
- **`src/components/preview/pov-metrics-sheet.tsx`** (rewritten, no tiles):
  - recommendation label, score /100, summary;
  - a `<dl>` list: distance, screen width and height in view, sightline pitch, off-centre angle, camera lens 58°;
  - a demo-geometry note.
- **`src/components/preview/compare-seat-panel.tsx`:**
  - The mono uppercase label became `text-[12px] text-faint`.
  - The eyebrow "Sightline comparison" plus "Two seats, one screen" became a single 20 px semibold heading, "Seat A vs seat B".
  - The extra drag-handle bar was removed.

### 7.9 3D room and screen picture

**Constraints kept:** `frameloop="demand"`, no shadows, no postprocessing, instanced meshes, ~25–30 draw calls (≤60), pause conditions via the shared clock.

**Screen picture:**
- **New `src/components/preview/screen-picture.ts`:**
  - **`createProjectionTexture(ratio)`.** A 960 px-wide canvas.
    - Static base: a radial light gradient from a hot centre (0.56w, 0.42h): `#ffffff` → `#eef8fc` (28%) → `#bcd8e6` (62%) → `#86a9bb` (edges).
    - A soft blurred silhouette (blur ≈ 1.2% of height, colour rgba(58,74,88,.82)): a head ellipse, a shoulders/torso ellipse, a raised-arm ellipse, a robe path down to the ground, and a long staff across the body.
    - Per tick: four mist blobs (radial white rgba(246,251,253,α), α .4–.6) drift horizontally and bob gently.
    - `CanvasTexture`, SRGB, linear filters.
  - **`coverFit(texture, screenRatio)`.** Cover-fits a loaded image by adjusting `texture.repeat` and `offset` on the axis that overflows, so it never stretches.
- **`pov-scene.tsx` `ProjectionScreen`:**
  - The old `createProjectionTexture` (dunes, moon, figure) and `drawDune` were **deleted**.
  - The procedural mist updates on the shared ~10 FPS clock only while no poster is shown.
  - When `posterUrl` is provided, it loads with `THREE.TextureLoader` in an effect: SRGB colour space, `coverFit`, `setPoster`, `invalidate()`. A load error is a silent no-op, falling back to the procedural frame. Cancellation and disposal are handled.
  - The material uses `poster ?? projection.texture`, `toneMapped={false}`, `fog={false}`, double-sided, with a black masking plane behind.
- **Plumbing:** `PovPreviewCanvas` → `PovScene` (`screenPoster` prop) → `AuditoriumWorld` → `ProjectionScreen` (`posterUrl`).

**Room look** (`pov-scene.tsx`, `cinematic-effects.tsx`):

| Setting | Before | After |
|---|---|---|
| Background | `#030506` | `#0e171c` |
| Fog | `#030506`, 20–62 m | `#1d2e37`, 4–36 m: far walls and ceiling dissolve into cool haze, while near rows and heads stay dark (iteration 3) |
| Seat velvet (recliner / premium / standard) | `#33060a` / `#45080d` / `#3d070c` | `#29050a` / `#33060b` / `#2e050a`: under-lit |
| Ambient light | 0.16 | 0.10 |
| Warm point light | 9 | 4 (distance 26, decay 1.7, `#ffc9a3`) |

**Projector placement** (`getProjectorLens`):
- Was: over the front third of the room.
- Now: hung just above and in front of the screen.
  - `z = clamp(firstRowDistanceM × 0.55, 2.2, 5)`
  - `y = min(roomHeight − 0.55, screenTop + 1.5)`

  This puts it in frame above the picture from almost every seat, as in reference phone 3. It is stylised (a real booth sits at the rear), and that is documented in master context section 9.

**New `LensRays`.** Light scattering up and back from the lens through the haze, like the bright fan above the projector in the reference:
- An open additive `CylinderGeometry` cone (64 radial and 8 height segments), radius `length × 0.62` at the open end, 0.04 at the lens.
- Direction (0, 0.92, 0.38), normalised. Length `max(5, (ceiling − lens.y) / dir.y + 3)`.
- Custom shader:
  - streaks `0.55 + 0.45 × |sin(a×7 + sin(a×19)×1.2)|²`;
  - falloff along the cone `(1−t)^2.2 × smoothstep(0, .03, t)`;
  - edge-on fade `smoothstep(0, .55, facing)`.
- Colour `#c6dfea`, intensity 0.7. Shares the beam's flicker uniform (±3%). `depthWrite` false, `fog` false, `toneMapped` false, `renderOrder` 3.

**Screen glow** (`GlowPlane`):
- Size: `widthM + 22` × `heightM + 14` (was +12 / +8). Intensity 1.05 (was 0.9).
- Falloff shader: inner plateau scaled ×0.72 and exponent 2.4 (was 1.6), for a softer, wider bloom.

**Audience rim light.** The silhouette `MeshStandardMaterial` (`#07090a`) gets `onBeforeCompile` adding `vec3(0.42, 0.56, 0.64) × pow(1 − n·v, 2.6) × 0.32` before dithering. Heads catch a cool rim from the screen haze and read against the room.

**Kept from PR #2:** beam with housing and lens sprite, motes, ±3% flicker, downlights, vignette and grain overlays, quality tiers (`?quality=low|medium|high`), and the ResponsiveLens 58° narrow-axis framing.

### 7.10 Audience and media plumbing

- **`src/lib/audience.ts`.** Added `AUDIENCE_CLEARANCE_SEATS = 2`. For the selected row and the row in front, the code anchors on the nearest-x seat and keeps ±2 seats empty. So nobody sits within 2 seats of you.
- **`src/lib/audience.test.ts`.** New assertion: with F5 selected, F3–F7 and E3–E7 are empty.
- **`src/lib/media-config.ts`.** Added `SCREEN_POSTER_PATH = "/media/reels/poster-leviathan.jpg"` and `screenPoster?: string` on `OverlayMedia`.
- **`src/lib/media-manifest.ts`.** `getOverlayMedia()` now also returns `screenPoster`, but only if `publicFileExists` says the file is there. The check runs on the server with `node:fs`, so a missing poster is never requested: no 404, no console error.
- **`public/media/reels/.gitkeep`** creates the folder for the optional poster. **No poster image was added**, because images can't be generated here.

### 7.11 Dead code removal and secondary page sweep (CP-012)

**Deleted modules** (each confirmed to have zero imports before removal):
- `src/hooks/use-media-query.ts`
- `src/components/landing/discovery-directory.tsx`
- `src/components/landing/hero-visual.tsx`
- `src/components/auditorium/auditorium-specs.tsx`
- `src/components/ui/skeleton.tsx`
- `src/components/ui/empty-state.tsx`
- the empty `src/components/booking/` folder
- plus the earlier removals: `site-header.tsx`, `site-footer.tsx`, `brand.tsx`, `seat-row.tsx`, `seat-node.tsx`

**Secondary-page sweep:**
- Every `font-mono text-[Npx] uppercase tracking-[0.xem]` label was replaced with sentence-case `text-[12px]` (≤8 px originals) or `text-[12.5px]`. Files: `/theatres`, `/theatres/[t]`, `/about`, `/compare`, `auditorium-card`, `theatre-card` and `pov-preview-canvas` (the WebGL fallback label).
- `ui/badge.tsx` base classes are now `px-2.5 py-1 text-[12px] font-medium leading-none`, with no mono, uppercase or tracking. `GeometryConfidenceBadge` no longer adds `tracking-[0.1em]`.
- Grid textures (`bg-grid-faint`) were removed from `/compare` and `theatre-card`.
- Badge tones were checked: no green or mint.
- `.eyebrow` stays only on secondary pages and is neutralised in CSS.
- No "View from" copy remains anywhere.

### 7.12 Verify loop: `qa:v3`, parity iterations 1–4

**`visual-qa/v3.mjs`** (new), run with `npm run qa:v3` → `node visual-qa/run-qa.mjs visual-qa/v3.mjs`:
- Chromium headless with SwiftShader (`--use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist`), against `next start` on :3100 (started and stopped by `run-qa.mjs`).
- **Mobile context:** 390×844, deviceScaleFactor 3, `hasTouch`, quality forced to high through sessionStorage. The flow:
  1. Open `/` and wait for the heading "Know your view before you book."; wait 900 ms for the entrance; screenshot `landing.png`.
  2. Tap the "Prasads Multiplex" card, then "Discover Seat View"; wait for the URL `/theatres/prasads-multiplex-abids/…` and the map.
  3. Click the centre of `[data-seat-id="K12"]` (this goes through the nearest-seat hit test); wait for the heading "Row K, Seat 12"; wait 900 ms; screenshot `map.png`.
  4. Tap "Experience POV"; wait for "K12 Perspective" and the strip "…seat details for K12"; wait 3.5 s for the dive; screenshot `pov.png`.
- **Wide context:** 1440×900. Screenshot `wide-1440.png` and measure the width of `.app-frame`.
- **Side-by-sides.** It composes reference `phone{n}@390.png` | app screenshot into `visual-qa/parity/v3-{landing,map,pov}.png` and `visual-qa/v3/iter-N/parity-*.png`.
- **Output.** Writes `results.json` with the iteration, base URL, column width and console errors. It **fails** on any console or page error, or if the column is wider than 431 px.
- **Labels.** `QA_ITER=n` names the iteration folder. The committed screenshots were downscaled to 1x to keep the repo small (~9 MB total).

**Iteration 1** (`visual-qa/v3/iter-1/`). The flow passed with 0 console errors, and the column measured 430 px. Differences found:
- Silver CTA: a hard horizontal sheen band, not brushed metal.
- Search placeholder truncated ("…(e.g. Pras").
- Map subtitle truncated ("Screen 4 · Lar…").
- Sheet distance had a space ("20.5 m") where the reference has "18.5m".
- Badge slightly small; row letters small.
- POV:
  - The room was a flat black void.
  - The projector was low and small, and its beam read as a hard cone.
  - No haze; no light fan above the projector.
  - The audience was invisible.
  - The screen glow was boxy.
- POV title slightly larger than the reference.

**Iteration 2 changes:**
- **CSS:**
  - New `.metal-button` gradient (bright ends `#9c9da0`, darker centre, soft blurred elliptical sheen).
  - `.fade-under` tried at 15rem / 7rem.
  - Stronger `.screen-glow`.
  - Badge fixed at 36×27 px with .875rem text.
- **Landing:** search placeholder 14.5 px.
- **Map and sheet:**
  - Subtitle untruncated, 16 px.
  - Sheet distance via `formatHudDistance` ("20.5m").
  - Row letters 14.5 px.
- **POV:** title 28 px.
- **3D:**
  - Projector moved above and in front of the screen.
  - New `LensRays` (initial direction (0, 0.8, 0.6), radius 0.62, intensity 0.32).
  - Audience rim light.
  - Background `#0e171c` with fog `#132028` 7–42 m.
  - Darker velvet; ambient 0.1; point light 4.

**Iteration 2 result.** The landing and map were close. The POV now had haze and the projector in frame, but the rays were faint and the glow was too tight.

**Iteration 3 changes:**
- Rays: radius 0.45, 8 height segments, softer edge fade, intensity 0.85.
- Glow plane: +22 / +14 at 1.05.
- Fog `#1d2e37` 4–36 m.
- `.fade-under` 8.5rem / 5rem.
- Search: 14 px, tracking −0.005em, icon 20 px, padding 16/12, gap 2. The placeholder now fits fully.
- Bottom gradient `h-28` via /70.

**Iteration 3 result.** The full placeholder is visible and the third card peeks under the fade, as in the reference. The rays read as a tight spiky fan and the glow as a box edge.

**Iteration 4 changes:**
- Rays: direction (0, 0.92, 0.38), radius 0.62, 64 radial segments, smoother streaks, `(1−t)^2.2`, intensity 0.7.
- Glow: inner plateau ×0.72, exponent 2.4.
- `.fade-under` 9.5rem / 6.5rem.
- Afterwards, the minimum ray length was raised to 5 m.

**Iteration 4 result.**
- POV: a hazy cool room with the projector above the screen, a soft light fan, a soft glow and rim-lit heads.
- 1440×900: the 430 px column on black, as specified.

### 7.13 Older QA scripts

- **`visual-qa/qa-helpers.mjs`.** `expandSheet()` was rewritten for v3. It waits for the strip button `/^(Show|Hide) seat details for /`, clicks it if `aria-expanded` isn't "true", and waits for "Hide seat details for …". The old ≥1024 px desktop early-return was removed, since there is no desktop panel any more.
- **`visual-qa/run-qa.mjs`.** The default suite is now `v3.mjs`, `interaction-check.mjs`, `final-design-check.mjs`, `transition-polish-check.mjs`, `cinematic-tiers.mjs`. The non-existent `parity.mjs` and the removed `capture.mjs` are gone from the list.
- **`visual-qa/transition-polish-check.mjs`.** The desktop path now opens the details sheet (`expandSheet`) before pressing "Next seat".
- **`visual-qa/capture.mjs`:** deleted. `v3.mjs` supersedes it.
- **`visual-qa/interaction-check.mjs`:** ran unchanged against v3 and **passed** with 0 console errors.
- **`visual-qa/final-design-check.mjs`:** its first run failed at 320×568 because rows overlapped (see 7.14). After the fix, the full 7-viewport run was stopped at the user's request ("leave quality check"). 320×568 and 375×667 were then verified with a targeted script.
- `cinematic-tiers.mjs` was not re-run in v3. The user asked to skip the remaining QA.

### 7.14 Small-phone bug found and fixed

- **Symptom.** At 320×568, `final-design-check` timed out clicking G10. Playwright reported "Row H, seat 10 … intercepts pointer events". The rows had compressed until neighbouring rows' dots overlapped.
- **Cause.** The grid height was `min(100%, rows × 26px)`, with no lower bound. On a short screen, 17 rows got squeezed into about 120 px.
- **Fix:**
  - Grid height `max(rows × 16px, min(100%, rows × 26px))`.
  - The grid wrapper became `overflow-y-auto overflow-x-hidden overscroll-contain` (`pb-1`).
  - The sightline also re-measures on capture-phase scroll inside the section.
  - Result: on short phones the seat grid scrolls **vertically**, and never sideways.
- **Verified.** A targeted check at 320×568 and 375×667 opened Prasads, selected G10 (heading "Row G, Seat 10"), then selected the back-row seat Q10. `scrollWidth` equalled the viewport width (no horizontal overflow), with 0 console errors. Screenshot reviewed.

### 7.15 Master context updates (`PROJECT_MASTER_CONTEXT.md`)

- **Section 2:**
  - "Mobile-first premium dark/noir interface" → COMPLETE (UI v3.1).
  - "Minimalist/monochrome/neutral" → COMPLETE (dunes replaced, accents restricted).
  - "Desktop/tablet support" → COMPLETE (mobile column, no split view).
- **Section 7.** Fully rewritten: the v3.1 token table, type scale, primitives (`.glass`, `.glass-light`, `.metal-button`, `.geometry-pill`), shell, the three screens, motion, device behaviour, and the CP-003 mitigation.
- **Section 9:**
  - `ProjectionScreen` now describes the poster plus procedural mist.
  - The cinematic layer is described (haze, velvet, glow, housing and lens, beam, lens rays, motes, flicker, audience with 2-seat clearance and rim light, CSS overlays, tiers, no shadows or postprocessing).
  - The stylised projector placement is noted.
  - The old "`active` prop unused" text is replaced with the shared-clock explanation (CP-004 resolved).
- **Section 11.** Interaction flow rewritten: landing → seat map → POV → compare → back.
- **Section 3 inventory.** The visual-qa line now lists `v3.mjs (npm run qa:v3)`, interaction, final-design, transition-polish and cinematic-tiers.
- **Issues table:**
  - **CP-002 CLOSED.** The managed-server runner plus `qa:v3`; scripts updated. CI wiring remains optional.
  - **CP-003 → MEDIUM (mitigated).** 22 px nearest-seat hit test plus roving arrow keys.
  - **CP-004 CLOSED.** `SceneClockProvider active={active}` pauses all scene work while hidden.
  - **CP-012 CLOSED.** The dead modules listed in 7.11 were removed.

### 7.16 Commits, push, Vercel, PR

**Commits on `feat/ui-v3` (oldest first):**

| Hash | Message |
|---|---|
| a8925e4 | chore(ui-v3): port quality tiers, cinematic scene, HUD helpers and nearest-seat map from feat/cinematic-pov |
| 50db0c0 | docs(ui-v3): measure the reference mockup (crops, sampled tokens, SPEC.md) |
| c9f18dd | feat(ui-v3): Figtree tokens, glass and silver-metal primitives, 430px mobile app shell |
| 402542f | feat(ui-v3): landing screen with glass search, theatre cards and silver CTA |
| a3ed897 | feat(ui-v3): dot seat map with screen arc, orange badge, sightline and nearest-seat taps |
| 068f5e3 | feat(ui-v3): floating map sheet and POV HUD (metrics strip, three actions, details sheet) |
| 39cf725 | feat(ui-v3): hazy cinema look, lens rays, misty screen picture with optional poster |
| a87926f | chore(ui-v3): remove dead modules and uppercase mono labels on secondary pages |
| 5c00b4f | test(ui-v3): qa:v3 verify loop with reference side-by-sides; update older QA scripts |
| f70f626 | docs(ui-v3): update master context sections 2, 7, 9, 11; close CP-002, CP-004, CP-012 |

**Gates before the push:**
- `npm run typecheck`: pass
- `npm test`: **26 pass, 0 fail**
- `npm run lint`: pass
- `npm run build`: compiled successfully
- `git diff e6fd6c0 -- src/lib/geometry.ts src/store/seat-selection.ts src/lib/seat-url.ts src/data src/types` is empty, so the protected files are untouched.

**Push.** `git push -u origin feat/ui-v3`, a new branch. Nothing went to `main`.

**Vercel:**
- `cinema-pov-latest.vercel.app` retargeted to `gitBranch: feat/ui-v3`.
- Deployment triggered: `cinema-et7512n4v-raprexe-6297s-projects.vercel.app`.

**PR #3.** https://github.com/Prasad-Exe1/cinema-pov/pull/3, "UI v3.1: mobile-first rebuild to the reference mockup (supersedes #1)", `feat/ui-v3` → `main`. The body covers:
- what changed;
- protected files and hard rules;
- the before/after parity images (reference vs app, iteration 4) and the iteration history;
- the remaining-differences table;
- checks, with an honest note that the final older multi-viewport suite was skipped at the owner's request and 320/375 were spot-checked;
- the Vercel URLs.

Not merged.

**Deliberately left uncommitted:**
- `Cinema POV UI v3.1 Rebuild Prompt.md` (the user's prompt).
- `Reference!!.png` (the user's original image; a copy is committed as `design/reference/Reference.png`).

---

## 8. Remaining differences from the reference (honest list)

| Area | Reference | App | Why |
|---|---|---|---|
| Selected badge row | K12 drawn in row L | K12 in row K | The mockup is mislabelled; the app follows the data |
| Grid size | 12 rows × 16 seats (uniform) | 17 rows × 20 (Prasads Screen 4: tapered, centre aisle) | Real seed data, so the dots are smaller and tighter |
| Prasads naming | "Prasads Multiplex (IMAX)", "Screen 6 - IMAX", "Prasads IMAX" | "Prasads Multiplex", "Screen 4 · Large Screen" | Hard rule: no IMAX renaming |
| Prasads pill | Estimated Geometry (amber) | Concept Geometry (muted) | Honest to the data's confidence; never "verified" |
| POV metrics | 18.5 m / +12° / Center | 20.5 m / +7° / Right 5° | Computed from the seed geometry, not invented |
| Footer | "Prasads IMAX • Hyderabad" | "Prasads Multiplex · Hyderabad · demo geometry" | The disclaimer must be in the POV footer |
| Screen picture | Painted film still | Procedural mist plus silhouette | No licensed still ships; drop in `poster-leviathan.jpg` to use one |
| Room | Painted volumetric haze and beams, large close heads | Fog, additive cones and rays, instanced low-poly heads | Real-time WebGL budget: no postprocessing, ≤60 draw calls |
| Audience in frame | Heads overlap the screen bottom (flat floor) | Heads sit lower (stadium rake from the geometry) | `geometry.ts` is protected |
| Projector | Booth, beam over the audience | Hung above and in front of the screen | Stylised so it's in frame from the seat (documented in section 9) |
| Status bar / home indicator | iOS chrome | None | It's a web page |
| Landing extra | None | Small "i" icon top right | Required to keep /about, /theatres and /compare reachable without a nav |

---

## 9. Files: added, changed, deleted (v3.1 vs `main`)

85 files changed, +4,037 / −2,357.

**Added:**
- `design/reference/Reference.png`, `phone1-3.png`, `phone1-3@390.png`, `phones.json`, `colors.json`
- `design/SPEC.md`
- `tools/crop-reference.py`, `tools/sample-reference.py`
- `src/components/landing/landing-screen.tsx`
- `src/components/preview/screen-picture.ts`
- `public/media/reels/.gitkeep`
- `visual-qa/v3.mjs`, `visual-qa/v3/iter-1..4/*` (landing, map, pov, wide-1440, parity-*, results.json)
- `visual-qa/parity/v3-landing.png`, `v3-map.png`, `v3-pov.png`
- From the port (PR #2 work): `src/lib/quality.ts` (+test), `src/lib/hud-metrics.ts` (+test), `src/lib/audience.ts` (+test), `src/components/preview/cinematic-effects.tsx`, `cinematic-overlays.tsx`, `visual-qa/cinematic-tiers.mjs`, `visual-qa/qa-helpers.mjs`, `visual-qa/run-qa.mjs`, `scripts/*`

**Changed:**
- `package.json` (scripts `test` with the new test files, `qa`, `qa:v3`)
- `src/app/globals.css`, `layout.tsx`, `manifest.ts`, `page.tsx`
- `src/app/about/page.tsx`, `compare/page.tsx`, `theatres/page.tsx`, `theatres/[theatreSlug]/page.tsx`
- `src/components/layout/app-shell.tsx`
- `src/components/auditorium/cinema-simulator.tsx`
- `src/components/seat-map/seat-map.tsx`, `screen-arc.tsx`, `seat-legend.tsx`
- `src/components/preview/pov-scene.tsx`, `pov-preview-canvas.tsx`, `pov-metrics-sheet.tsx`, `compare-seat-panel.tsx`, `cinematic-effects.tsx`
- `src/components/theatre/geometry-confidence-badge.tsx`, `theatre-card.tsx`, `auditorium-card.tsx`
- `src/components/ui/badge.tsx`
- `src/lib/audience.ts`, `audience.test.ts`, `media-config.ts`, `media-manifest.ts`
- `visual-qa/qa-helpers.mjs`, `run-qa.mjs`, `transition-polish-check.mjs`
- `PROJECT_MASTER_CONTEXT.md`

**Deleted:**
- `src/components/layout/site-header.tsx`, `site-footer.tsx`, `brand.tsx`
- `src/components/seat-map/seat-row.tsx`, `seat-node.tsx`
- `src/components/landing/discovery-directory.tsx`, `hero-visual.tsx`
- `src/components/auditorium/auditorium-specs.tsx`
- `src/components/ui/skeleton.tsx`, `empty-state.tsx`
- `src/hooks/use-media-query.ts`
- `visual-qa/capture.mjs`

**Untouched (protected):** `src/lib/geometry.ts`, `src/store/seat-selection.ts`, `src/lib/seat-url.ts`, `src/data/*`, `src/types/*`.

---

## 10. Process problems and how they were corrected

| Problem | Correction |
|---|---|
| A minutes-long foreground wait loop on QA looked like a hang ("you are getting stuck") | Long jobs moved to the background; saved as a standing rule |
| One QA command blocked for 8 minutes in v3 (old scripts hanging on stale selectors) | Killed it; ran scripts one at a time with timeouts; fixed the selectors |
| `pgrep -f`/`pkill -f` patterns matched and killed the agent's own shell | Use `pgrep -x next-server` or `pgrep -f '^next-server'` and kill by PID |
| numpy not installed | Rewrote the reference tools in pure PIL (box-resize trick for row/column means) |
| Phone 2 crop detected too wide | Compute it centred between phones 1 and 3 |
| `@/` imports failed in ad-hoc Node scripts | Small alias loader (`--import alias.mjs`) |
| Vercel CLI hang and missing auth | Killed the stuck link; the user re-ran `npx vercel login`; output parsed with `grep '^{'` |
| The 7-viewport SwiftShader run exceeded its 240 s cap | Not a failure; replaced by a targeted 320/375 check, then stopped at the user's request |
| User: "leave quality check I can view it" | Stopped the QA suite; pushed after the fast gates; future default is gates, push, and the user reviews on Vercel |

---

## 11. How to run, test and view

```bash
npm ci
npm run dev                 # http://localhost:3000
npm run typecheck && npm test && npm run lint
npm run build
npm run qa:v3               # "/" → Prasads → K12 → POV at 390×844 @3x + 1440 column; writes visual-qa/v3/iter-latest and visual-qa/parity
QA_ITER=5 npm run qa:v3     # label a new iteration
npm run qa                  # full older suite (slow under SwiftShader)
```

- Direct links:
  - `/theatres/prasads-multiplex-abids/screen-4-large-screen?seat=K12`
  - add `&quality=low|medium|high` to force a tier
- Optional screen poster: put a JPG at `public/media/reels/poster-leviathan.jpg`. It is detected on the server, cover-fitted and used automatically.
- Live:
  - Production (main): https://cinema-pov-two.vercel.app
  - Latest branch (`feat/ui-v3`, Vercel login): https://cinema-pov-latest.vercel.app
  - PRs: #1 (superseded), #2 (cinematic, stacked on #1), #3 (v3.1 → main)

---

## 12. What is still open

- **Your review** of PR #3 on Vercel, plus any visual corrections you list.
- **`cinematic-tiers.mjs`** was not re-run on v3 (skipped at your request), so the draw-call numbers are from PR #2 plus the estimated additions (beam rays +1).
- **Real-device performance** (iOS Safari, low-end Android) has not been verified; only SwiftShader was used.
- **A poster image** (`poster-leviathan.jpg`) still needs a licensed or self-made file.
- **Secondary pages** (`/about`, `/compare`, `/theatres`) use the new tokens and have no uppercase or mint, but they are not redesigned in the v3 layout.
- **PR #1 and PR #2** are still open. #1 is superseded by #3, and #2's work is included in #3 through the port. Closing or merging them is your call; I never merge or close.
- **Prompt C** (`feat/screen-content`: screen content, geometry v2, room view, offline PWA) has not started. It should now be based after v3.
- **CP-001** (no verified geometry or provenance), CP-005–CP-011 and CP-013 remain as listed in the master context.
