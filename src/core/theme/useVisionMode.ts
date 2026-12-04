import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { create } from 'zustand';

const STORAGE_KEY = 'moonwalker_night_vision_mode';

function readInitialNightVision(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function applyVisionModeToDocument(nightVision: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (nightVision) {
    root.dataset.visionMode = 'night-vision';
  } else {
    delete root.dataset.visionMode;
  }

  const barColor = nightVision ? '#000000' : '#081229';
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = barColor;
  }

  // En app nativa (Android / iOS con Capacitor), sincronizar también la barra de estado del SO
  if (Capacitor.isNativePlatform()) {
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    void StatusBar.setBackgroundColor({ color: barColor }).catch(() => {});
  }
}

interface VisionModeState {
  nightVision: boolean;
  /** Marca cuando el usuario apaga manualmente el filtro rojo para que auto-anochecer no lo reactive a la fuerza */
  manualOffOverride: boolean;
  setNightVision: (enabled: boolean, options?: { isAuto?: boolean }) => void;
  clearManualOffOverride: () => void;
  toggleNightVision: () => void;
}

export const useVisionModeStore = create<VisionModeState>((set, get) => ({
  nightVision: readInitialNightVision(),
  manualOffOverride: false,
  setNightVision: (enabled, options) => {
    const isAuto = Boolean(options?.isAuto);
    if (isAuto && enabled && get().manualOffOverride) {
      return;
    }
    applyVisionModeToDocument(enabled);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // Ignorar si el navegador bloquea almacenamiento local
    }
    set({
      nightVision: enabled,
      manualOffOverride: isAuto ? get().manualOffOverride : !enabled,
    });
  },
  clearManualOffOverride: () => set({ manualOffOverride: false }),
  toggleNightVision: () => {
    const next = !get().nightVision;
    get().setNightVision(next);
  },
}));
