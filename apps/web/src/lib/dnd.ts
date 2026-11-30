// ═══════════════════════════════════════════════════════════════
// Aurora — Drag & Drop helpers (bookmarks → collections / quick links)
// Uses native HTML5 DnD. Dragging a bookmark that is part of a
// multi-selection moves the whole selection.
// ═══════════════════════════════════════════════════════════════

import type { DragEvent } from 'react';
import { useSelectionStore } from '@/stores/selection-store';

export const DND_MIME = 'application/x-aurora-bookmark';

export function startBookmarkDrag(e: DragEvent, id: string): void {
  e.dataTransfer.setData(DND_MIME, id);
  e.dataTransfer.setData('text/plain', id);
  e.dataTransfer.effectAllowed = 'move';
}

export function readDragId(e: DragEvent): string | null {
  return e.dataTransfer.getData(DND_MIME) || e.dataTransfer.getData('text/plain') || null;
}

/** The ids a drop should affect: the whole selection if the dragged
 *  bookmark belongs to it, otherwise just the dragged one. */
export function resolveDropIds(draggedId: string): string[] {
  const { selectedIds } = useSelectionStore.getState();
  return selectedIds.has(draggedId) && selectedIds.size > 1
    ? Array.from(selectedIds)
    : [draggedId];
}
