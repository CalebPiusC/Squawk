/** Small Zustand store: map handle, selection, filters, settings, status. */
import { create } from "zustand";
import type { Map as MLMap } from "maplibre-gl";
import type { Plane, Units } from "./types";

export type Projection = "globe" | "flat";

export interface Settings {
  units: Units;
  showTrails: boolean;
  showGraticule: boolean;
  showGround: boolean;
}

export interface Toast {
  id: number;
  text: string;
}

const SETTINGS_KEY = "squawk:settings";
const PROJECTION_KEY = "squawk:projection";

const DEFAULT_SETTINGS: Settings = {
  units: "aviation",
  showTrails: true,
  showGraticule: true,
  showGround: false,
};

/** localStorage with try/catch everywhere: blocked storage falls back to memory. */
function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* memory only */
  }
}

function loadProjection(): Projection {
  try {
    return localStorage.getItem(PROJECTION_KEY) === "flat" ? "flat" : "globe";
  } catch {
    return "globe";
  }
}

function saveProjection(projection: Projection): void {
  try {
    localStorage.setItem(PROJECTION_KEY, projection);
  } catch {
    /* memory only */
  }
}

let toastSeq = 0;

interface AppState {
  /** MapLibre instance. Never changes identity while mounted, so no re-renders. */
  map: MLMap | null;
  projection: Projection;
  settings: Settings;

  /** Live feed state. The planes array is never subscribed to by the tree —
   *  map layers read it via getState() at 1 Hz (spec Section 12). */
  planes: Plane[];
  planeCount: number;
  lastUpdate: number | null;
  feedError: boolean;
  hint: string | null;

  selectedHex: string | null;
  toasts: Toast[];

  setMap: (map: MLMap | null) => void;
  setProjection: (projection: Projection) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setFeedPlanes: (planes: Plane[]) => void;
  setFeedError: (feedError: boolean) => void;
  setHint: (hint: string | null) => void;
  setSelectedHex: (hex: string | null) => void;
  pushToast: (text: string) => void;
  dismissToast: (id: number) => void;
}

export const useAppStore = create<AppState>((set) => ({
  map: null,
  projection: loadProjection(),
  settings: loadSettings(),

  planes: [],
  planeCount: 0,
  lastUpdate: null,
  feedError: false,
  hint: null,

  selectedHex: null,
  toasts: [],

  setMap: (map) => set({ map }),
  setProjection: (projection) => {
    saveProjection(projection);
    set({ projection });
  },
  updateSettings: (patch) =>
    set((state) => {
      const settings = { ...state.settings, ...patch };
      saveSettings(settings);
      return { settings };
    }),
  setFeedPlanes: (planes) =>
    set({ planes, planeCount: planes.length, lastUpdate: Date.now(), feedError: false }),
  setFeedError: (feedError) => set({ feedError }),
  setHint: (hint) => set({ hint }),
  setSelectedHex: (selectedHex) => set({ selectedHex }),
  pushToast: (text) =>
    set((state) => {
      const id = ++toastSeq;
      window.setTimeout(() => {
        useAppStore.getState().dismissToast(id);
      }, 5000);
      return { toasts: [...state.toasts, { id, text }] };
    }),
  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
