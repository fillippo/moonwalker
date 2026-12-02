import { create } from 'zustand';
import type { MoonPhaseName } from '@/domain/models';

export interface MoonLogEntry {
  readonly id: string;
  readonly dateIso: string;
  readonly loggedAtUtcMs: number;
  readonly locationName: string;
  readonly phaseName: MoonPhaseName;
  readonly illuminationPercent: number;
  readonly score: number;
  readonly cloudsPercent: number;
  readonly temperatureC: number;
  readonly note: string;
}

const STORAGE_KEY = 'moonwalker_moon_log_v1';

function loadEntries(): MoonLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MoonLogEntry[]) : [];
  } catch {
    return [];
  }
}

function saveEntries(entries: readonly MoonLogEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignorar
  }
}

interface MoonLogState {
  entries: MoonLogEntry[];
  addEntry: (entry: Omit<MoonLogEntry, 'id' | 'loggedAtUtcMs'>) => MoonLogEntry;
  removeEntry: (id: string) => void;
}

export const useMoonLogStore = create<MoonLogState>((set, get) => ({
  entries: loadEntries(),
  addEntry: (input) => {
    const entry: MoonLogEntry = {
      ...input,
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      loggedAtUtcMs: Date.now(),
    };
    const next = [entry, ...get().entries].slice(0, 120);
    saveEntries(next);
    set({ entries: next });
    return entry;
  },
  removeEntry: (id) => {
    const next = get().entries.filter((e) => e.id !== id);
    saveEntries(next);
    set({ entries: next });
  },
}));
