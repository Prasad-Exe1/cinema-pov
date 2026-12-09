# Cinema POV Final Design Implementation

## 1. Summary

Cinema POV now uses the approved Cinematic Graphite visual language across its three primary stages: Discover, Select, and Experience. The implementation is a restyling and interaction refinement of the existing application, not a replacement simulator. Existing theatre data, seat identifiers, URL behavior, geometry calculations, physical camera placement, comparison state, and the React Three Fiber auditorium remain the sources of truth.

The supplied three-screen reference was not available as a standalone image file in the workspace during implementation. Fidelity was therefore evaluated against the detailed visual specification in the implementation prompt and actual browser captures.

## 2. Reference fidelity assessment

The implementation reproduces the described reference characteristics:

- A compact, typography-led discovery screen on a near-black background.
- Graphite theatre cards, a rounded metallic search field, and a silver primary action.
- A technical dot-based seat map with a cool curved screen guide, amber selection, and a seat-to-screen sightline.
- A rounded selection sheet showing the actual selected seat and calculated distance.
- A screen-dominant first-person experience with cool projection light, dark neutral seating, compact metrics, and three primary toolbar actions.
- Responsive compositions rather than artificial phone frames or a three-phone desktop mockup.

The physical 3D view intentionally remains constrained by the existing auditorium geometry. No camera or screen value was distorted to imitate a static composition.

## 3. Design tokens and shared component changes

`src/app/globals.css` defines the graphite palette and reusable metallic treatments. Principal values include:

| Token/role | Value |
|---|---:|
| Background | `#090b0c` |
| Black | `#050607` |
| Surface | `#16191a` |
| Raised surface | `#222526` |
| Hover/elevated surface | `#2d3031` |
| Primary text | `#f4f4f2` |
| Secondary text | `#b5b7b7` |
| Muted text | `#858a8b` |
| Border | `#343839` |
| Subtle border | `#25292a` |
| Amber selection | `#f2a04a` |
| Amber secondary | `#d88c40` |
| Cool projection | `#c7d9e0` |

The shared `.metal-surface` and `.metal-action` treatments use restrained tonal gradients, borders, inset highlights, and directional shadows. They do not use heavy blur or glassmorphism. Seat controls retain large interaction boxes while presenting small visual dots through pseudo-elements.

`src/components/layout/site-header.tsx` was changed to a compact centered brand treatment with discreet navigation. Existing Theatre, Compare, and Method destinations remain available.

## 4. Discovery-page changes

`src/app/page.tsx` now leads with the exact product statement, **Know your view before you book.**, concise explanatory text, functional search, theatre cards, and a real auditorium CTA. The lower product journey and complete theatre directory remain present, so the focused opening does not remove access to existing content.

`src/components/landing/discovery-directory.tsx` was added as a client component. It:

- Filters the existing theatre/auditorium dataset by venue, area, district, auditorium name, and format.
- Shows two compact cards by default and all matching records during search.
- Uses actual auditorium routes and geometry-confidence values.
- Provides a route to all Hyderabad theatres and a primary action to a supported auditorium.
- Makes no booking, pricing, showtime, or live-availability claim.

## 5. Seat-map visual changes

`src/components/seat-map/seat-map.tsx`, `src/components/seat-map/seat-node.tsx`, and the seat styles in `src/app/globals.css` implement the Select reference state while retaining the existing map engine.

- Seats are rendered as compact graphite dots, but their interactive controls remain substantially larger than the visible marks.
- Actual rows, blocks, aisles, categories, accessible positions, exclusions, IDs, keyboard behavior, zoom, pan, and pinch behavior are preserved.
- The cool screen arc remains aligned with the auditorium's forward orientation.
- The selected seat uses an amber marker and readable identifier.
- A resize- and scroll-aware sightline starts at the selected seat's rendered map position and points toward the screen plane. It follows zoom/pan transforms and has `pointer-events: none`.
- The sightline uses the same straight-forward convention as the existing POV target instead of implying an unsupported measurement to screen center.

`src/components/auditorium/cinema-simulator.tsx` supplies the rounded selection surface. Its title and distance are derived from the staged seat and geometry metrics. **Experience POV** invokes the pre-existing map-to-first-person camera transition.

## 6. POV visual changes

The Experience state in `src/components/auditorium/cinema-simulator.tsx` now provides:

- A dynamic `{seatId} Perspective` title.
- A compact strip for calculated distance, vertical angle, and left/center/right position.
- Primary actions for Rotate Camera, A/B Compare, and Share View.
- Clear share success/failure announcements.
- Continued access to previous/next seat, change seat, reset view, details, confidence, and full metrics.
- A mobile bottom sheet and a desktop details rail, each retaining the existing comparison and geometry information.

Rotate Camera focuses the WebGL canvas and announces available drag/keyboard controls; it does not substitute a fake rotation animation. Share View continues to use the canonical seat URL.

## 7. Material and lighting updates

`src/components/preview/pov-scene.tsx` received appearance-only adjustments:

- Neutral near-black room and chair materials with restrained roughness differences.
- Cool fog/background and projection-light spill.
- A brighter original procedural projection with a static geometry-correct screen surface.
- A subdued amber selected-seat marker.
- Balanced exposure and deeper foreground silhouettes produced by the existing chair meshes.
- Projection animation pauses while the scene is inactive.

No fabricated audience bodies were added. The visible foreground forms are the existing physical seat geometry.

## 8. Transition updates

The existing spatial camera transition remains authoritative. Its physical start/end positions, target, FOV behavior, interruption handling, history semantics, and reduced-motion path were not replaced. UI changes coordinate the journey by staging a map selection first, then starting the existing transition when **Experience POV** is pressed.

Deep-linked seat URLs still restore a first-person view. Comparison selection continues to enter the appropriate POV state. Reduced-motion users can enter and exit without being forced through the full cinematic travel.

## 9. Files modified for this redesign

- `src/app/globals.css`
- `src/app/page.tsx`
- `src/components/layout/site-header.tsx`
- `src/components/auditorium/cinema-simulator.tsx`
- `src/components/seat-map/seat-map.tsx`
- `src/components/seat-map/seat-node.tsx`
- `src/components/preview/pov-scene.tsx`
- `src/store/seat-selection.ts`
- `src/store/seat-selection.test.ts`
- `visual-qa/capture.mjs`
- `visual-qa/interaction-check.mjs`
- `visual-qa/transition-polish-check.mjs`

The repository already contained unrelated and earlier uncommitted work. This implementation did not discard or normalize that worktree.

## 10. Files added for this redesign

- `src/components/landing/discovery-directory.tsx`
- `visual-qa/final-design-check.mjs`
- `CINEMA_POV_FINAL_DESIGN_IMPLEMENTATION.md`
- Browser captures and results under `visual-qa/final-design/`

## 11. Existing functionality preserved

Verified or retained by direct code continuity:

- Theatre and auditorium discovery routes and canonical data.
- Seat IDs, real map records, categories, exclusions, blocks, aisles, and accessible positions.
- Mouse, touch, pinch, zoom, pan, and keyboard map interaction.
- Physical selected-seat camera placement and existing geometry metrics.
- Overhead-to-POV travel, free-look, orientation reset, seat switching, and interrupted-transition handling.
- A/B comparison, swap/switch state, and compare route access.
- Shareable seat query parameters, browser Back behavior, and deep-link restoration.
- Geometry confidence and detail surfaces.
- Reduced-motion behavior, focus management, live announcements, and WebGL failure handling.

No changes were made to `src/lib/geometry.ts`, `src/types/cinema.ts`, or `src/data/`; the geometry and dataset therefore retain their existing meaning.

## 12. Functional regressions discovered

No application regression was found in final browser checks. An initial QA assertion found two Prasads links because the homepage intentionally retains both the new search result and the complete lower directory. The test was corrected to scope its assertion to the search-results region; the application behavior itself was correct.

The new staged-selection interaction is intentional: selecting a normal map seat updates the selection panel, and the explicit **Experience POV** action starts the existing transition. Deep-link and comparison entry behavior remains immediate where required.

## 13. Accessibility findings

- Visible seat dots do not reduce the existing button hit areas.
- Seat names remain available through accessible labels and keyboard selection.
- Focus outlines and focus trapping remain present.
- Rotate Camera focuses the canvas and exposes instructions through a live region.
- Share outcomes are announced.
- Selected seats remain distinguishable by brightness, marker size, and text, not amber color alone.
- Reduced-motion behavior passed browser verification.
- Small muted technical copy is secondary information; primary actions and values retain substantially stronger contrast.

## 14. Responsive testing

The production build was checked at `320×568`, `375×812`, `390×844`, `430×932`, `768×1024`, `1440×900`, and `1920×1080`. For Discover, Select, and POV at every size, both `body.scrollWidth` and `documentElement.scrollWidth` matched the viewport width. No horizontal overflow was detected.

Mobile uses a safe-area-aware bottom selection/metrics surface. Desktop uses a controlled discovery column, wider map composition, and a dedicated POV metrics rail rather than scaling the phone interface.

## 15. Browser screenshots

- `visual-qa/final-design/screenshots/mobile-discover.png`
- `visual-qa/final-design/screenshots/mobile-select-G10.png`
- `visual-qa/final-design/screenshots/mobile-experience-G10.png`
- `visual-qa/final-design/screenshots/desktop-discover.png`
- `visual-qa/final-design/screenshots/desktop-select-G10.png`
- `visual-qa/final-design/screenshots/desktop-experience-G10.png`
- Machine-readable browser results: `visual-qa/final-design/results.json`

The captures were manually inspected after generation. The original reference bitmap was unavailable in the workspace, so no pixel-difference measurement was possible.

## 16. Verification commands and results

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` | Passed; geometry, seat URL, and selection-store suites, including staged selection |
| `npm run lint` | Passed |
| `npm run build` | Passed with Next.js 16.4.6; 16 routes generated |
| `CINEMA_POV_BASE_URL=http://127.0.0.1:3100 node visual-qa/final-design-check.mjs` | Passed after correcting test scoping; all seven viewport sizes, primary interactions, comparison, history, reduced motion, and console checks |
| `CINEMA_POV_BASE_URL=http://127.0.0.1:3100 node visual-qa/interaction-check.mjs` | Passed; valid/invalid seat URLs, browser Back, reduced motion, and A/B comparison; no console errors |
| `CINEMA_POV_BASE_URL=http://127.0.0.1:3100 node visual-qa/transition-polish-check.mjs` | Passed; transition artifacts written to `visual-qa/final/transition-polish/` |

The browser run used headless Chromium against `next start`, not only component or static inspection. Its captured interaction result is the source of truth for the last row.

## 17. Known limitations

- Exact pixel matching could not be measured because the reference image was not exposed as a file.
- Auditorium geometry is still explicitly described by the dataset's existing confidence status; visual polish does not increase its real-world accuracy.
- The cool screen content is an original procedural visual, not video footage. This avoids licensing and playback overhead but cannot reproduce an unspecified reference frame exactly.
- WebGL rendering can vary slightly by browser, GPU, color profile, and software renderer.
- Browser verification used Chromium. Firefox and Safari were addressed through standards-based implementation and existing project compatibility, but were not executable in this environment.

## 18. Remaining differences from the reference

- The real data-driven seat layouts determine row count, aisle geometry, and selected identifiers rather than the illustrative grid in the reference.
- The application keeps secondary metrics, confidence, seat navigation, reset, comparison, and geometry details reachable even when those controls are absent from the three-screen composition.
- Desktop intentionally uses a wide map and metrics rail instead of placing simulated phones side by side.
- The 3D screen perspective, apparent scale, and elevation vary with the selected physical seat and are not art-directed per screenshot.

These differences preserve product honesty, accessibility, and the existing simulation contract while following the approved visual direction as closely as the implementation permits.
