// ═══════════════════════════════════════════════════════════════
// Aurora — Vim-style Keyboard Navigation Hook (Phase 4)
// j/k = down/up  gg/G = top/bottom  / = search  x = toggle fav
// dd = trash  Space = toggle select  Enter = open inspector
// ═══════════════════════════════════════════════════════════════

import { useEffect, useRef, useCallback } from 'react';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useUIStore } from '@/stores/ui-store';
import { useSettingsStore } from '@/stores/settings-store';
import type { Bookmark } from '@/types';

/** Convert a KeyboardEvent to a shortcut string like "Ctrl+K" */
function eventToKey(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey && e.key.length > 1) parts.push('Shift');
  const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (!['Control', 'Meta', 'Alt', 'Shift'].includes(e.key)) parts.push(key);
  return parts.join('+');
}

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
  const { selectedIds, toggle: toggleSelect, deselectAll: clearSelection } =
    useSelectionStore();
  const { setCommandPaletteOpen, setInspectorOpen, commandPaletteOpen } =
    useUIStore();
  const customShortcuts = useSettingsStore((s) => s.settings.customShortcuts);

  // Track focused index
  const focusIndexRef = useRef(0);
  // Track 'g' key for gg combo
  const pendingGRef = useRef(false);
  const gTimerRef = useRef<ReturnType<typeof setTimeout>>();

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

      // ── Custom shortcut overrides ────────────────
      const pressed = eventToKey(e);
      const customMatch = Object.entries(customShortcuts).find(
        ([, keys]) => keys.includes(pressed),
      );
      if (customMatch) {
        const [actionId] = customMatch;
        e.preventDefault();
        const bm = visibleBookmarks[focusIndexRef.current];
        switch (actionId) {
          case 'search': setCommandPaletteOpen(true); break;
          case 'new-bookmark':
            window.dispatchEvent(new CustomEvent('aurora:quick-add'));
            break;
          case 'settings':
            window.dispatchEvent(new CustomEvent('aurora:open-settings'));
            break;
          case 'toggle-sidebar':
            window.dispatchEvent(new CustomEvent('aurora:toggle-sidebar'));
            break;
          case 'move-down': setFocusIndex(focusIndexRef.current + 1); break;
          case 'move-up': setFocusIndex(focusIndexRef.current - 1); break;
          case 'go-top': setFocusIndex(0); break;
          case 'go-bottom': setFocusIndex(visibleBookmarks.length - 1); break;
          case 'open-inspector':
            if (bm) { selectBookmark(bm); setInspectorOpen(true); }
            break;
          case 'toggle-favorite':
            if (bm) updateBookmark(bm.id, { isFavorite: !bm.isFavorite });
            break;
          case 'open-url':
            if (bm?.url) window.open(bm.url, '_blank', 'noopener');
            break;
          case 'toggle-select':
            if (bm) toggleSelect(bm.id);
            break;
        }
        return;
      }

      // Don't interfere with Cmd/Ctrl combos (except Cmd+K which is command palette)
      if (e.metaKey || e.ctrlKey) {
        if (e.key === 'k') {
          e.preventDefault();
          setCommandPaletteOpen(true);
        }
        return;
      }

      const len = visibleBookmarks.length;
      if (len === 0 && e.key !== '/' && e.key !== 'Escape') return;

      switch (e.key) {
        // ── Movement ────────────────────────────
        case 'j':
        case 'ArrowDown':
          e.preventDefault();
          setFocusIndex(focusIndexRef.current + 1);
          break;

        case 'k':
        case 'ArrowUp':
          e.preventDefault();
          setFocusIndex(focusIndexRef.current - 1);
          break;

        case 'G':
          // Shift+G → go to bottom
          e.preventDefault();
          pendingGRef.current = false;
          setFocusIndex(len - 1);
          break;

        case 'g':
          // First 'g' → wait for second
          if (pendingGRef.current) {
            // gg → go to top
            e.preventDefault();
            pendingGRef.current = false;
            clearTimeout(gTimerRef.current);
            setFocusIndex(0);
          } else {
            pendingGRef.current = true;
            gTimerRef.current = setTimeout(() => {
              pendingGRef.current = false;
            }, 500);
          }
          break;

        // ── Search ──────────────────────────────
        case '/':
          e.preventDefault();
          setCommandPaletteOpen(true);
          break;

        // ── Actions ─────────────────────────────
        case 'Enter':
          e.preventDefault();
          {
            const bm = getFocused();
            if (bm) {
              selectBookmark(bm);
              setInspectorOpen(true);
            }
          }
          break;

        case ' ':
          // Space = toggle selection
          e.preventDefault();
          {
            const bm = getFocused();
            if (bm) toggleSelect(bm.id);
          }
          break;

        case 'x':
          // Toggle favorite
          e.preventDefault();
          {
            const bm = getFocused();
            if (bm) {
              updateBookmark(bm.id, { isFavorite: !bm.isFavorite });
            }
          }
          break;

        case 'd':
          // Need dd combo to trash
          // Handle with pending state similar to gg
          break;

        case 'o':
          // Open URL in new tab
          {
            const bm = getFocused();
            if (bm?.url) {
              e.preventDefault();
              window.open(bm.url, '_blank', 'noopener');
            }
          }
          break;

        case 'Escape':
          e.preventDefault();
          clearSelection();
          document
            .querySelectorAll('.aurora-kbd-focus')
            .forEach((el) => el.classList.remove('aurora-kbd-focus'));
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    enabled,
    visibleBookmarks,
    commandPaletteOpen,
    customShortcuts,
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
