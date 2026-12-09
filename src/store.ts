/** Small Zustand store: map handle, selection, filters, settings, status. */
import { create } from "zustand";
import type { Map as MLMap } from "maplibre-gl";
import type { FilterKind } from "./lib/filters";
import type { Plane, RouteInfo, Units } from "./types";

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

/** Positions recorded for the selected plane's trail (spec Section 6.5). */
export const TRAIL_MAX_POINTS = 40;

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
  selectedSnapshot: Plane | null;
  selectedRoute: RouteInfo | null;
  trail: Array<[number, number]>;
  followMode: boolean;
  userLocation: { lat: number; lon: number } | null;
  filter: FilterKind;
  settingsOpen: boolean;
  /** MapLibre failed to initialise (e.g. WebGL unavailable). */
  mapFailed: boolean;
  /** Demo mode: simulated traffic, clearly labelled, for offline/preview use. */
  demo: boolean;
  toasts: Toast[];

  setMap: (map: MLMap | null) => void;
  setProjection: (projection: Projection) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setFeedPlanes: (planes: Plane[]) => void;
  mergePlanes: (incoming: Plane[]) => void;
  setFeedError: (feedError: boolean) => void;
  setHint: (hint: string | null) => void;
  select: (hex: string | null) => void;
  setSelectedRoute: (route: RouteInfo | null) => void;
  recordTrailPoint: (lat: number, lon: number) => void;
  setFollowMode: (followMode: boolean) => void;
  setUserLocation: (loc: { lat: number; lon: number } | null) => void;
  setFilter: (filter: FilterKind) => void;
  setSettingsOpen: (settingsOpen: boolean) => void;
  setMapFailed: (mapFailed: boolean) => void;
  setDemo: (demo: boolean) => void;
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
  selectedSnapshot: null,
  selectedRoute: null,
  trail: [],
  followMode: false,
  userLocation: null,
  filter: "all",
  settingsOpen: false,
  mapFailed: false,
  demo: false,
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
    set((state) => {
      // Keep the selected plane's last known state so the details panel can
      // keep showing data with a 'Signal lost' tag when it leaves the feed.
      const snap = planes.find((p) => p.hex === state.selectedHex);
      return {
        planes,
        planeCount: planes.length,
        lastUpdate: Date.now(),
        feedError: false,
        selectedSnapshot: snap ?? (state.selectedHex !== null ? state.selectedSnapshot : null),
      };
    }),
  mergePlanes: (incoming) =>
    set((state) => {
      const byHex = new Map(state.planes.map((p) => [p.hex, p]));
      for (const p of incoming) byHex.set(p.hex, p);
      const merged = [...byHex.values()];
      const snap = merged.find((p) => p.hex === state.selectedHex);
      return {
        planes: merged,
        planeCount: merged.length,
        selectedSnapshot: snap ?? (state.selectedHex !== null ? state.selectedSnapshot : null),
      };
    }),
  setFeedError: (feedError) => set({ feedError }),
  setHint: (hint) => set({ hint }),
  select: (hex) =>
    set((state) => {
      // Snapshot the plane from the current feed immediately so the details
      // panel fills at once instead of waiting for the next poll.
      const fresh =
        hex !== null ? state.planes.find((p) => p.hex === hex) : undefined;
      const keep = hex === state.selectedHex;
      return {
        selectedHex: hex,
        selectedSnapshot: fresh ?? (keep ? state.selectedSnapshot : null),
        selectedRoute: keep ? state.selectedRoute : null,
        trail: keep ? state.trail : [],
        followMode: keep ? state.followMode : false,
      };
    }),
  setSelectedRoute: (selectedRoute) => set({ selectedRoute }),
  recordTrailPoint: (lat, lon) =>
    set((state) => {
      const last = state.trail[state.trail.length - 1];
      if (last && last[0] === lat && last[1] === lon) return state;
      const trail: Array<[number, number]> = [...state.trail, [lat, lon]];
      return { trail: trail.length > TRAIL_MAX_POINTS ? trail.slice(-TRAIL_MAX_POINTS) : trail };
    }),
  setFollowMode: (followMode) => set({ followMode }),
  setUserLocation: (userLocation) => set({ userLocation }),
  setFilter: (filter) => set({ filter }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setMapFailed: (mapFailed) => set({ mapFailed }),
  setDemo: (demo) => set({ demo }),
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
