// ═══════════════════════════════════════════════════════════════
// Aurora — Preview Store (broken-preview tracking + cover scanning)
// Views report images that failed to load; the user can:
//   · regenerate broken previews
//   · scan & populate covers for all bookmarks missing one
// Works fully local-first — no sync server required.
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import {
  resolveCover,
  resolveCoverLocal,
  isFallback,
  needsBetterCover,
  fetchAllMissingCovers,
  richThumb,
  type CoverScanResult,
} from '@/lib/preview';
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
  scanning: boolean;
  scanProgress: { done: number; total: number } | null;
  lastResult: { fixed: number; fallback: number } | null;
  lastScanResult: CoverScanResult | null;
  markBroken: (id: string) => void;
  regenerateBroken: () => Promise<void>;
  scanMissingCovers: () => Promise<void>;
}

export const usePreviewStore = create<PreviewState>((set, get) => ({
  brokenIds: loadBroken(),
  regenerating: false,
  scanning: false,
  scanProgress: null,
  lastResult: null,
  lastScanResult: null,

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
      try {
        const cover = serverUrl
          ? await resolveCover({ url: bm.url, domain: bm.domain, serverUrl, title: bm.title })
          : await resolveCoverLocal({ url: bm.url, domain: bm.domain, title: bm.title });
        await bookmarkRepository.update({ id, coverUrl: cover });
        if (isFallback(cover)) fallback++;
        else fixed++;
      } catch {
        // Keep SVG fallback for failures
        const svg = richThumb(bm.domain || '', bm.title || '?');
        await bookmarkRepository.update({ id, coverUrl: svg });
        fallback++;
      }
    }

    saveBroken(new Set());
    await useBookmarkStore.getState().loadBookmarks();
    set({ brokenIds: new Set(), regenerating: false, lastResult: { fixed, fallback } });
  },

  scanMissingCovers: async () => {
    if (get().scanning) return;
    set({ scanning: true, scanProgress: { done: 0, total: 0 }, lastScanResult: null });

    try {
      const result = await fetchAllMissingCovers((done, total) => {
        set({ scanProgress: { done, total } });
      });
      set({ lastScanResult: result });
      await useBookmarkStore.getState().loadBookmarks();
    } catch {
      /* best-effort */
    } finally {
      set({ scanning: false, scanProgress: null });
    }
  },
}));
