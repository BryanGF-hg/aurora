// ═══════════════════════════════════════════════════════════════
// Aurora — Highlight Store (Zustand)
// Manages text highlights per bookmark
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import type { Highlight, CreateInput, HighlightColor } from '@/types';
import { highlightRepository } from '@/database';

interface HighlightState {
  // Per-bookmark highlights (loaded when inspector opens)
  highlights: Highlight[];
  isLoading: boolean;

  // Actions
  loadForBookmark: (bookmarkId: string) => Promise<void>;
  addHighlight: (bookmarkId: string, text: string, color: HighlightColor, note?: string) => Promise<Highlight>;
  updateHighlight: (id: string, changes: Partial<Highlight>) => Promise<void>;
  deleteHighlight: (id: string) => Promise<void>;
  clear: () => void;
}

export const useHighlightStore = create<HighlightState>((set, get) => ({
  highlights: [],
  isLoading: false,

  loadForBookmark: async (bookmarkId) => {
    set({ isLoading: true });
    const highlights = await highlightRepository.getByBookmark(bookmarkId);
    set({ highlights, isLoading: false });
  },

  addHighlight: async (bookmarkId, text, color, note = '') => {
    const count = get().highlights.length;
    const input: CreateInput<Highlight> = {
      bookmarkId,
      text,
      note,
      color,
      selector: '',
      sortOrder: (count + 1) * 1000,
    };
    const highlight = await highlightRepository.create(input);
    set((s) => ({ highlights: [...s.highlights, highlight] }));
    return highlight;
  },

  updateHighlight: async (id, changes) => {
    await highlightRepository.update({ id, ...changes });
    set((s) => ({
      highlights: s.highlights.map((h) =>
        h.id === id ? { ...h, ...changes, updatedAt: Date.now() } : h,
      ),
    }));
  },

  deleteHighlight: async (id) => {
    await highlightRepository.delete(id);
    set((s) => ({ highlights: s.highlights.filter((h) => h.id !== id) }));
  },

  clear: () => set({ highlights: [], isLoading: false }),
}));
