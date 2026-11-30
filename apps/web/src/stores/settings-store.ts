// ═══════════════════════════════════════════════════════════════
// Aurora — Settings Store
// Zustand store backed by localStorage for instant sync reads
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import type { AppSettings, CardVisibility } from '@/types';
import { DEFAULT_SETTINGS } from '@/types';

const SETTINGS_KEY = 'aurora-settings';

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function persistSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

interface SettingsState {
  settings: AppSettings;

  // Granular setters
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  setCardVisibility: (key: keyof CardVisibility, value: boolean) => void;
  importSettings: (partial: Partial<AppSettings>) => void;
  resetSettings: () => void;
  resetSection: (section: 'appearance' | 'sorting' | 'storage' | 'sync' | 'ai') => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: loadSettings(),

  setSetting: (key, value) => {
    const updated = { ...get().settings, [key]: value };
    persistSettings(updated);
    set({ settings: updated });
  },

  setCardVisibility: (key, value) => {
    const { settings } = get();
    const updated = {
      ...settings,
      cardVisibility: { ...settings.cardVisibility, [key]: value },
    };
    persistSettings(updated);
    set({ settings: updated });
  },

  importSettings: (partial) => {
    const current = get().settings;
    const updated: AppSettings = {
      ...current,
      ...partial,
      cardVisibility: { ...current.cardVisibility, ...partial.cardVisibility },
    };
    persistSettings(updated);
    set({ settings: updated });
  },

  resetSettings: () => {
    const defaults = { ...DEFAULT_SETTINGS };
    persistSettings(defaults);
    set({ settings: defaults });
  },

  resetSection: (section) => {
    const { settings } = get();
    let updated: AppSettings;

    switch (section) {
      case 'appearance':
        updated = {
          ...settings,
          theme: DEFAULT_SETTINGS.theme,
          density: DEFAULT_SETTINGS.density,
          defaultViewMode: DEFAULT_SETTINGS.defaultViewMode,
          coverPosition: DEFAULT_SETTINGS.coverPosition,
          cardVisibility: { ...DEFAULT_SETTINGS.cardVisibility },
          sidebarMode: DEFAULT_SETTINGS.sidebarMode,
          thumbnailSize: DEFAULT_SETTINGS.thumbnailSize,
        };
        break;
      case 'sorting':
        updated = {
          ...settings,
          sortField: DEFAULT_SETTINGS.sortField,
          sortDirection: DEFAULT_SETTINGS.sortDirection,
        };
        break;
      case 'storage':
        updated = {
          ...settings,
          trashRetentionDays: DEFAULT_SETTINGS.trashRetentionDays,
          maxLocalStorageMB: DEFAULT_SETTINGS.maxLocalStorageMB,
        };
        break;
      case 'sync':
        updated = {
          ...settings,
          syncEnabled: DEFAULT_SETTINGS.syncEnabled,
          syncServerUrl: DEFAULT_SETTINGS.syncServerUrl,
        };
        break;
      case 'ai':
        updated = {
          ...settings,
          aiAutoTag: DEFAULT_SETTINGS.aiAutoTag,
          aiModel: DEFAULT_SETTINGS.aiModel,
        };
        break;
    }

    persistSettings(updated);
    set({ settings: updated });
  },
}));
