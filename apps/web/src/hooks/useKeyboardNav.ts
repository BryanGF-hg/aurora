// ═══════════════════════════════════════════════════════════════
// Aurora — Vim-style Keyboard Navigation Hook (Phase 4)
// j/k = down/up  gg/G = top/bottom  / = search  x = toggle fav
// dd = trash  Space = toggle select  Enter = open inspector
// ═══════════════════════════════════════════════════════════════

import { useEffect, useRef, useCallback } from 'react';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useUIStore } from '@/stores/ui-store';
import type { Bookmark } from '@/types';
import { getShortcutAction } from '@/lib/keyboard-shortcuts';

interface UseKeyboardNavOptions {
  /** The list of bookmarks currently visible (after filtering) */
  visibleBookmarks: Bookmark[];
  /** Whether the keyboard nav is active (disable when modals are open) */
  enabled?: boolean;
}

export function useKeyboardNav({
  visibleBookmarks,
  enabled = true,
}: UseKeyboardNavOptions) {
  const { updateBookmark, selectBookmark } = useBookmarkStore();
  const { toggle: toggleSelect, deselectAll: clearSelection } =
    useSelectionStore();
  const { setCommandPaletteOpen, setInspectorOpen, commandPaletteOpen } =
    useUIStore();

  // Track focused index
  const focusIndexRef = useRef(0);
  // Track 'g' key for gg combo
  const pendingGRef = useRef(false);
  const gTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const getFocused = useCallback(
    () => visibleBookmarks[focusIndexRef.current],
    [visibleBookmarks],
  );

  const setFocusIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, visibleBookmarks.length - 1));
      focusIndexRef.current = clamped;

      // Scroll focused card into view
      const el = document.querySelector(
        `[data-bookmark-index="${clamped}"]`,
      );
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

      // Visual focus indicator
      document
        .querySelectorAll('[data-bookmark-index]')
        .forEach((e) => e.classList.remove('aurora-kbd-focus'));
      el?.classList.add('aurora-kbd-focus');
    },
    [visibleBookmarks.length],
  );

  useEffect(() => {
    if (!enabled) return;

    const handler = (e: KeyboardEvent) => {
      const action = getShortcutAction({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        targetTagName: (e.target as HTMLElement).tagName,
        isContentEditable: (e.target as HTMLElement).isContentEditable,
        paletteOpen: commandPaletteOpen,
      });
      if (action === 'toggle-palette') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }

      // Don't interfere with inputs, textareas, or the command palette
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable ||
        commandPaletteOpen
      ) {
        return;
      }

      const len = visibleBookmarks.length;
      if (len === 0 && e.key !== '/' && e.key !== 'Escape') return;

      if (e.key === 'g') {
        if (pendingGRef.current) {
          e.preventDefault();
          pendingGRef.current = false;
          clearTimeout(gTimerRef.current);
          setFocusIndex(0);
        } else {
          pendingGRef.current = true;
          gTimerRef.current = setTimeout(() => { pendingGRef.current = false; }, 500);
        }
        return;
      }

      switch (action) {
        case 'move-down':
          e.preventDefault();
          setFocusIndex(focusIndexRef.current + 1);
          break;

        case 'move-up':
          e.preventDefault();
          setFocusIndex(focusIndexRef.current - 1);
          break;

        case 'top':
          e.preventDefault();
          pendingGRef.current = false;
          setFocusIndex(0);
          break;

        case 'bottom':
          e.preventDefault();
          pendingGRef.current = false;
          setFocusIndex(len - 1);
          break;

        case 'focus-search':
          e.preventDefault();
          setCommandPaletteOpen(true);
          break;

        case 'inspect':
          e.preventDefault();
          {
            const bm = getFocused();
            if (bm) { selectBookmark(bm); setInspectorOpen(true); }
          }
          break;

        case 'toggle-selection':
          e.preventDefault();
          {
            const bm = getFocused();
            if (bm) toggleSelect(bm.id);
          }
          break;

        case 'toggle-favorite':
          e.preventDefault();
          {
            const bm = getFocused();
            if (bm) void updateBookmark(bm.id, { isFavorite: !bm.isFavorite });
          }
          break;

        case 'open-link':
          {
            const bm = getFocused();
            if (bm?.url) { e.preventDefault(); window.open(bm.url, '_blank', 'noopener'); }
          }
          break;

        case 'clear-selection':
          e.preventDefault();
          clearSelection();
          document.querySelectorAll('.aurora-kbd-focus').forEach((el) => el.classList.remove('aurora-kbd-focus'));
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    enabled,
    visibleBookmarks,
    commandPaletteOpen,
    setCommandPaletteOpen,
    setFocusIndex,
    getFocused,
    selectBookmark,
    setInspectorOpen,
    toggleSelect,
    clearSelection,
    updateBookmark,
  ]);

  return {
    focusIndex: focusIndexRef.current,
    setFocusIndex,
  };
}
