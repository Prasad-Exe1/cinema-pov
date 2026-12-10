"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Hand,
  Link2,
  Map as MapIcon,
  RefreshCcw,
  Shuffle,
  Video,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CompareSeatPanel } from "@/components/preview/compare-seat-panel";
import { PovMetricsSheet } from "@/components/preview/pov-metrics-sheet";
import {
  PovPreviewCanvas,
  preloadPovScene,
} from "@/components/preview/pov-preview-canvas";
import { SeatMap } from "@/components/seat-map/seat-map";
import {
  deriveSeatMetrics,
  getSeatById,
  getSelectableSeats,
} from "@/lib/geometry";
import {
  describeSeatPosition,
  formatHudDistance,
  formatVerticalAngle,
  getTheatreShortName,
} from "@/lib/hud-metrics";
import { buildSeatViewUrl, readSeatIdFromLocation } from "@/lib/seat-url";
import { cn } from "@/lib/utils";
import { useSeatSelection } from "@/store/seat-selection";
import { getActiveSeatId } from "@/store/seat-selection";
import type { OverlayMedia } from "@/lib/media-config";
import type { Auditorium, PreviewMetrics, Seat, Theatre } from "@/types/cinema";

const ease = [0.22, 1, 0.36, 1] as const;
const sheetSpring = { type: "spring", damping: 30, stiffness: 320, mass: 0.9 } as const;

export function CinemaSimulator({
  theatre,
  auditorium,
  media = {},
}: {
  theatre: Theatre;
  auditorium: Auditorium;
  media?: OverlayMedia;
}) {
  const reduceMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const lastSeatTriggerRef = useRef<HTMLElement | null>(null);
  const historyPreviewRef = useRef(false);
  const urlRestoredRef = useRef(false);
  const [metricsExpanded, setMetricsExpanded] = useState(false);
  const [resetViewToken, setResetViewToken] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const [dragHintToken, setDragHintToken] = useState(0);

  const state = useSeatSelection();
  const {
    initialize,
    selectSeat,
    previewSeat,
    beginEntering,
    selectCompareSeat,
    startCompare,
    cancelCompare,
    replaceCompareSeat,
    setActiveSlot,
    returnToMap,
    finishTransition,
  } = state;

  useEffect(() => initialize(auditorium.id), [auditorium.id, initialize]);

  useEffect(() => {
    // Keep the shared screen transition continuous: fetch the 3D scene while
    // the user is studying the map instead of waiting for the seat click.
    const windowWithIdle = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    let cancelled = false;
    const warmScene = () => {
      if (!cancelled) void preloadPovScene();
    };
    const idleHandle = windowWithIdle.requestIdleCallback?.(warmScene, { timeout: 900 });
    const timeoutHandle = idleHandle === undefined
      ? window.setTimeout(warmScene, 180)
      : undefined;

    return () => {
      cancelled = true;
      if (idleHandle !== undefined) windowWithIdle.cancelIdleCallback?.(idleHandle);
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
  }, []);

  useEffect(() => {
    if (state.auditoriumId !== auditorium.id || urlRestoredRef.current) return;
    urlRestoredRef.current = true;
    const seatId = readSeatIdFromLocation(window.location);
    if (!seatId) return;
    const restoredSeat = getSeatById(auditorium, seatId);
    const baseUrl = buildSeatViewUrl(window.location, null);
    if (!restoredSeat || restoredSeat.availability !== "available") {
      window.history.replaceState(window.history.state, "", baseUrl);
      return;
    }
    window.history.replaceState({ cinemaPovMap: true }, "", baseUrl);
    window.history.pushState(
      { cinemaPovPreview: true },
      "",
      buildSeatViewUrl(window.location, restoredSeat.id),
    );
    historyPreviewRef.current = true;
    previewSeat(restoredSeat.id);
  }, [auditorium, previewSeat, state.auditoriumId]);

  useEffect(() => {
    if (state.phase !== "selecting") return;
    beginEntering();
  }, [beginEntering, state.phase, state.transitionToken]);

  useEffect(() => {
    if (state.phase !== "exiting") return;
    const timeout = window.setTimeout(
      finishTransition,
      reduceMotion ? 120 : 1400,
    );
    return () => window.clearTimeout(timeout);
  }, [finishTransition, reduceMotion, state.phase, state.transitionToken]);

  const previewVisible = state.phase !== "map";
  const activeSeatId = getActiveSeatId(state);
  const activeSeat = getSeatById(auditorium, activeSeatId);
  const primarySeat = getSeatById(auditorium, state.primarySeatId);
  const compareSeat = getSeatById(auditorium, state.compareSeatId);
  const primaryMetrics = primarySeat
    ? deriveSeatMetrics(auditorium, primarySeat)
    : null;
  const compareMetrics = compareSeat
    ? deriveSeatMetrics(auditorium, compareSeat)
    : null;

  const selectableSeats = useMemo(
    () => getSelectableSeats(auditorium),
    [auditorium],
  );
  const activeSeatIndex = activeSeat
    ? selectableSeats.findIndex((seat) => seat.id === activeSeat.id)
    : -1;
  const renderSeat = activeSeat ?? selectableSeats[Math.floor(selectableSeats.length / 2)];

  const selectFromMap = useCallback(
    (seat: Seat) => {
      lastSeatTriggerRef.current = document.activeElement as HTMLElement;
      setMetricsExpanded(false);
      if (state.compareMode && !state.compareSeatId) {
        selectCompareSeat(seat.id);
        setAnnouncement(`Comparing seat ${state.primarySeatId} with ${seat.id}`);
        return;
      }
      selectSeat(seat.id);
      setAnnouncement(`Selected seat ${seat.id}. Use Experience POV to enter the auditorium.`);
    },
    [selectCompareSeat, selectSeat, state.compareMode, state.compareSeatId, state.primarySeatId],
  );

  const handleReturnToMap = useCallback(() => {
    setMetricsExpanded(false);
    if (historyPreviewRef.current) {
      window.history.back();
      return;
    }
    returnToMap();
  }, [returnToMap]);

  const handleStartCompare = useCallback(() => {
    if (historyPreviewRef.current) {
      historyPreviewRef.current = false;
      window.history.back();
    }
    startCompare();
  }, [startCompare]);

  useEffect(() => {
    if (state.phase !== "selecting" && state.phase !== "entering") return;
    if (historyPreviewRef.current) return;
    window.history.pushState(
      { cinemaPovPreview: true },
      "",
      buildSeatViewUrl(window.location, activeSeatId),
    );
    historyPreviewRef.current = true;
  }, [activeSeatId, state.phase]);

  useEffect(() => {
    if (!historyPreviewRef.current || !activeSeatId) return;
    window.history.replaceState(
      { cinemaPovPreview: true },
      "",
      buildSeatViewUrl(window.location, activeSeatId),
    );
  }, [activeSeatId]);

  useEffect(() => {
    function onPopState() {
      if (!historyPreviewRef.current) return;
      historyPreviewRef.current = false;
      returnToMap();
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [returnToMap]);

  useEffect(() => {
    if (!previewVisible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        handleReturnToMap();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        previewRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleReturnToMap, previewVisible]);

  useEffect(() => {
    if (state.phase !== "map") return;
    lastSeatTriggerRef.current?.focus();
  }, [state.phase]);

  function switchToOffset(offset: number) {
    if (activeSeatIndex < 0 || selectableSeats.length === 0) return;
    const nextIndex =
      (activeSeatIndex + offset + selectableSeats.length) % selectableSeats.length;
    previewSeat(selectableSeats[nextIndex].id);
  }

  async function shareView() {
    if (!activeSeat) return;
    const url = new URL(window.location.href);
    url.searchParams.set("seat", activeSeat.id);
    const data = {
      title: `${auditorium.name} · Seat ${activeSeat.id}`,
      text: `Cinema POV from row ${activeSeat.rowLabel}, seat ${activeSeat.number}. Demo geometry, not venue-verified.`,
      url: url.toString(),
    };
    try {
      if (navigator.share) {
        await navigator.share(data);
        setAnnouncement("Seat view shared");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(data.url);
        setAnnouncement("Seat view link copied");
      } else {
        setAnnouncement("Sharing is unavailable on this device");
      }
    } catch {
      setAnnouncement("Sharing was cancelled or unavailable");
    }
  }

  // Rotate Camera: recentre free-look, focus the canvas for arrow keys and
  // show a short drag hint.
  function focusFreeLook() {
    setResetViewToken((value) => value + 1);
    setDragHintToken((value) => value + 1);
    previewRef.current?.querySelector<HTMLCanvasElement>("canvas")?.focus();
    setAnnouncement("View recentred. Drag to look around or use the arrow keys.");
  }

  useEffect(() => {
    if (dragHintToken === 0) return;
    const timeout = window.setTimeout(() => setDragHintToken(0), 2600);
    return () => window.clearTimeout(timeout);
  }, [dragHintToken]);

  return (
    <main className="app-screen bg-background text-ink">
      <motion.div
        initial={false}
        animate={
          reduceMotion
            ? { opacity: previewVisible ? 0 : 1 }
            : previewVisible && state.phase !== "exiting"
              ? { opacity: 0, rotateX: 50, scale: 0.9, y: 48 }
              : { opacity: 1, rotateX: 0, scale: 1, y: 0 }
        }
        transition={
          state.phase === "exiting"
            ? { duration: reduceMotion ? 0.12 : 0.62, delay: reduceMotion ? 0 : 0.62, ease }
            : { duration: reduceMotion ? 0.12 : 0.58, ease: [0.55, 0, 0.3, 1] }
        }
        style={{ transformPerspective: 1100, transformOrigin: "50% 72%" }}
        className={cn(
          "flex h-full flex-col pb-[calc(var(--map-sheet-h)+max(env(safe-area-inset-bottom),6px))] [--map-sheet-h:226px]",
          previewVisible && "pointer-events-none",
        )}
        aria-hidden={previewVisible}
      >
        <MapHeader theatre={theatre} auditorium={auditorium} />
        <SeatMap
          auditorium={auditorium}
          primarySeatId={state.primarySeatId}
          compareSeatId={state.compareSeatId}
          compareMode={state.compareMode}
          onSelect={selectFromMap}
        />
      </motion.div>

      {/* Outside the transformed map wrapper so it is positioned against the
          app column, not against a transformed ancestor. */}
      <MapSheet
        hidden={previewVisible}
        exiting={state.phase === "exiting"}
        primarySeat={primarySeat}
        metrics={primaryMetrics}
        compareMode={state.compareMode}
        awaitingCompare={state.compareMode && !compareSeat}
        onPreview={() => primarySeat && previewSeat(primarySeat.id)}
        onCancelCompare={cancelCompare}
      />

      {renderSeat ? (
        <motion.section
          ref={previewRef}
          key="immersive-preview"
          role={previewVisible ? "dialog" : undefined}
          aria-modal={previewVisible ? "true" : undefined}
          aria-label={previewVisible ? `${renderSeat.id} Perspective` : undefined}
          aria-hidden={!previewVisible}
          initial={false}
          animate={{ opacity: state.phase === "map" || state.phase === "exiting" ? 0 : 1 }}
          transition={
            state.phase === "exiting"
              ? { duration: reduceMotion ? 0.12 : 0.42, delay: reduceMotion ? 0 : 0.7, ease: "easeOut" }
              : state.phase === "map"
                ? { duration: 0.2 }
                : { duration: reduceMotion ? 0.12 : 0.4, delay: reduceMotion ? 0 : 0.2, ease: "easeOut" }
          }
          className={cn(
            "fixed inset-0 z-50 overflow-hidden bg-black",
            !previewVisible && "pointer-events-none",
            state.phase === "map" && "invisible",
          )}
        >
          <PovPreviewCanvas
            auditorium={auditorium}
            seat={renderSeat}
            active={previewVisible}
            media={media}
            motionMode={
              state.phase === "exiting"
                ? "exit"
                : state.phase === "switchingSeat" || state.phase === "comparing"
                  ? "switch"
                  : state.phase === "selecting" || state.phase === "entering"
                    ? "enter"
                    : "settled"
            }
            resetViewToken={resetViewToken}
            onTransitionComplete={finishTransition}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-32 bg-gradient-to-b from-black/60 to-transparent" />

          <AnimatePresence>
            {previewVisible && dragHintToken > 0 ? (
              <motion.div
                key={dragHintToken}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.25 }}
                className="pointer-events-none absolute inset-x-0 top-[40%] z-10 flex justify-center"
                aria-hidden="true"
              >
                <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[14px]">
                  <Hand className="size-4 text-muted" /> Drag to look around
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {previewVisible && activeSeat ? (
            <PovTopBar closeButtonRef={closeButtonRef} seat={activeSeat} onBack={handleReturnToMap} />
          ) : null}

          <AnimatePresence>
            {activeSeat &&
            (state.phase === "preview" || state.phase === "comparing" || state.phase === "switchingSeat") ? (
              <PovHud
                key="pov-hud"
                theatre={theatre}
                auditorium={auditorium}
                metrics={deriveSeatMetrics(auditorium, activeSeat)}
                expanded={metricsExpanded}
                setExpanded={setMetricsExpanded}
                compareMode={state.compareMode}
                primaryMetrics={primaryMetrics}
                compareMetrics={compareMetrics}
                activeSlot={state.activeSlot}
                onSlotChange={setActiveSlot}
                onMap={handleReturnToMap}
                onCompare={handleStartCompare}
                onCancelCompare={cancelCompare}
                onReplaceCompare={replaceCompareSeat}
                onShare={shareView}
                onRotate={focusFreeLook}
                onPrevious={() => switchToOffset(-1)}
                onNext={() => switchToOffset(1)}
              />
            ) : null}
          </AnimatePresence>
        </motion.section>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </main>
  );
}

function MapHeader({ theatre, auditorium }: { theatre: Theatre; auditorium: Auditorium }) {
  return (
    <header className="relative shrink-0 px-[18px] pt-[clamp(10px,3.4dvh,29px)]">
      <Link href="/" aria-label="Back to theatres" className="icon-button glass absolute left-[19px] top-[clamp(10px,3.4dvh,29px)] size-[52px]">
        <ChevronLeft className="size-6" strokeWidth={2} aria-hidden="true" />
      </Link>
      <div className="flex h-[52px] items-center justify-center">
        <p className="text-[30px] font-semibold leading-none tracking-[-0.012em]" aria-hidden="true">
          Cinema POV
        </p>
      </div>
      <h1 className="mt-[6px] truncate text-center text-[16px] leading-6 text-muted">
        {theatre.name} / {auditorium.name}
      </h1>
      <div className="h-[clamp(14px,4dvh,34px)]" />
    </header>
  );
}

function MapSheet({
  hidden,
  exiting,
  primarySeat,
  metrics,
  compareMode,
  awaitingCompare,
  onPreview,
  onCancelCompare,
}: {
  hidden: boolean;
  exiting: boolean;
  primarySeat: Seat | null;
  metrics: PreviewMetrics | null;
  compareMode: boolean;
  awaitingCompare: boolean;
  onPreview: () => void;
  onCancelCompare: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const ready = Boolean(primarySeat) && !awaitingCompare;
  const hasSeat = Boolean(primarySeat);
  const title = awaitingCompare
    ? "Choose seat B"
    : primarySeat
      ? `Row ${primarySeat.rowLabel}, Seat ${primarySeat.number}`
      : "Choose a seat";
  const subtitle = awaitingCompare
    ? `Seat A (${primarySeat?.id ?? ""}) stays selected`
    : metrics
      ? `${formatHudDistance(metrics.distanceToScreenM)} from the screen`
      : "Tap any seat to see its view";

  return (
    <motion.div
      initial={false}
      animate={
        hidden
          ? { opacity: 0, y: reduceMotion ? 0 : 60 }
          : { opacity: 1, y: hasSeat || reduceMotion ? 0 : 18 }
      }
      transition={
        hidden || exiting
          ? { duration: reduceMotion ? 0.12 : 0.36, delay: exiting && !reduceMotion ? 0.7 : 0, ease }
          : reduceMotion
            ? { duration: 0.12 }
            : sheetSpring
      }
      className={cn(
        "glass glass-light fixed inset-x-[6px] bottom-[max(env(safe-area-inset-bottom),6px)] z-20 rounded-[34px] px-[21px] pb-[14px] pt-[8px]",
        hidden && "pointer-events-none",
      )}
      aria-hidden={hidden}
      inert={hidden}
    >
      <span className="mx-auto block h-[5px] w-[40px] rounded-full bg-white/25" aria-hidden="true" />
      <div className="mt-[10px] h-[56px] text-center" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={awaitingCompare ? "b" : primarySeat?.id ?? "none"}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
            transition={{ duration: 0.22, ease }}
          >
            <h2 className="truncate text-[27px] font-medium leading-8 tracking-[-0.01em]">{title}</h2>
            <p className="truncate text-[17px] leading-6 text-muted">{subtitle}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      {awaitingCompare ? (
        <button
          type="button"
          onClick={onCancelCompare}
          className="metal-button mt-[16px] flex h-[60px] w-full items-center justify-center text-[20px]"
        >
          Cancel compare
        </button>
      ) : (
        <button
          type="button"
          onClick={onPreview}
          disabled={!ready}
          className="metal-button mt-[16px] flex h-[60px] w-full items-center justify-center gap-2.5 text-[22.5px] tracking-[-0.005em]"
        >
          Experience POV
          <Video className="size-[26px] text-white/45" strokeWidth={1.6} aria-hidden="true" />
        </button>
      )}

      {compareMode && !awaitingCompare ? (
        <button
          type="button"
          onClick={onCancelCompare}
          className="mx-auto mt-[6px] flex h-8 items-center px-3 text-[13.5px] text-muted"
        >
          Exit compare
        </button>
      ) : (
        <p className="mt-[12px] text-center text-[13.5px] leading-5 text-muted/90">
          {awaitingCompare ? "Tap another seat to compare" : "Swap seats to compare"}
        </p>
      )}
    </motion.div>
  );
}

function PovTopBar({
  closeButtonRef,
  seat,
  onBack,
}: {
  closeButtonRef: React.RefObject<HTMLButtonElement | null>;
  seat: Seat;
  onBack: () => void;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: reduceMotion ? 0 : 0.5, ease }}
      className="absolute inset-x-0 top-0 z-10 flex h-[52px] items-center px-[19px] pt-[env(safe-area-inset-top)] [margin-top:clamp(10px,3.4dvh,30px)]"
    >
      <button
        ref={closeButtonRef}
        type="button"
        onClick={onBack}
        className="icon-button glass size-[52px]"
        aria-label="Back to seat map"
      >
        <ChevronLeft className="size-6" strokeWidth={2} aria-hidden="true" />
      </button>
      <div className="flex min-w-0 flex-1 justify-center pr-[52px]">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.h2
            key={seat.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="truncate pl-3 text-[28px] font-bold tracking-[-0.012em] [text-shadow:0_2px_18px_rgba(0,0,0,.55)]"
          >
            {seat.id} Perspective
          </motion.h2>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

type HudProps = {
  theatre: Theatre;
  auditorium: Auditorium;
  metrics: PreviewMetrics;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  compareMode: boolean;
  primaryMetrics: PreviewMetrics | null;
  compareMetrics: PreviewMetrics | null;
  activeSlot: "primary" | "secondary";
  onSlotChange: (slot: "primary" | "secondary") => void;
  onMap: () => void;
  onCompare: () => void;
  onCancelCompare: () => void;
  onReplaceCompare: () => void;
  onShare: () => void;
  onRotate: () => void;
  onPrevious: () => void;
  onNext: () => void;
};

/**
 * Screen 3 HUD: glass metrics strip, three glass actions and a muted venue
 * footer. Tapping the strip opens a glass sheet with the full metrics,
 * previous/next seat, compare table and geometry notes.
 */
function PovHud(props: HudProps) {
  const { theatre, auditorium, metrics, expanded, setExpanded } = props;
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? { opacity: 0 } : { y: "110%" }}
      animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { y: "110%", transition: { duration: 0.3, ease: [0.55, 0, 0.75, 0] } }}
      transition={{ ...sheetSpring, delay: 0.08 }}
      className="absolute inset-x-0 bottom-0 z-20 px-[19px] pb-[max(env(safe-area-inset-bottom),8px)]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

      <AnimatePresence>
        {expanded ? <SeatDetailsSheet key="details" {...props} onClose={() => setExpanded(false)} /> : null}
      </AnimatePresence>

      <div className="relative">
        {props.compareMode ? (
          <CompareSwitch
            primaryMetrics={props.primaryMetrics}
            compareMetrics={props.compareMetrics}
            activeSlot={props.activeSlot}
            onSlotChange={props.onSlotChange}
            onChooseSeat={props.onMap}
          />
        ) : null}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label={`${expanded ? "Hide" : "Show"} seat details for ${metrics.seat.id}`}
          className="block w-full text-left transition-transform active:scale-[0.985]"
        >
          <HudMetricsStrip metrics={metrics} auditorium={auditorium} />
        </button>
        <div className="mt-[12px] grid grid-cols-3 gap-[9px]">
          <HudButton icon={<RefreshCcw className="size-[19px]" strokeWidth={1.8} />} label="Rotate Camera" onClick={props.onRotate} />
          <HudButton
            icon={<Shuffle className="size-[19px]" strokeWidth={1.8} />}
            label={props.compareMode ? "Exit Compare" : "A/B Compare"}
            onClick={props.compareMode ? props.onCancelCompare : props.onCompare}
          />
          <HudButton icon={<Link2 className="size-[19px] -rotate-45" strokeWidth={1.8} />} label="Share View" onClick={props.onShare} />
        </div>
        <p className="mt-[13px] pb-[6px] text-center text-[14.5px] leading-5 text-muted">
          {getTheatreShortName(theatre)} · {theatre.city} · demo geometry
        </p>
      </div>
    </motion.div>
  );
}

function SwapText({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.24 }}
        className={cn("block", className)}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/** Distance · Vertical Angle · Position, split by hairlines. */
function HudMetricsStrip({ metrics, auditorium }: { metrics: PreviewMetrics; auditorium: Auditorium }) {
  const position = describeSeatPosition(metrics, auditorium.seatMap);
  const id = metrics.seat.id;
  return (
    <dl className="glass grid h-[70px] grid-cols-3 rounded-[24px] bg-[linear-gradient(180deg,rgba(53,55,56,.82),rgba(36,36,36,.82))]">
      <HudMetric id={id} label="Distance" value={formatHudDistance(metrics.distanceToScreenM)} />
      <HudMetric id={id} label="Vertical Angle" value={formatVerticalAngle(metrics.verticalPitchDeg)} divider />
      <HudMetric id={id} label="Position" value={position.label} divider />
    </dl>
  );
}

function HudMetric({ id, label, value, divider = false }: { id: string; label: string; value: string; divider?: boolean }) {
  return (
    <div className="relative flex min-w-0 flex-col items-center justify-center px-1 text-center">
      {divider ? <span aria-hidden="true" className="absolute inset-y-[14px] left-0 w-px bg-white/[0.14]" /> : null}
      <dt className="truncate text-[15px] leading-5 text-muted">{label}:</dt>
      <dd className="mt-[3px] truncate text-[22.5px] font-medium leading-7 tracking-[-0.01em]">
        <SwapText id={id}>{value}</SwapText>
      </dd>
    </div>
  );
}

function HudButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass flex h-[63px] flex-col items-center justify-center gap-[6px] rounded-[20px] bg-[rgba(24,25,27,.55)] text-[14.5px] leading-4 transition-transform active:scale-[0.97]"
    >
      <span className="text-ink/90" aria-hidden="true">{icon}</span>
      <span className="truncate px-1">{label}</span>
    </button>
  );
}

function CompareSwitch({
  primaryMetrics,
  compareMetrics,
  activeSlot,
  onSlotChange,
  onChooseSeat,
}: {
  primaryMetrics: PreviewMetrics | null;
  compareMetrics: PreviewMetrics | null;
  activeSlot: "primary" | "secondary";
  onSlotChange: (slot: "primary" | "secondary") => void;
  onChooseSeat: () => void;
}) {
  const slots = [
    { slot: "primary" as const, label: "A", metrics: primaryMetrics },
    { slot: "secondary" as const, label: "B", metrics: compareMetrics },
  ];
  return (
    <div role="group" aria-label="Compare seats" className="glass mb-[10px] grid grid-cols-2 gap-1 rounded-full p-1">
      {slots.map(({ slot, label, metrics }) => {
        const active = activeSlot === slot && Boolean(metrics);
        return (
          <button
            key={slot}
            type="button"
            aria-pressed={active}
            aria-label={
              metrics
                ? `Seat ${label}, ${metrics.seat.id}, score ${metrics.immersionScore}. Tap to preview`
                : `Seat ${label}, not selected. Choose a seat`
            }
            onClick={() => (metrics ? onSlotChange(slot) : onChooseSeat())}
            className={cn(
              "flex h-10 items-center justify-center gap-2 rounded-full text-[14px] transition-colors",
              active ? "bg-accent text-on-accent" : "text-muted hover:text-ink",
            )}
          >
            <span className="font-semibold">{label}</span>
            <span>{metrics ? metrics.seat.id : "Choose"}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Everything that used to live in the desktop side panel, on demand. */
function SeatDetailsSheet({ auditorium, metrics, onClose, ...props }: HudProps & { onClose: () => void }) {
  const reduceMotion = useReducedMotion();
  const seat = metrics.seat;
  return (
    <motion.div
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
      transition={reduceMotion ? { duration: 0.12 } : sheetSpring}
      role="region"
      aria-label={`Seat ${seat.id} details`}
      className="glass relative mb-[10px] max-h-[min(58dvh,520px)] overflow-y-auto overscroll-contain rounded-[26px] px-4 pb-4 pt-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button type="button" onClick={props.onPrevious} aria-label="Previous seat" className="icon-button size-10 text-muted hover:text-ink">
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <p className="min-w-[8.5rem] text-center text-[18px] font-medium">
            Row {seat.rowLabel}, Seat {seat.number}
          </p>
          <button type="button" onClick={props.onNext} aria-label="Next seat" className="icon-button size-10 text-muted hover:text-ink">
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
        <button type="button" onClick={onClose} aria-label="Close seat details" className="icon-button size-10 text-muted hover:text-ink">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3">
        {props.compareMode ? (
          <CompareSeatPanel
            metricsA={props.primaryMetrics}
            metricsB={props.compareMetrics}
            activeSlot={props.activeSlot}
            onSlotChange={props.onSlotChange}
            onChooseSeat={props.onMap}
            onCancel={props.onCancelCompare}
            onClearB={props.onReplaceCompare}
          />
        ) : (
          <PovMetricsSheet metrics={metrics} geometryStatus={auditorium.geometryStatus} />
        )}
      </div>

      <p className="mt-3 text-[12.5px] leading-5 text-faint">
        Screen {auditorium.screen.widthM.toFixed(1)} × {auditorium.screen.heightM.toFixed(1)} m · {auditorium.seatMap.rows.length} rows ·
        row rise {auditorium.room.rowRiseM.toFixed(2)} m. {auditorium.sourceNotes}
      </p>

      <button
        type="button"
        onClick={props.onMap}
        className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/10 text-[14px] text-muted hover:text-ink"
      >
        <MapIcon className="size-4" aria-hidden="true" /> Change seat
      </button>
    </motion.div>
  );
}
