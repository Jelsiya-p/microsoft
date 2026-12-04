import { appConfig } from "@/lib/config";
import { createSeedState, SCHEMA_VERSION, type AppState } from "./app-state";

// Local mock persistence. Holds the demo state in memory and mirrors it to
// localStorage so the workflow stays coherent across navigation and reloads.
type Listener = () => void;

const serverSnapshot = createSeedState();
let state: AppState = serverSnapshot;
let hydrated = false;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(appConfig.storageKey, JSON.stringify(state));
  } catch {
    // Storage may be unavailable (private mode / quota); the demo keeps working in memory.
  }
}

export const mockRepository = {
  getSnapshot: (): AppState => state,
  getServerSnapshot: (): AppState => serverSnapshot,
  isHydrated: () => hydrated,

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  hydrate() {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;
    try {
      const raw = window.localStorage.getItem(appConfig.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed?.schemaVersion === SCHEMA_VERSION) state = parsed;
      }
    } catch {
      state = createSeedState();
    }
    emit();
  },

  read<T>(selector: (s: AppState) => T): T {
    return selector(state);
  },

  update(mutator: (s: AppState) => AppState) {
    state = mutator(state);
    persist();
    emit();
  },

  reset() {
    state = createSeedState();
    persist();
    emit();
  },
};
