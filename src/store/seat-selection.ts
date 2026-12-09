"use client";

import { create } from "zustand";
import type { CompareSlot } from "@/lib/seat-meta";

export type ExperiencePhase =
  | "map"
  | "selecting"
  | "entering"
  | "preview"
  | "switchingSeat"
  | "comparing"
  | "exiting";

interface SeatSelectionState {
  auditoriumId: string | null;
  primarySeatId: string | null;
  compareSeatId: string | null;
  compareMode: boolean;
  activeSlot: CompareSlot;
  phase: ExperiencePhase;
  transitionToken: number;

  initialize: (auditoriumId: string) => void;
  selectSeat: (seatId: string) => void;
  previewSeat: (seatId: string) => void;
  beginEntering: () => void;
  selectCompareSeat: (seatId: string) => void;
  startCompare: () => void;
  cancelCompare: () => void;
  replaceCompareSeat: () => void;
  setActiveSlot: (slot: CompareSlot) => void;
  returnToMap: () => void;
  finishTransition: () => void;
}

export const useSeatSelection = create<SeatSelectionState>((set, get) => ({
  auditoriumId: null,
  primarySeatId: null,
  compareSeatId: null,
  compareMode: false,
  activeSlot: "primary",
  phase: "map",
  transitionToken: 0,

  initialize: (auditoriumId) => {
    if (get().auditoriumId === auditoriumId) return;
    set((state) => ({
      auditoriumId,
      primarySeatId: null,
      compareSeatId: null,
      compareMode: false,
      activeSlot: "primary",
      phase: "map",
      transitionToken: state.transitionToken + 1,
    }));
  },

  selectSeat: (seatId) => {
    const state = get();
    set({
      primarySeatId: seatId,
      compareSeatId: null,
      compareMode: false,
      activeSlot: "primary",
      phase: "map",
      transitionToken: state.transitionToken + 1,
    });
  },

  previewSeat: (seatId) => {
    const state = get();
    const alreadyInPreview = state.phase !== "map" && state.phase !== "exiting";
    set({
      primarySeatId: seatId,
      compareSeatId: null,
      compareMode: false,
      activeSlot: "primary",
      phase: alreadyInPreview ? "switchingSeat" : "selecting",
      transitionToken: state.transitionToken + 1,
    });
  },

  beginEntering: () => {
    if (get().phase === "selecting") set({ phase: "entering" });
  },

  selectCompareSeat: (seatId) => {
    const state = get();
    if (!state.primarySeatId || seatId === state.primarySeatId) return;
    set({
      compareMode: true,
      compareSeatId: seatId,
      activeSlot: "secondary",
      phase: "entering",
      transitionToken: state.transitionToken + 1,
    });
  },

  startCompare: () => {
    const state = get();
    if (!state.primarySeatId) return;
    set({
      compareMode: true,
      compareSeatId: null,
      activeSlot: "secondary",
      phase: "map",
      transitionToken: state.transitionToken + 1,
    });
  },

  cancelCompare: () => {
    const state = get();
    set({
      compareMode: false,
      compareSeatId: null,
      activeSlot: "primary",
      phase: state.phase === "map" ? "map" : "switchingSeat",
      transitionToken: state.transitionToken + 1,
    });
  },

  replaceCompareSeat: () => {
    const state = get();
    set({
      compareSeatId: null,
      activeSlot: "secondary",
      phase: "map",
      transitionToken: state.transitionToken + 1,
    });
  },

  setActiveSlot: (slot) => {
    const state = get();
    if (slot === "secondary" && !state.compareSeatId) return;
    if (slot === state.activeSlot) return;
    set({
      activeSlot: slot,
      phase: "switchingSeat",
      transitionToken: state.transitionToken + 1,
    });
  },

  returnToMap: () => {
    const state = get();
    set({
      phase: "exiting",
      transitionToken: state.transitionToken + 1,
    });
  },

  finishTransition: () => {
    const state = get();
    if (state.phase === "exiting") {
      set({ phase: "map" });
      return;
    }
    if (state.phase !== "map") {
      set({ phase: state.compareMode ? "comparing" : "preview" });
    }
  },
}));

export function getActiveSeatId(state: SeatSelectionState): string | null {
  if (state.compareMode && state.activeSlot === "secondary") {
    return state.compareSeatId;
  }
  return state.primarySeatId;
}
