// ═══════════════════════════════════════════════════════════════
// Aurora — Drag & Drop Engine (Native HTML5 DnD)
// Supports: bookmark reorder, collection reorder, cross-container
// drag (bookmark → different collection), visual drag overlay,
// drop indicators, touch/mobile via pointer events, multi-select.
// ═══════════════════════════════════════════════════════════════

import type { DragEvent } from 'react';
import { useSelectionStore } from '@/stores/selection-store';

// ── MIME types ──────────────────────────────────────────────
export const DND_MIME_BOOKMARK = 'application/x-aurora-bookmark';
export const DND_MIME_COLLECTION = 'application/x-aurora-collection';
// Legacy alias
export const DND_MIME = DND_MIME_BOOKMARK;

// ── Drag data shape ─────────────────────────────────────────
export type DragItemType = 'bookmark' | 'collection';

export interface DragPayload {
  type: DragItemType;
  id: string;
  /** For multi-select: all ids being dragged */
  ids: string[];
  /** Source collection (for cross-container) */
  sourceCollectionId?: string | null;
}

// ── Module-level state (shared across all components) ───────
let _currentDrag: DragPayload | null = null;
let _overlayEl: HTMLDivElement | null = null;

// ── Start drag helpers ──────────────────────────────────────

/** Start dragging a bookmark (or multi-selection) */
export function startBookmarkDrag(e: DragEvent, id: string, sourceCollectionId?: string | null): void {
  const { selectedIds } = useSelectionStore.getState();
  const ids = selectedIds.has(id) && selectedIds.size > 1
    ? Array.from(selectedIds)
    : [id];

  const payload: DragPayload = {
    type: 'bookmark',
    id,
    ids,
    sourceCollectionId,
  };

  _currentDrag = payload;

  e.dataTransfer.setData(DND_MIME_BOOKMARK, id);
  e.dataTransfer.setData('text/plain', id);
  e.dataTransfer.effectAllowed = 'move';

  // Set drag image (counter badge for multi-select)
  if (ids.length > 1) {
    const badge = createDragBadge(ids.length);
    document.body.appendChild(badge);
    e.dataTransfer.setDragImage(badge, 20, 20);
    requestAnimationFrame(() => badge.remove());
  }

  // Show overlay
  showDragOverlay(payload);
}

/** Start dragging a collection */
export function startCollectionDrag(e: DragEvent, id: string): void {
  const payload: DragPayload = {
    type: 'collection',
    id,
    ids: [id],
  };

  _currentDrag = payload;

  e.dataTransfer.setData(DND_MIME_COLLECTION, id);
  e.dataTransfer.setData('text/plain', id);
  e.dataTransfer.effectAllowed = 'move';

  showDragOverlay(payload);
}

// ── Read drag data ──────────────────────────────────────────

export function readDragId(e: DragEvent): string | null {
  return e.dataTransfer.getData(DND_MIME_BOOKMARK) || null;
}

export function readCollectionDragId(e: DragEvent): string | null {
  return e.dataTransfer.getData(DND_MIME_COLLECTION) || null;
}

export function getCurrentDrag(): DragPayload | null {
  return _currentDrag;
}

export function isDraggingType(type: DragItemType): boolean {
  return _currentDrag?.type === type;
}

/** The ids a drop should affect: the whole selection if the dragged
 *  bookmark belongs to it, otherwise just the dragged one. */
export function resolveDropIds(draggedId: string): string[] {
  const { selectedIds } = useSelectionStore.getState();
  return selectedIds.has(draggedId) && selectedIds.size > 1
    ? Array.from(selectedIds)
    : [draggedId];
}

// ── End drag ────────────────────────────────────────────────

export function endDrag(): void {
  _currentDrag = null;
  hideDragOverlay();
  hideAllDropIndicators();
}

// ── Reorder logic ───────────────────────────────────────────

export type DropPosition = 'before' | 'after' | 'inside';

export interface DropTarget {
  id: string;
  position: DropPosition;
}

/**
 * Compute new sortOrder values after moving items to a new position.
 * Uses fractional indexing: places the item(s) between two neighbors.
 *
 * @param items  — all items in the list, sorted by current sortOrder
 * @param movedIds — the id(s) being moved
 * @param targetId — the id of the item we're dropping next to
 * @param position — 'before' or 'after' the target
 * @returns Map of id → new sortOrder
 */
export function computeReorder<T extends { id: string; sortOrder: number }>(
  items: T[],
  movedIds: string[],
  targetId: string,
  position: 'before' | 'after',
): Map<string, number> {
  const movedSet = new Set(movedIds);
  // Filter out the moved items
  const remaining = items.filter((it) => !movedSet.has(it.id));
  const targetIdx = remaining.findIndex((it) => it.id === targetId);
  if (targetIdx < 0) return new Map();

  // Determine insertion index
  const insertAt = position === 'before' ? targetIdx : targetIdx + 1;

  // Compute sortOrder for each moved item, spaced between neighbors
  const prevOrder = insertAt > 0 ? remaining[insertAt - 1].sortOrder : 0;
  const nextOrder = insertAt < remaining.length
    ? remaining[insertAt].sortOrder
    : prevOrder + (movedIds.length + 1) * 1000;

  const gap = (nextOrder - prevOrder) / (movedIds.length + 1);
  const result = new Map<string, number>();

  movedIds.forEach((id, i) => {
    result.set(id, prevOrder + gap * (i + 1));
  });

  return result;
}

/**
 * Determine drop position (before/after) based on mouse position
 * relative to the target element.
 */
export function getDropPosition(
  e: DragEvent,
  targetEl: HTMLElement,
  orientation: 'vertical' | 'horizontal' = 'vertical',
): 'before' | 'after' {
  const rect = targetEl.getBoundingClientRect();
  if (orientation === 'vertical') {
    const midY = rect.top + rect.height / 2;
    return e.clientY < midY ? 'before' : 'after';
  }
  const midX = rect.left + rect.width / 2;
  return e.clientX < midX ? 'before' : 'after';
}

// ── Drop indicator (the blue line showing where the item will land) ─

let _activeIndicators: HTMLDivElement[] = [];

export function showDropIndicator(
  targetEl: HTMLElement,
  position: 'before' | 'after',
  orientation: 'vertical' | 'horizontal' = 'vertical',
): void {
  hideAllDropIndicators();

  const rect = targetEl.getBoundingClientRect();
  const indicator = document.createElement('div');
  indicator.className = 'aurora-drop-indicator';
  indicator.setAttribute('data-aurora-dnd', 'indicator');

  if (orientation === 'vertical') {
    const y = position === 'before' ? rect.top : rect.bottom;
    Object.assign(indicator.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${y - 1}px`,
      width: `${rect.width}px`,
      height: '2px',
      backgroundColor: 'var(--aurora-primary, #A8E6CF)',
      borderRadius: '1px',
      zIndex: '9999',
      pointerEvents: 'none',
      transition: 'top 80ms ease-out, left 80ms ease-out',
    });
  } else {
    const x = position === 'before' ? rect.left : rect.right;
    Object.assign(indicator.style, {
      position: 'fixed',
      left: `${x - 1}px`,
      top: `${rect.top}px`,
      width: '2px',
      height: `${rect.height}px`,
      backgroundColor: 'var(--aurora-primary, #A8E6CF)',
      borderRadius: '1px',
      zIndex: '9999',
      pointerEvents: 'none',
      transition: 'top 80ms ease-out, left 80ms ease-out',
    });
  }

  document.body.appendChild(indicator);
  _activeIndicators.push(indicator);
}

export function hideAllDropIndicators(): void {
  _activeIndicators.forEach((el) => el.remove());
  _activeIndicators = [];
  // Also clean any orphaned ones
  document.querySelectorAll('[data-aurora-dnd="indicator"]').forEach((el) => el.remove());
}

// ── Drag overlay (floating ghost showing what's being dragged) ──

function showDragOverlay(payload: DragPayload): void {
  hideDragOverlay();

  _overlayEl = document.createElement('div');
  _overlayEl.className = 'aurora-drag-overlay';
  _overlayEl.setAttribute('data-aurora-dnd', 'overlay');

  const count = payload.ids.length;
  const label = payload.type === 'bookmark'
    ? count > 1 ? `${count} bookmarks` : '1 bookmark'
    : '1 collection';

  _overlayEl.innerHTML = `
    <div style="
      position: fixed;
      top: -100px;
      left: -100px;
      padding: 6px 12px;
      background: var(--aurora-surface, #1e2420);
      border: 1px solid var(--aurora-primary, #A8E6CF);
      border-radius: 8px;
      color: var(--aurora-text, #E8F5E9);
      font-size: 12px;
      font-weight: 500;
      pointer-events: none;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 6px;
    ">
      <span style="font-size: 14px;">${payload.type === 'bookmark' ? '🔗' : '📁'}</span>
      <span>Moving ${label}</span>
    </div>
  `;

  document.body.appendChild(_overlayEl);

  // Follow cursor
  const handleMove = (ev: MouseEvent) => {
    const inner = _overlayEl?.firstElementChild as HTMLElement | null;
    if (inner) {
      inner.style.top = `${ev.clientY + 12}px`;
      inner.style.left = `${ev.clientX + 12}px`;
    }
  };
  document.addEventListener('mousemove', handleMove);
  document.addEventListener('dragover', handleMove as any);

  // Store cleanup ref
  (_overlayEl as any).__cleanup = () => {
    document.removeEventListener('mousemove', handleMove);
    document.removeEventListener('dragover', handleMove as any);
  };
}

function hideDragOverlay(): void {
  if (_overlayEl) {
    (_overlayEl as any).__cleanup?.();
    _overlayEl.remove();
    _overlayEl = null;
  }
  // Also clean orphaned
  document.querySelectorAll('[data-aurora-dnd="overlay"]').forEach((el) => {
    (el as any).__cleanup?.();
    el.remove();
  });
}

// ── Drag badge (shows count for multi-select) ───────────────

function createDragBadge(count: number): HTMLDivElement {
  const el = document.createElement('div');
  Object.assign(el.style, {
    position: 'fixed',
    top: '-100px',
    left: '-100px',
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: 'var(--aurora-primary, #A8E6CF)',
    color: 'var(--aurora-bg, #171B19)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: '600',
    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
  });
  el.textContent = String(count);
  return el;
}

// ── Touch/mobile DnD support ────────────────────────────────
// Native HTML5 DnD doesn't work reliably on mobile.
// We provide a touch-based alternative using pointer events.

export interface TouchDragState {
  active: boolean;
  payload: DragPayload | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  threshold: number; // px before drag starts
  scrollAdjust: { x: number; y: number };
}

const TOUCH_THRESHOLD = 10; // px

export function createTouchDragHandlers(
  payload: DragPayload,
  onDragStart?: () => void,
  onDragEnd?: (dropped: boolean) => void,
) {
  let state: TouchDragState = {
    active: false,
    payload,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
    threshold: TOUCH_THRESHOLD,
    scrollAdjust: { x: 0, y: 0 },
  };

  let longPressTimer: ReturnType<typeof setTimeout> | null = null;

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    state.startX = touch.clientX;
    state.startY = touch.clientY;
    state.currentX = touch.clientX;
    state.currentY = touch.clientY;

    // Long press to initiate drag on mobile (300ms)
    longPressTimer = setTimeout(() => {
      state.active = true;
      _currentDrag = payload;
      showDragOverlay(payload);
      onDragStart?.();
      // Provide haptic feedback if available
      if (navigator.vibrate) navigator.vibrate(50);
    }, 300);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    state.currentX = touch.clientX;
    state.currentY = touch.clientY;

    // Cancel long press if moved too much before it triggered
    if (!state.active && longPressTimer) {
      const dx = Math.abs(state.currentX - state.startX);
      const dy = Math.abs(state.currentY - state.startY);
      if (dx > state.threshold || dy > state.threshold) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    }

    if (state.active) {
      e.preventDefault(); // prevent scroll while dragging

      // Update overlay position
      const inner = _overlayEl?.firstElementChild as HTMLElement | null;
      if (inner) {
        inner.style.top = `${state.currentY + 12}px`;
        inner.style.left = `${state.currentX + 12}px`;
      }

      // Find drop target under finger
      const elemUnder = document.elementFromPoint(state.currentX, state.currentY);
      if (elemUnder) {
        const dropTarget = elemUnder.closest('[data-dnd-droppable]');
        if (dropTarget) {
          const rect = dropTarget.getBoundingClientRect();
          const midY = rect.top + rect.height / 2;
          const pos = state.currentY < midY ? 'before' : 'after';
          showDropIndicator(dropTarget as HTMLElement, pos);
        } else {
          hideAllDropIndicators();
        }
      }
    }
  };

  const handleTouchEnd = (_e: React.TouchEvent) => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }

    if (state.active) {
      // Find element under touch end point
      const elemUnder = document.elementFromPoint(state.currentX, state.currentY);
      const dropTarget = elemUnder?.closest('[data-dnd-droppable]');
      const dropped = !!dropTarget;

      if (dropTarget) {
        // Dispatch a custom event so React components can handle the drop
        const rect = dropTarget.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const pos = state.currentY < midY ? 'before' : 'after';

        dropTarget.dispatchEvent(
          new CustomEvent('aurora:touch-drop', {
            bubbles: true,
            detail: {
              payload: state.payload,
              position: pos,
            },
          }),
        );
      }

      endDrag();
      onDragEnd?.(dropped);
    }

    state.active = false;
    state.payload = null;
  };

  return {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
  };
}

// ── Keyboard DnD (accessibility) ────────────────────────────

export function handleKeyboardReorder(
  e: React.KeyboardEvent,
  itemId: string,
  items: { id: string; sortOrder: number }[],
  onReorder: (updates: Map<string, number>) => void,
): boolean {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return false;
  if (!e.altKey) return false; // Alt+Arrow to reorder

  e.preventDefault();
  const currentIdx = items.findIndex((it) => it.id === itemId);
  if (currentIdx < 0) return false;

  const direction = e.key === 'ArrowUp' ? -1 : 1;
  const targetIdx = currentIdx + direction;
  if (targetIdx < 0 || targetIdx >= items.length) return false;

  const targetItem = items[targetIdx];
  const position: 'before' | 'after' = direction < 0 ? 'before' : 'after';

  const updates = computeReorder(items, [itemId], targetItem.id, position);
  onReorder(updates);
  return true;
}
