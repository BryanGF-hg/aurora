// ═══════════════════════════════════════════════════════════════
// Aurora — Selection Store (Zustand)
// Multi-select: Shift-click range, Ctrl-click toggle, select-all
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';

interface SelectionState {
  // State
  selectedIds: Set<string>;
  lastSelectedId: string | null;
  isSelecting: boolean;        // True when any item selected (shows batch bar)

  // Actions
  toggle: (id: string) => void;              // Ctrl/Cmd + click
  rangeTo: (id: string, orderedIds: string[]) => void; // Shift + click
  selectOnly: (id: string) => void;          // Plain click in select mode
  selectAll: (ids: string[]) => void;
  deselectAll: () => void;
  removeFromSelection: (ids: string[]) => void;
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  selectedIds: new Set(),
  lastSelectedId: null,
  isSelecting: false,

  toggle: (id) => {
    const { selectedIds } = get();
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    set({
      selectedIds: next,
      lastSelectedId: id,
      isSelecting: next.size > 0,
    });
  },

  rangeTo: (id, orderedIds) => {
    const { lastSelectedId, selectedIds } = get();
    if (!lastSelectedId) {
      // No anchor — just toggle this one
      get().toggle(id);
      return;
    }

    const startIdx = orderedIds.indexOf(lastSelectedId);
    const endIdx = orderedIds.indexOf(id);
    if (startIdx === -1 || endIdx === -1) {
      get().toggle(id);
      return;
    }

    const lo = Math.min(startIdx, endIdx);
    const hi = Math.max(startIdx, endIdx);
    const next = new Set(selectedIds);
    for (let i = lo; i <= hi; i++) {
      const orderedId = orderedIds[i];
      if (orderedId) next.add(orderedId);
    }

    set({
      selectedIds: next,
      lastSelectedId: id,
      isSelecting: next.size > 0,
    });
  },

  selectOnly: (id) => {
    set({
      selectedIds: new Set([id]),
      lastSelectedId: id,
      isSelecting: true,
    });
  },

  selectAll: (ids) => {
    set({
      selectedIds: new Set(ids),
      lastSelectedId: ids[ids.length - 1] ?? null,
      isSelecting: ids.length > 0,
    });
  },

  deselectAll: () => {
    set({
      selectedIds: new Set(),
      lastSelectedId: null,
      isSelecting: false,
    });
  },

  removeFromSelection: (ids) => {
    const { selectedIds } = get();
    const next = new Set(selectedIds);
    for (const id of ids) next.delete(id);
    set({
      selectedIds: next,
      isSelecting: next.size > 0,
    });
  },
}));
