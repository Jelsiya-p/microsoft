"use client";

import { useSyncExternalStore } from "react";
import { mockRepository, type AppState } from "@/services";

export function useAppState(): AppState {
  return useSyncExternalStore(mockRepository.subscribe, mockRepository.getSnapshot, mockRepository.getServerSnapshot);
}

export function useHydrated(): boolean {
  return useSyncExternalStore(mockRepository.subscribe, mockRepository.isHydrated, () => false);
}
