// ═══════════════════════════════════════════════════════════════
// Aurora — Settings Repository
// Key-value settings stored in localStorage (fast, sync)
// ═══════════════════════════════════════════════════════════════

import type { AppSettings } from '@/types';
import { DEFAULT_SETTINGS } from '@/types';

const STORAGE_KEY = 'aurora-settings';

export interface ISettingsRepository {
  get(): AppSettings;
  set(settings: Partial<AppSettings>): AppSettings;
  reset(): AppSettings;
}

export class SettingsRepository implements ISettingsRepository {
  private cache: AppSettings | null = null;

  get(): AppSettings {
    if (this.cache) return this.cache;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.cache = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      } else {
        this.cache = { ...DEFAULT_SETTINGS };
      }
    } catch {
      this.cache = { ...DEFAULT_SETTINGS };
    }

    return this.cache!;
  }

  set(partial: Partial<AppSettings>): AppSettings {
    const current = this.get();
    const updated = { ...current, ...partial };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    this.cache = updated;
    return updated;
  }

  reset(): AppSettings {
    localStorage.removeItem(STORAGE_KEY);
    this.cache = { ...DEFAULT_SETTINGS };
    return this.cache;
  }
}

export const settingsRepository = new SettingsRepository();
