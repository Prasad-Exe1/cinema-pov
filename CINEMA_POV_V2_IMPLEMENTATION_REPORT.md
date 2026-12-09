# Cinema POV V2 Implementation Report

> Implementation date: 2026-11-10  
> Baseline commit: `ff463a58eed2632433e8e6a3855f780b6292367b` plus the pre-existing uncommitted Cinema POV working tree  
> Product rule: Cinema POV is a sightline simulator, not a booking platform.

## 1. Executive Summary

Cinema POV V2 replaces the mounted booking-style auditorium screen with one canonical, mobile-first simulator. The new experience begins with a restrained, zoomable overhead seat map and moves into a physically seated 3D auditorium. The selected seat controls the camera's metre-based position, side seats retain visible off-axis displacement, and the user can look around without leaving the seat.

The implementation removes fictional prices, dates, showtimes, checkout notices, booking actions, and live-availability language. Geometry confidence and source assumptions are now visible in the active map and preview. A/B comparison is reconnected to the mounted route through one Zustand state machine.

The 3D environment was rebuilt around neutral graphite materials, tiered platforms, physical aisles, a complete room shell, curved-screen support, and substantially improved instanced cinema chairs. Separate camera paths now handle initial entry, seat switching, reset, and exit.

## 2. Architecture Changes

- `CinemaSimulator` is now the active auditorium controller.
- `useSeatSelection` is the single authoritative state model for map, entry, preview, seat switching, comparison, and exit.
- The map remains mounted underneath the preview, preserving its horizontal scroll and zoom state.
- The WebGL world remains dynamically imported through `PovPreviewCanvas` and stays mounted while switching A/B or neighboring seats.
- Camera motion receives an explicit `enter`, `switch`, `exit`, or `settled` mode.
- Geometry calculations remain outside React and now expose physical screen-edge points.
- The previous booking component and disconnected preview controller were removed rather than hidden.

## 3. Files Modified

- `README.md`
- `package.json`
- `tsconfig.json`
- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/components/auditorium/auditorium-experience.tsx`
- `src/components/preview/pov-preview-canvas.tsx`
- `src/components/preview/pov-scene.tsx`
- `src/components/preview/pov-metrics-sheet.tsx`
- `src/components/preview/compare-seat-panel.tsx`
- `src/components/seat-map/seat-map.tsx`
- `src/components/seat-map/seat-node.tsx`
- `src/components/seat-map/seat-legend.tsx`
- `src/lib/geometry.ts`
- `src/store/seat-selection.ts`

## 4. Files Added

- `src/components/auditorium/cinema-simulator.tsx`
- `src/lib/geometry.test.ts`
- `src/store/seat-selection.test.ts`
- `CINEMA_POV_V2_IMPLEMENTATION_REPORT.md`

## 5. Files Removed

- `src/components/booking/cinema-booking-experience.tsx`
- `src/components/preview/seat-preview-panel.tsx`
- `src/components/seat-map/seat-selection-summary-bar.tsx`

The removed files represented the booking-oriented local-state flow and the disconnected legacy preview controller. Useful behavior was integrated into the canonical simulator before removal.

## 6. 3D Rendering Improvements

- Replaced invented burgundy/red decor with neutral graphite and near-black materials.
- Retained a complete screen wall, side walls, rear wall, ceiling, and floor.
- Rebuilt row platforms with metre-based row spacing and rise.
- Added side and central aisle surfaces derived from room and seat-gap geometry.
- Simplified lighting to screen spill, restrained ambient separation, and a faint rear fill.
- Kept `frameloop="demand"`, capped DPR, no shadows, no post-processing, and explicit invalidation.
- Kept the projection artwork original and static so it does not restart or change during viewpoint switching.
- Preserved WebGL fallback behavior and client-only dynamic loading.

## 7. Seat Geometry Changes

The original box-based chair field was replaced with shared rounded procedural geometry and instanced batches:

- Sculpted rounded cushion.
- Thick padded backrest with a separate dark rear shell.
- Rounded headrest.
- Two proportioned armrests.
- Central support column.
- Floor attachment/base plate.
- Category-aware width and depth scaling for premium and recliner seats.
- Neutral category shading rather than red category colors.
- Dedicated floor-space marker for wheelchair positions instead of rendering an ordinary chair.

Seat width is derived from `room.seatWidthM` and constrained against `room.seatSpacingM`. Position, row elevation, and depth come from the same auditorium geometry used by the camera and metrics.

## 8. Camera Transition Implementation

The camera controller supports four deterministic motion modes:

1. **Enter:** a cubic Bézier path descends from the room overview to the selected eye position.
2. **Switch:** a shorter quadratic path moves between seats with a controlled lift, avoiding a full repeated descent.
3. **Exit:** the camera travels coherently back toward the overview before the map is revealed.
4. **Settled:** camera position remains fixed at the selected eye point while orientation is user-controlled.

Every animation cancels its prior `requestAnimationFrame` when interrupted or unmounted. Rapid seat changes therefore replace the destination rather than leaving stale camera loops. Reduced-motion users jump directly to the target state.

The virtual lens remains fixed at a 58-degree vertical field of view for all seats.

## 9. Geometry Corrections

- Horizontal screen extent now uses the angular difference between actual left- and right-edge bearings in plan view.
- Vertical extent uses the angle between actual top- and bottom-edge vectors from the eye point.
- Off-axis seats no longer reuse a centered `2 × atan(width / 2d)` approximation.
- Curved screens expose physical edge points based on configured arc radius.
- The renderer builds a tessellated curved screen with preserved UV mapping when `screen.curvature.type` is `curved`.
- Default camera orientation is neutral-forward: `[seat.x, screenCenterY, 0]`. It does not secretly rotate side seats toward `[0, screenCenterY, 0]`.
- Camera position remains `[seat.xM, eyeHeight, rowDistance]` in metre-based world coordinates.

## 10. UI/UX Improvements

- Replaced neon-green selection with off-white high-contrast selection.
- Removed the large booking/showtime composition.
- Preserved the restrained curved screen indicator and physical width label.
- Added horizontal panning, wheel/control zoom, pinch zoom, and reset zoom.
- Increased default map seat size while retaining a dense floor-plan overview.
- Preserved metre-relative aisle widths.
- Added a compact mobile metrics sheet that starts collapsed so the 3D view dominates.
- Added a dedicated desktop metrics/compare rail rather than stretching the mobile sheet.
- Added a geometry details drawer with screen dimensions, row spacing/rise, source notes, and renderer assumptions.
- Added live-region announcements for preview, comparison, and sharing actions.
- Removed obsolete booking CSS.

## 11. Removed Booking-Related Functionality

Removed from active code:

- Hardcoded showtimes.
- Fictional date.
- Euro prices and `seatPrice()` logic.
- “Book” and “Continue” actions.
- Checkout-ready toast and confirmation state.
- “Taken” language implying live inventory.
- Booking-specific desktop marketing rail.

Dataset exclusions still exist as demonstration states, but the active legend and labels call them “Sample excluded” and explicitly state that availability is not live.

## 12. New Interactions

- Select a seat and enter POV immediately.
- Drag on mobile or desktop to look around while staying at the seat.
- Use arrow keys when the canvas is focused to look around.
- Reset orientation smoothly.
- Move to previous or next selectable seat without returning to the map.
- Return to the map with a reverse spatial transition.
- Use browser Back to exit the preview.
- Open auditorium geometry/source details.
- Share a seat-specific URL through Web Share or clipboard fallback.
- Start A/B comparison, choose Seat B on the map, and switch viewpoints with a short camera move.
- Replace Seat B or exit comparison.
- Pan, pinch, wheel/control zoom, and reset the seat map.

## 13. State-Management Changes

`src/store/seat-selection.ts` now owns:

- Auditorium identity.
- Primary seat.
- Comparison seat.
- Comparison mode.
- Active A/B slot.
- Interaction phase.
- Transition token used to make rapid changes deterministic.

Phases are `map`, `selecting`, `entering`, `preview`, `switchingSeat`, `comparing`, and `exiting`. No mounted component maintains a second seat-selection model.

## 14. Performance Optimizations

- One WebGL canvas remains alive while changing seats or A/B viewpoints.
- Chair components use shared geometry and instanced draw calls.
- Static screen texture is created once per screen dimensions and disposed on unmount.
- Custom rounded geometries are disposed on unmount.
- Camera animation frames are canceled before replacement and on unmount.
- Render loop remains demand-driven outside interaction/transition frames.
- Device pixel ratio remains capped at 1.5.
- No bloom, depth of field, motion blur, video decode, shadow maps, or external 3D assets were added.

No FPS or GPU-memory claims are made because representative device profiling was not available.

## 15. Tests Added

### Geometry tests

`src/lib/geometry.test.ts` verifies:

- Row distance.
- Row eye elevation.
- Seat-dependent camera coordinates.
- Neutral-forward orientation target.
- Analytic center-seat horizontal extent.
- Off-centre edge-bearing behavior.
- Eye-height-dependent vertical extent.
- Curved-screen edge symmetry and audience-facing depth.

### Interaction-state tests

`src/store/seat-selection.test.ts` verifies:

- Map-to-preview lifecycle.
- Rapid seat changes retain only the latest destination.
- A/B comparison preserves Seat A and selects Seat B.
- Active comparison slot switching.
- Return-to-map preserves selected seats.

The tests use Node's built-in test runner and require no additional package.

## 16. Commands Executed and Results

| Command | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm test` | PASS |
| `npm run build` | PASS on the first full V2 production build; all 16 static pages generated |
| Production route smoke requests | PASS: 200 for `/`, `/theatres`, theatre, auditorium, `/compare`, `/about`; 404 for missing route |
| Later repeated `npm run build` | Environment-limited: Turbopack CSS worker hit `EPERM` while binding an internal port, including after escalation. This is the same sandbox-specific failure recorded before V2. |

The successful production build occurred after the full runtime implementation and before the final test-file/documentation additions. Typecheck, lint, and both test files pass after all source changes. The later build failure is explicitly not reported as an application compile error.

## 17. Visual Verification

No Chromium, Chrome, Firefox, or Playwright browser binary was available from the workspace shell, and the supplied reference screenshots were not present as local files. Therefore, automated screenshots at the requested viewport matrix could not be captured in this run.

Code-level responsive review covered mobile collapsed sheets, safe-area insets, desktop side rail, horizontal map overflow, zoom controls, fixed canvas sizing, and focus behavior. HTTP route rendering and production compilation were verified, but final visual/device review remains required.

## 18. Known Remaining Limitations

- Current Hyderabad records remain estimated or concept data, not surveys.
- Screen orientation/yaw/tilt is not represented in the schema.
- No columns, balcony overhangs, occupants, or line-of-sight occlusion model.
- Row spacing/rise remain uniform per auditorium.
- Recliners have visual proportion differences but no articulated footrest/recline state.
- Free-look has no gyroscope mode by design.
- Static landscape content is not animated.
- Share URLs include a seat query parameter, but server initialization does not yet restore that parameter after refresh.
- No measured mobile frame-rate results.
- TV-specific remote focus has not been implemented.
- Visual regression and browser E2E suites are not installed.

## 19. Items Not Completed

- Screenshot matrix at 320×568, 375×812, 390×844, 768×1024, 1440×900, and 1920×1080.
- Real-device mobile GPU profiling.
- Side-by-side dual-canvas desktop comparison; V2 intentionally uses one efficient A/B canvas.
- URL-restored seat state.
- Animated projection content.
- Venue-verified geometry or appearance.
- Full TV/remote interaction mode.

These omissions do not block the core map → POV → free-look → switch/compare → map experience, but they should not be represented as complete.

## 20. Recommended Next Engineering Milestone

Add Playwright-based interaction and visual coverage against a supported local browser, then profile the 3D scene on representative low- and mid-range Android devices. The suite should exercise the six required viewport classes, capture front/middle/rear and center/side seats, verify browser Back/focus restoration, and measure frame timing during entry and seat switching. Use those measurements to tune chair segment counts, DPR, and decorative panel density rather than adding speculative visual effects.
