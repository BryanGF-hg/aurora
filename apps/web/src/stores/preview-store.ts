// ═══════════════════════════════════════════════════════════════
// Aurora — Preview Store (broken-preview tracking + regeneration)
// Views report images that failed to load; the user can regenerate
// them in one pass from Settings via the fallback cascade.
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { resolveCover, isFallback } from '@/lib/preview';
import { useBookmarkStore } from './bookmark-store';
import { useSettingsStore } from './settings-store';

const BROKEN_KEY = 'aurora-broken-previews';

function loadBroken(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(BROKEN_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}
function saveBroken(set: Set<string>): void {
  try {
    localStorage.setItem(BROKEN_KEY, JSON.stringify([...set]));
  } catch {
    /* ignore */
  }
}

interface PreviewState {
  brokenIds: Set<string>;
  regenerating: boolean;
  lastResult: { fixed: number; fallback: number } | null;
  markBroken: (id: string) => void;
  regenerateBroken: () => Promise<void>;
}

export const usePreviewStore = create<PreviewState>((set, get) => ({
  brokenIds: loadBroken(),
  regenerating: false,
  lastResult: null,

  markBroken: (id) => {
    const next = new Set(get().brokenIds);
    if (!next.has(id)) {
      next.add(id);
      saveBroken(next);
      set({ brokenIds: next });
    }
  },

  regenerateBroken: async () => {
    if (get().regenerating) return;
    set({ regenerating: true });
    const ids = [...get().brokenIds];
    const { bookmarkRepository } = await import('@/database');
    const { settings } = useSettingsStore.getState();
    const serverUrl = settings.syncEnabled ? settings.syncServerUrl : undefined;

    let fixed = 0;
    let fallback = 0;
    for (const id of ids) {
      const bm = await bookmarkRepository.getById(id);
      if (!bm) continue;
      const cover = await resolveCover({ url: bm.url, domain: bm.domain, serverUrl });
      await bookmarkRepository.update({ id, coverUrl: cover });
      if (isFallback(cover)) fallback++;
      else fixed++;
    }

    saveBroken(new Set());
    await useBookmarkStore.getState().loadBookmarks();
    set({ brokenIds: new Set(), regenerating: false, lastResult: { fixed, fallback } });
  },
}));
