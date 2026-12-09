"use client";

import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Info,
  LocateFixed,
  Map,
  Rotate3D,
  Share2,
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
import { GeometryConfidenceBadge } from "@/components/theatre/geometry-confidence-badge";
import {
  deriveSeatMetrics,
  getAllSeats,
  getSeatById,
  getSelectableSeats,
} from "@/lib/geometry";
import { seatCategoryMeta } from "@/lib/seat-meta";
import { buildSeatViewUrl, readSeatIdFromLocation } from "@/lib/seat-url";
import { cn } from "@/lib/utils";
import { useSeatSelection } from "@/store/seat-selection";
import { getActiveSeatId } from "@/store/seat-selection";
import type { Auditorium, Seat, Theatre } from "@/types/cinema";

const uiTransition = { duration: 0.32, ease: [0.22, 1, 0.36, 1] } as const;

export function CinemaSimulator({
  theatre,
  auditorium,
}: {
  theatre: Theatre;
  auditorium: Auditorium;
}) {
  const reduceMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const lastSeatTriggerRef = useRef<HTMLElement | null>(null);
  const historyPreviewRef = useRef(false);
  const urlRestoredRef = useRef(false);
  const [metricsExpanded, setMetricsExpanded] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [resetViewToken, setResetViewToken] = useState(0);
  const [announcement, setAnnouncement] = useState("");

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
      setDetailsOpen(false);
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
    setDetailsOpen(false);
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

  function focusFreeLook() {
    previewRef.current?.querySelector<HTMLCanvasElement>("canvas")?.focus();
    setAnnouncement("Camera controls active. Drag to rotate or use the arrow keys.");
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#050607] text-[#f4f4f2]">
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
            ? { duration: reduceMotion ? 0.12 : 0.62, delay: reduceMotion ? 0 : 0.62, ease: [0.22, 1, 0.36, 1] }
            : { duration: reduceMotion ? 0.12 : 0.58, ease: [0.55, 0, 0.3, 1] }
        }
        style={{ transformPerspective: 1100, transformOrigin: "50% 72%" }}
        className={cn("min-h-dvh", previewVisible && "pointer-events-none")}
        aria-hidden={previewVisible}
      >
        <SimulatorHeader theatre={theatre} auditorium={auditorium} />
        <div className="mx-auto w-full max-w-[1120px] px-2 pb-40 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[900px]">
            <SeatMap
              auditorium={auditorium}
              primarySeatId={state.primarySeatId}
              compareSeatId={state.compareSeatId}
              compareMode={state.compareMode}
              showScreenArc
              onSelect={selectFromMap}
            />
          </div>
        </div>

        <MapActionBar
          primarySeat={primarySeat}
          metrics={primaryMetrics}
          compareMode={state.compareMode}
          awaitingCompare={state.compareMode && !compareSeat}
          onPreview={() => primarySeat && previewSeat(primarySeat.id)}
          onCancelCompare={cancelCompare}
        />
      </motion.div>

      {renderSeat ? (
        <motion.section
          ref={previewRef}
          key="immersive-preview"
          role={previewVisible ? "dialog" : undefined}
          aria-modal={previewVisible ? "true" : undefined}
          aria-label={previewVisible ? `View from seat ${renderSeat.id}` : undefined}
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
            "fixed inset-0 z-50 bg-black lg:grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]",
            !previewVisible && "pointer-events-none",
            state.phase === "map" && "invisible",
          )}
        >
          <div className="relative h-dvh min-h-0 overflow-hidden bg-black">
            <PovPreviewCanvas
              auditorium={auditorium}
              seat={renderSeat}
              active={previewVisible}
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
            <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent" />

            {previewVisible && activeSeat ? (
              <PreviewTopBar
                closeButtonRef={closeButtonRef}
                seat={activeSeat}
                geometryStatus={auditorium.geometryStatus}
                onBack={handleReturnToMap}
                onDetails={() => setDetailsOpen(true)}
              />
            ) : null}

            <AnimatePresence>
              {activeSeat &&
              (state.phase === "preview" || state.phase === "comparing" || state.phase === "switchingSeat") ? (
                <MobileMetricsSheet
                  key="pov-sheet"
                  auditorium={auditorium}
                  expanded={metricsExpanded}
                  setExpanded={setMetricsExpanded}
                  metrics={deriveSeatMetrics(auditorium, activeSeat)}
                  geometryStatus={auditorium.geometryStatus}
                  compareMode={state.compareMode}
                  compareMetrics={compareMetrics}
                  primaryMetrics={primaryMetrics}
                  activeSlot={state.activeSlot}
                  onSlotChange={setActiveSlot}
                  onMap={handleReturnToMap}
                  onCompare={handleStartCompare}
                  onCancelCompare={cancelCompare}
                  onReplaceCompare={replaceCompareSeat}
                  onShare={shareView}
                  onRotate={focusFreeLook}
                  onReset={() => setResetViewToken((value) => value + 1)}
                  onPrevious={() => switchToOffset(-1)}
                  onNext={() => switchToOffset(1)}
                  onDetails={() => setDetailsOpen(true)}
                />
              ) : null}
            </AnimatePresence>
          </div>

          {previewVisible && activeSeat ? <DesktopPreviewPanel
            auditorium={auditorium}
            activeSeat={activeSeat}
            primaryMetrics={primaryMetrics}
            compareMetrics={compareMetrics}
            compareMode={state.compareMode}
            activeSlot={state.activeSlot}
            onSlotChange={setActiveSlot}
            onMap={handleReturnToMap}
            onCompare={handleStartCompare}
            onCancelCompare={cancelCompare}
            onReplaceCompare={replaceCompareSeat}
            onShare={shareView}
            onRotate={focusFreeLook}
            onReset={() => setResetViewToken((value) => value + 1)}
          /> : null}

          <AnimatePresence>
            {detailsOpen ? (
              <DetailsPanel
                auditorium={auditorium}
                onClose={() => setDetailsOpen(false)}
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

function SimulatorHeader({ theatre, auditorium }: { theatre: Theatre; auditorium: Auditorium }) {
  return (
    <header className="mx-auto w-full max-w-[1120px] px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
      <div className="flex h-14 items-center justify-between">
        <Link href={`/theatres/${theatre.slug}`} className="app-icon-button" aria-label={`Back to ${theatre.name}`}>
          <ChevronLeft className="size-[18px]" />
        </Link>
        <div className="min-w-0 px-4 text-center">
          <h1 className="truncate text-[17px] font-semibold tracking-[-0.02em]">{theatre.name}</h1>
          <p className="mt-0.5 truncate text-[11px] text-faint">
            {auditorium.name} · {auditorium.formatLabel}
          </p>
        </div>
        <Link href="/about" className="app-icon-button" aria-label="About geometry and confidence">
          <Info className="size-[18px]" />
        </Link>
      </div>
      <div className="mt-2 flex justify-center">
        <GeometryConfidenceBadge status={auditorium.geometryStatus} compact />
      </div>
    </header>
  );
}

function MapActionBar({
  primarySeat,
  metrics,
  compareMode,
  awaitingCompare,
  onPreview,
  onCancelCompare,
}: {
  primarySeat: Seat | null;
  metrics: ReturnType<typeof deriveSeatMetrics> | null;
  compareMode: boolean;
  awaitingCompare: boolean;
  onPreview: () => void;
  onCancelCompare: () => void;
}) {
  const ready = Boolean(primarySeat) && !awaitingCompare;
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-20">
      <div className="mx-auto flex max-w-[640px] items-center gap-4 rounded-t-[28px] border-t border-white/[0.06] bg-[#141617]/95 px-5 pb-2 pt-4 shadow-[0_-24px_60px_rgba(0,0,0,.5)] backdrop-blur-xl sm:mb-4 sm:rounded-[28px] sm:border">
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="truncate text-[11px] text-faint">
            {awaitingCompare
              ? "Seat A stays selected"
              : primarySeat
                ? `Row ${primarySeat.rowLabel} · Seat ${primarySeat.number}`
                : "Choose your seat"}
          </p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={awaitingCompare ? "b" : primarySeat?.id ?? "none"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-0.5 truncate text-[19px] font-semibold tracking-[-0.02em]"
            >
              {awaitingCompare
                ? "Choose seat B"
                : metrics
                  ? `${metrics.distanceToScreenM.toFixed(1)} m to screen`
                  : "—"}
            </motion.p>
          </AnimatePresence>
        </div>
        {compareMode ? (
          <button type="button" onClick={onCancelCompare} className="h-12 rounded-full border border-white/12 px-5 text-sm text-muted">
            Cancel
          </button>
        ) : null}
        {!awaitingCompare ? (
          <motion.button
            type="button"
            onClick={onPreview}
            disabled={!ready}
            whileTap={ready ? { scale: 0.96 } : undefined}
            animate={{
              backgroundColor: ready ? "#74dfa0" : "#232627",
              color: ready ? "#0c2316" : "#5d6264",
            }}
            transition={{ duration: 0.25 }}
            className="h-12 shrink-0 rounded-full px-8 text-[15px] font-semibold"
          >
            View seat
          </motion.button>
        ) : null}
      </div>
    </div>
  );
}

function PreviewTopBar({
  closeButtonRef,
  seat,
  geometryStatus,
  onBack,
  onDetails,
}: {
  closeButtonRef: React.RefObject<HTMLButtonElement | null>;
  seat: Seat;
  geometryStatus: Auditorium["geometryStatus"];
  onBack: () => void;
  onDetails: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-x-0 top-0 z-10 grid grid-cols-[2.75rem_1fr_2.75rem] items-center p-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-5"
    >
      <button ref={closeButtonRef} type="button" onClick={onBack} className="app-icon-button border-white/10 bg-black/45 backdrop-blur-md" aria-label="Back to seat map">
        <ChevronLeft className="size-[18px]" />
      </button>
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/45 px-4 py-2 text-[13px] backdrop-blur-md">
          <span className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(116,223,160,.8)]" aria-hidden="true" />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={seat.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              View from {seat.id}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
      <button type="button" onClick={onDetails} className="app-icon-button hidden border-white/10 bg-black/45 backdrop-blur-md lg:inline-flex" aria-label={`${geometryStatus} geometry details`}>
        <Info className="size-[18px]" />
      </button>
    </motion.div>
  );
}

type MetricsProps = {
  auditorium?: Auditorium;
  activeSeat?: Seat;
  primaryMetrics: ReturnType<typeof deriveSeatMetrics> | null;
  compareMetrics: ReturnType<typeof deriveSeatMetrics> | null;
  compareMode: boolean;
  activeSlot: "primary" | "secondary";
  onSlotChange: (slot: "primary" | "secondary") => void;
  onMap: () => void;
  onCompare: () => void;
  onCancelCompare: () => void;
  onReplaceCompare: () => void;
  onShare: () => void;
  onRotate: () => void;
  onReset: () => void;
};

function viewLabel(metrics: ReturnType<typeof deriveSeatMetrics>) {
  if (metrics.horizontalAngleDeg > 14) return "Side angle";
  if (metrics.horizontalScreenAngleDeg > 70) return "Up close";
  if (metrics.horizontalScreenAngleDeg >= 50) return "Sweet spot";
  return "Full picture";
}

const sheetSpring = { type: "spring", damping: 34, stiffness: 340, mass: 0.9 } as const;

function MobileMetricsSheet({
  auditorium,
  expanded,
  setExpanded,
  metrics,
  geometryStatus,
  onPrevious,
  onNext,
  onDetails,
  ...props
}: MetricsProps & {
  auditorium: Auditorium;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  metrics: ReturnType<typeof deriveSeatMetrics>;
  geometryStatus: Auditorium["geometryStatus"];
  onPrevious: () => void;
  onNext: () => void;
  onDetails: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const seat = metrics.seat;
  const side = Math.abs(metrics.horizontalOffsetM) < 0.15 ? "on centre" : metrics.horizontalOffsetM < 0 ? "left of centre" : "right of centre";

  return (
    <motion.div
      initial={reduceMotion ? { opacity: 0 } : { y: "105%" }}
      animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { y: "105%", transition: { duration: 0.3, ease: [0.55, 0, 0.75, 0] } }}
      transition={{ ...sheetSpring, delay: 0.08 }}
      drag="y"
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.12, bottom: 0.35 }}
      onDragEnd={(_, info) => {
        if (info.offset.y < -36 || info.velocity.y < -400) setExpanded(true);
        else if (info.offset.y > 36 || info.velocity.y > 400) setExpanded(false);
      }}
      className="absolute inset-x-0 bottom-0 z-20 w-full overflow-hidden rounded-t-[30px] border-t border-white/[0.07] bg-[#141617]/[0.97] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-24px_70px_rgba(0,0,0,.6)] backdrop-blur-xl lg:hidden"
    >
      <div
        onPointerDown={(event) => dragControls.start(event)}
        className="touch-none select-none px-5 pt-2.5"
      >
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse seat details" : "Expand seat details"}
          className="mx-auto flex h-5 w-16 items-start justify-center"
        >
          <span className="h-1 w-9 rounded-full bg-white/20" />
        </button>

        <div className="mt-1 flex items-start justify-between gap-4">
          <SwapText id={seat.id} className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {viewLabel(metrics)}
            </p>
            <h2 className="mt-1.5 truncate text-[24px] font-semibold leading-tight tracking-[-0.03em]">
              Row {seat.rowLabel}, Seat {seat.number}
            </h2>
            <p className="mt-0.5 text-[12px] text-faint">
              {seatCategoryMeta[seat.category].label} · score {metrics.immersionScore}
            </p>
          </SwapText>
          <MiniSeatMap auditorium={auditorium} activeSeatId={seat.id} />
        </div>
      </div>

      <dl className="mx-5 mt-4 grid grid-cols-3 gap-2">
        <SheetMetric id={seat.id} value={`${metrics.distanceToScreenM.toFixed(1)} m`} label="to screen" />
        <SheetMetric id={seat.id} value={`${Math.round(metrics.horizontalScreenAngleDeg)}°`} label="field of view" />
        <SheetMetric
          id={seat.id}
          value={Math.abs(metrics.horizontalOffsetM) < 0.15 ? "0 m" : `${Math.abs(metrics.horizontalOffsetM).toFixed(1)} m`}
          label={side}
        />
      </dl>

      <div className="mx-5 mt-3 grid grid-cols-[1fr_1.45fr] gap-2.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={props.onMap}
          className="h-[52px] rounded-full border border-white/14 text-[15px] font-semibold text-ink"
        >
          Change seat
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={props.onShare}
          className="flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#f1f1ee] text-[15px] font-semibold text-[#111314]"
        >
          <Share2 className="size-4" /> Share view
        </motion.button>
      </div>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="max-h-[52dvh] overflow-y-auto px-3 pb-2 pt-4">
              <div className="mb-3 flex items-center justify-between gap-2 px-2">
                <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/30 p-1">
                  <button type="button" onClick={onPrevious} aria-label="Previous seat" className="inline-flex size-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10">
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="min-w-12 text-center text-[11px] text-white/70">{seat.id}</span>
                  <button type="button" onClick={onNext} aria-label="Next seat" className="inline-flex size-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10">
                    <ChevronRight className="size-4" />
                  </button>
                </div>
                <button type="button" onClick={onDetails} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/10 px-4 text-[11px] text-muted">
                  <Info className="size-3.5" /> Geometry
                </button>
              </div>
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
                <PovMetricsSheet metrics={metrics} geometryStatus={geometryStatus} />
              )}
              <PovToolbar
                compareMode={props.compareMode}
                onRotate={props.onRotate}
                onCompare={props.compareMode ? props.onCancelCompare : props.onCompare}
                onShare={props.onShare}
              />
              <PreviewActions {...props} />
            </div>
          </motion.div>
        ) : (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-3 text-center text-[10px] text-faint"
          >
            Swipe up for full metrics &amp; compare
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function SwapText({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

function SheetMetric({ id, value, label }: { id: string; value: string; label: string }) {
  return (
    <div className="overflow-hidden rounded-[16px] border border-white/[0.06] bg-white/[0.035] px-3 py-3">
      <SwapText id={id}>
        <dd className="text-[19px] font-semibold tracking-[-0.02em] text-ink">{value}</dd>
        <dt className="mt-0.5 text-[10px] text-faint">{label}</dt>
      </SwapText>
    </div>
  );
}

function MiniSeatMap({ auditorium, activeSeatId }: { auditorium: Auditorium; activeSeatId: string }) {
  const seats = useMemo(() => getAllSeats(auditorium), [auditorium]);
  const maxX = Math.max(0.5, ...seats.map((seat) => Math.abs(seat.xM)));
  const rows = Math.max(1, ...seats.map((seat) => seat.rowIndex + 1));
  const width = 64;
  const height = 46;
  const top = 9;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-[46px] w-16 shrink-0" aria-hidden="true">
      <path d={`M4 5 Q${width / 2} 0 ${width - 4} 5`} stroke="rgba(255,255,255,.55)" strokeWidth="1" fill="none" />
      {seats.map((seat) => {
        const active = seat.id === activeSeatId;
        const x = width / 2 + (seat.xM / maxX) * (width / 2 - 4);
        const y = top + (seat.rowIndex / Math.max(1, rows - 1)) * (height - top - 3);
        return (
          <rect
            key={seat.id}
            x={x - (active ? 1.8 : 1)}
            y={y - (active ? 1.8 : 1)}
            width={active ? 3.6 : 2}
            height={active ? 3.6 : 2}
            rx={active ? 0.9 : 0.4}
            fill={active ? "#74dfa0" : seat.category === "recliner" ? "#5b2a31" : "#43484a"}
          />
        );
      })}
    </svg>
  );
}

function DesktopPreviewPanel({ auditorium, activeSeat, ...props }: MetricsProps & { auditorium: Auditorium; activeSeat: Seat }) {
  const metrics = deriveSeatMetrics(auditorium, activeSeat);
  return (
    <aside className="hidden h-dvh overflow-y-auto border-l border-white/[0.08] bg-[#101314] p-5 lg:flex lg:flex-col">
      <div className="mb-5">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Current viewpoint</p>
        <h2 className="mt-2 text-2xl font-medium tracking-[-0.04em]">Row {activeSeat.rowLabel} · Seat {activeSeat.number}</h2>
        <p className="mt-1 text-xs text-muted">{seatCategoryMeta[activeSeat.category].label} · fixed 58° camera lens</p>
      </div>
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
      <PovToolbar
        compareMode={props.compareMode}
        onRotate={props.onRotate}
        onCompare={props.compareMode ? props.onCancelCompare : props.onCompare}
        onShare={props.onShare}
      />
      <PreviewActions {...props} />
      <p className="mt-auto pt-6 text-[10px] leading-5 text-faint">
        {auditorium.sourceNotes} Appearance is a neutral renderer assumption.
      </p>
    </aside>
  );
}

function PreviewActions({ onMap, onReset }: MetricsProps) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button type="button" onClick={onMap} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line text-xs text-muted hover:text-ink">
        <Map className="size-3.5" /> Change seat
      </button>
      <button type="button" onClick={onReset} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line text-xs text-muted hover:text-ink">
        <LocateFixed className="size-3.5" /> Reset view
      </button>
    </div>
  );
}

function PovToolbar({ compareMode, onRotate, onCompare, onShare }: { compareMode: boolean; onRotate: () => void; onCompare: () => void; onShare: () => void }) {
  return (
    <div className="mx-3 mt-2.5 grid grid-cols-3 gap-1.5">
      <ToolbarButton icon={<Rotate3D className="size-3.5" />} label="Rotate Camera" onClick={onRotate} />
      <ToolbarButton icon={<Columns2 className="size-3.5" />} label={compareMode ? "Exit Compare" : "A/B Compare"} onClick={onCompare} />
      <ToolbarButton icon={<Share2 className="size-3.5" />} label="Share View" onClick={onShare} />
    </div>
  );
}

function ToolbarButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex min-h-11 items-center justify-center gap-1.5 rounded-[12px] border border-white/[0.08] bg-[linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.018))] px-2 text-[9px] text-muted transition-colors hover:border-white/15 hover:text-ink active:bg-white/[0.07]">{icon}<span>{label}</span></button>;
}

function DetailsPanel({ auditorium, onClose }: { auditorium: Auditorium; onClose: () => void }) {
  return (
    <motion.aside initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={uiTransition} className="fixed inset-y-0 right-0 z-50 w-full max-w-sm border-l border-line bg-[#111]/98 p-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">Auditorium information</p>
          <h2 className="mt-2 text-xl font-medium">Geometry disclosure</h2>
        </div>
        <button type="button" onClick={onClose} className="app-icon-button" aria-label="Close auditorium information"><X className="size-4" /></button>
      </div>
      <GeometryConfidenceBadge status={auditorium.geometryStatus} className="mt-6" />
      <p className="mt-4 text-sm leading-6 text-muted">{auditorium.sourceNotes}</p>
      <dl className="mt-6 grid grid-cols-2 gap-2 text-xs">
        <Detail label="Screen" value={`${auditorium.screen.widthM.toFixed(1)} × ${auditorium.screen.heightM.toFixed(1)} m`} />
        <Detail label="Rows" value={`${auditorium.seatMap.rows.length}`} />
        <Detail label="Row spacing" value={`${auditorium.room.rowSpacingM.toFixed(2)} m`} />
        <Detail label="Row rise" value={`${auditorium.room.rowRiseM.toFixed(2)} m`} />
      </dl>
      <p className="mt-6 border-t border-line pt-5 text-[11px] leading-5 text-faint">Seat layout, dimensions, and interior appearance are separate assumptions. This simulation does not represent live availability or venue-verified decor.</p>
    </motion.aside>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-line bg-background/40 p-3"><dt className="text-faint">{label}</dt><dd className="mt-1 text-ink">{value}</dd></div>;
}
