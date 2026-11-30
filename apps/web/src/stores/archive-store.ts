// ═══════════════════════════════════════════════════════════════
// Aurora — Archive Store (Phase 5: Web Archiving)
// Manages local web archive snapshots
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { archiveRepository } from '@/database';
import type { WebArchive } from '@/types';

interface ArchiveState {
  currentArchive: WebArchive | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;

  // Actions
  loadArchive: (bookmarkId: string) => Promise<void>;
  saveArchive: (bookmarkId: string, html: string, textContent: string) => Promise<WebArchive>;
  deleteArchive: (bookmarkId: string) => Promise<void>;
  hasArchive: (bookmarkId: string) => Promise<boolean>;
  clear: () => void;
}

export const useArchiveStore = create<ArchiveState>((set) => ({
  currentArchive: null,
  isLoading: false,
  isSaving: false,
  error: null,

  loadArchive: async (bookmarkId) => {
    set({ isLoading: true, error: null });
    try {
      const archive = await archiveRepository.getByBookmarkId(bookmarkId);
      set({ currentArchive: archive ?? null, isLoading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load archive',
        isLoading: false,
      });
    }
  },

  saveArchive: async (bookmarkId, html, textContent) => {
    set({ isSaving: true, error: null });
    try {
      // Delete existing archive for this bookmark first
      await archiveRepository.deleteByBookmarkId(bookmarkId);

      const archive = await archiveRepository.create({
        bookmarkId,
        html,
        textContent,
        screenshotUrl: '',
        byteSize: new Blob([html]).size,
        savedAt: Date.now(),
      });
      set({ currentArchive: archive, isSaving: false });
      return archive;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to save archive',
        isSaving: false,
      });
      throw err;
    }
  },

  deleteArchive: async (bookmarkId) => {
    try {
      await archiveRepository.deleteByBookmarkId(bookmarkId);
      set({ currentArchive: null });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to delete archive',
      });
    }
  },

  hasArchive: async (bookmarkId) => {
    const archive = await archiveRepository.getByBookmarkId(bookmarkId);
    return !!archive;
  },

  clear: () => set({ currentArchive: null, error: null }),
}));
