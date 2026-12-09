"use client";

import { useSyncExternalStore } from "react";
import { getQualityTier, subscribeQuality, type QualityTier } from "@/lib/quality";

export function useQualityTier(): QualityTier {
  return useSyncExternalStore(subscribeQuality, getQualityTier, () => "medium");
}
