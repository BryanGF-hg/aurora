// ═══════════════════════════════════════════════════════════════
// Aurora — Content Area (Phase 3: advanced organization)
// Multi-select, eagle-eye, configurable cards, filter bar
// ═══════════════════════════════════════════════════════════════

import { useState, useCallback, useMemo, useEffect, useRef, type RefObject } from 'react';
import { useVirtualList } from '@/hooks/useVirtualList';
import { LazyImage } from '@/components/common/LazyImage';
import {
  ExternalLink,
  Star,
  MoreHorizontal,
  Loader2,
  BookmarkX,
  Check,
  Highlighter,
  StickyNote,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { HoverActions } from './HoverActions';
import { ContextMenu } from './ContextMenu';
import { ShareDialog } from '../sharing/ShareDialog';
import { useLongPress } from '@/hooks/useLongPress';
import { useUIStore } from '@/stores/ui-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useTagStore } from '@/stores/tag-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useFilterStore } from '@/stores/filter-store';
import { usePreviewStore } from '@/stores/preview-store';
import { useSettingsStore } from '@/stores/settings-store';
import {
  startBookmarkDrag,
  getCurrentDrag,
  endDrag,
  computeReorder,
  getDropPosition,
  showDropIndicator,
  hideAllDropIndicators,
} from '@/lib/dnd';
import { richThumb } from '@/lib/preview';
import { type ActiveFilters, isFiltering } from './FilterBar';

// Single-click behavior, configurable in Settings → Appearance.
export function activateBookmark(bm: Bookmark): void {
  const action = useSettingsStore.getState().settings.bookmarkClickAction;
  if (action === 'newtab') {
    openBookmark(bm);
  } else if (action === 'preview') {
    window.dispatchEvent(new CustomEvent('aurora:preview-bookmark', { detail: bm }));
  } else {
    // inspector (default) — select the bookmark to open in inspector panel
    useBookmarkStore.getState().selectBookmark(bm);
  }
}

/** Shared <img> error handler: show a generated thumbnail and flag the
 *  bookmark as having a broken preview (for "Regenerate" in Settings). */
function handleCoverError(e: React.SyntheticEvent<HTMLImageElement>, bm: Bookmark): void {
  const img = e.currentTarget;
  if (img.dataset.fallback === '1') return; // already swapped — avoid loops
  img.dataset.fallback = '1';
  img.src = richThumb(bm.domain || '', bm.title || '?');
  usePreviewStore.getState().markBroken(bm.id);
}
import { BatchToolbar } from './BatchToolbar';
import type { Bookmark, Tag, CardVisibility } from '@/types';
import clsx from 'clsx';

// ── Default card visibility (matches DEFAULT_SETTINGS) ──────
const DEFAULT_VISIBILITY: CardVisibility = {
  cover: true,
  title: true,
  description: true,
  note: false,
  tags: true,
  highlights: false,
  url: true,
  date: true,
};

// ── Tag badge ───────────────────────────────────────────────
function TagBadge({ tag }: { tag: Tag }) {
  return (
    <span
      className="text-2xs px-1.5 py-0.5 rounded-full"
      style={{
        backgroundColor: tag.color + '22',
        color: tag.color,
      }}
    >
      {tag.name}
    </span>
  );
}

function TagList({ tagIds, max = 3 }: { tagIds: string[]; max?: number }) {
  const getTagsByIds = useTagStore((s) => s.getTagsByIds);
  const tags = getTagsByIds(tagIds).slice(0, max);
  if (tags.length === 0) return null;
  return (
    <div className="flex gap-1 flex-wrap">
      {tags.map((tag) => (
        <TagBadge key={tag.id} tag={tag} />
      ))}
      {tagIds.length > max && (
        <span className="text-2xs text-aurora-text-muted">
          +{tagIds.length - max}
        </span>
      )}
    </div>
  );
}

// ── Selection checkbox ──────────────────────────────────────
function SelectionCheckbox({
  id,
  orderedIds,
}: {
  id: string;
  orderedIds: string[];
}) {
  const { selectedIds, toggle, rangeTo, isSelecting } = useSelectionStore();
  const checked = selectedIds.has(id);

  if (!isSelecting && !checked) return null;

  return (
    <button
      className={clsx(
        'w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors',
        checked
          ? 'bg-aurora-primary border-aurora-primary'
          : 'border-aurora-border hover:border-aurora-primary/50',
      )}
      onClick={(e) => {
        e.stopPropagation();
        if (e.shiftKey) {
          rangeTo(id, orderedIds);
        } else {
          toggle(id);
        }
      }}
      aria-label={checked ? 'Deselect' : 'Select'}
    >
      {checked && <Check size={12} className="text-aurora-bg" />}
    </button>
  );
}

// Open a bookmark's URL (double-click / 'o' key / keyboard Enter-to-open)
export function openBookmark(bm: Bookmark): void {
  // Media bookmarks (image/video) have no navigable URL — preview instead
  if (bm.type === 'image' || bm.type === 'video') {
    window.dispatchEvent(new CustomEvent('aurora:preview-bookmark', { detail: bm }));
    return;
  }
  if (!bm.url || bm.url.trim() === '') return;
  try {
    window.open(bm.url, '_blank', 'noopener,noreferrer');
  } catch {
    // Invalid URL string — fall back to preview
    window.dispatchEvent(new CustomEvent('aurora:preview-bookmark', { detail: bm }));
  }
}

// ── Card view ───────────────────────────────────────────────
function BookmarkCard({
  bookmark,
  orderedIds,
  visibility,
}: {
  bookmark: Bookmark;
  orderedIds: string[];
  visibility: CardVisibility;
}) {
  const toggleFavorite = useBookmarkStore((s) => s.toggleFavorite);
  const coverPosition = useSettingsStore((s) => s.settings.coverPosition);
  const { selectedIds, toggle, rangeTo, isSelecting } = useSelectionStore();
  const isSelected = selectedIds.has(bookmark.id);
  const showCover = visibility.cover && !!bookmark.coverUrl;

  const openCtx = useCallback((pos: { x: number; y: number }) => {
    window.dispatchEvent(new CustomEvent('aurora:context-menu', { detail: { bookmark, position: pos } }));
  }, [bookmark]);
  const longPress = useLongPress(openCtx);

  const handleClick = (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      toggle(bookmark.id);
    } else if (e.shiftKey) {
      e.preventDefault();
      rangeTo(bookmark.id, orderedIds);
    } else if (isSelecting) {
      toggle(bookmark.id);
    } else {
      activateBookmark(bookmark);
    }
  };

  const sideThumb = showCover && coverPosition !== 'top' && (
    <LazyImage
      src={bookmark.coverUrl}
      alt=""
      draggable={false}
      className="w-16 h-16 rounded-md object-cover shrink-0"
      onError={(e) => handleCoverError(e, bookmark)}
    />
  );

  const created = visibility.date
    ? new Date(bookmark.createdAt).toLocaleDateString()
    : null;

  return (
    <div
      className={clsx(
        'group rounded-lg border transition-all duration-120 cursor-pointer select-none',
        isSelected
          ? 'border-aurora-primary bg-aurora-primary/5'
          : 'hover:border-aurora-border-strong',
      )}
      style={{
        padding: 'var(--aurora-density-card-p)',
        backgroundColor: isSelected
          ? undefined
          : 'var(--aurora-surface)',
        borderColor: isSelected ? undefined : 'var(--aurora-border)',
      }}
      onClick={handleClick}
      onDoubleClick={(e) => openCtx({ x: e.clientX, y: e.clientY })}
      onContextMenu={(e) => { e.preventDefault(); openCtx({ x: e.clientX, y: e.clientY }); }}
      {...longPress}
    >
      {showCover && coverPosition === 'top' && (
        <LazyImage
          src={bookmark.coverUrl}
          alt=""
          draggable={false}
          className="w-full h-32 rounded-md object-cover mb-2"
          onError={(e) => handleCoverError(e, bookmark)}
        />
      )}
      <div className={clsx('flex items-start gap-3', coverPosition === 'right' && 'flex-row-reverse')}>
        {sideThumb}
        <SelectionCheckbox id={bookmark.id} orderedIds={orderedIds} />
        <span className="text-xl mt-0.5">{bookmark.favicon}</span>
        <div className="flex-1 min-w-0">
          {visibility.title && (
            <h3 className="text-sm font-medium aurora-truncate text-aurora-text">
              {bookmark.title}
            </h3>
          )}
          {visibility.description && bookmark.description && (
            <p className="text-xs text-aurora-text-muted mt-0.5 aurora-truncate">
              {bookmark.description}
            </p>
          )}
          {visibility.note && bookmark.note && (
            <p className="text-xs text-aurora-primary/70 mt-0.5 aurora-truncate flex items-center gap-1">
              <StickyNote size={10} />
              {bookmark.note}
            </p>
          )}
          <div className="flex items-center gap-2 mt-2">
            {visibility.url && (
              <span className="text-xs text-aurora-text-muted font-mono">
                {bookmark.domain}
              </span>
            )}
            {visibility.tags && bookmark.tagIds.length > 0 && (
              <>
                <span className="text-aurora-border">·</span>
                <TagList tagIds={bookmark.tagIds} />
              </>
            )}
            {created && (
              <>
                <span className="text-aurora-border">·</span>
                <span className="text-2xs text-aurora-text-muted">{created}</span>
              </>
            )}
          </div>
        </div>
        <HoverActions bookmark={bookmark} />
      </div>
    </div>
  );
}

// ── List view ───────────────────────────────────────────────
function BookmarkListItem({
  bookmark,
  orderedIds,
}: {
  bookmark: Bookmark;
  orderedIds: string[];
}) {
  const toggleFavorite = useBookmarkStore((s) => s.toggleFavorite);
  const { selectedIds, toggle, rangeTo, isSelecting } = useSelectionStore();
  const isSelected = selectedIds.has(bookmark.id);

  const openCtx = useCallback((pos: { x: number; y: number }) => {
    window.dispatchEvent(new CustomEvent('aurora:context-menu', { detail: { bookmark, position: pos } }));
  }, [bookmark]);
  const longPress = useLongPress(openCtx);

  const handleClick = (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      toggle(bookmark.id);
    } else if (e.shiftKey) {
      e.preventDefault();
      rangeTo(bookmark.id, orderedIds);
    } else if (isSelecting) {
      toggle(bookmark.id);
    } else {
      activateBookmark(bookmark);
    }
  };

  return (
    <div
      className={clsx(
        'group flex items-center gap-3 px-3 rounded-aurora transition-colors duration-120 cursor-pointer select-none',
        isSelected
          ? 'bg-aurora-primary/10'
          : 'hover:bg-aurora-surface-hover',
      )}
      style={{ paddingTop: 'var(--aurora-density-py)', paddingBottom: 'var(--aurora-density-py)' }}
      onClick={handleClick}
      onDoubleClick={(e) => openCtx({ x: e.clientX, y: e.clientY })}
      {...longPress}
      onContextMenu={(e) => { e.preventDefault(); openCtx({ x: e.clientX, y: e.clientY }); }}
    >
      <SelectionCheckbox id={bookmark.id} orderedIds={orderedIds} />
      <span className="text-base">{bookmark.favicon}</span>
      {bookmark.isFavorite && (
        <Star
          size={12}
          className="text-aurora-warning fill-aurora-warning shrink-0"
        />
      )}
      <span className="flex-1 text-sm aurora-truncate text-aurora-text">
        {bookmark.title}
      </span>
      <span className="text-xs text-aurora-text-muted font-mono hidden sm:inline">
        {bookmark.domain}
      </span>
      <div className="hidden md:flex gap-1">
        <TagList tagIds={bookmark.tagIds} max={2} />
      </div>
      <HoverActions bookmark={bookmark} />
    </div>
  );
}

// ── Eagle-eye view ──────────────────────────────────────────
function EagleEyeGrid({
  bookmarks,
  orderedIds,
  thumbSize,
  collectionId,
}: {
  bookmarks: Bookmark[];
  orderedIds: string[];
  thumbSize: number;
  collectionId?: string | null;
}) {
  const { selectedIds, toggle, rangeTo, isSelecting } = useSelectionStore();
  const reorderBookmarks = useBookmarkStore((s) => s.reorderBookmarks);

  const handleClick = (bm: Bookmark, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      toggle(bm.id);
    } else if (e.shiftKey) {
      e.preventDefault();
      rangeTo(bm.id, orderedIds);
    } else if (isSelecting) {
      toggle(bm.id);
    } else {
      activateBookmark(bm);
    }
  };

  const compact = thumbSize <= 80;

  return (
    <div
      className="grid gap-1.5"
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${thumbSize}px, 1fr))`,
      }}
    >
      {bookmarks.map((bm, i) => {
        const isSelected = selectedIds.has(bm.id);
        return (
          <div
            key={bm.id}
            draggable
            data-dnd-droppable
            onDragStart={(e) => startBookmarkDrag(e, bm.id, collectionId)}
            onDragOver={(e) => {
              e.preventDefault();
              const drag = getCurrentDrag();
              if (!drag || drag.type !== 'bookmark' || drag.id === bm.id) return;
              e.dataTransfer.dropEffect = 'move';
              const pos = getDropPosition(e as any, e.currentTarget as HTMLElement, 'horizontal');
              showDropIndicator(e.currentTarget as HTMLElement, pos, 'horizontal');
            }}
            onDragLeave={() => hideAllDropIndicators()}
            onDrop={async (e) => {
              e.preventDefault();
              hideAllDropIndicators();
              const drag = getCurrentDrag();
              if (!drag || drag.type !== 'bookmark' || drag.id === bm.id) return;
              const pos = getDropPosition(e as any, e.currentTarget as HTMLElement, 'horizontal');
              const updates = computeReorder(bookmarks, drag.ids, bm.id, pos);
              if (updates.size > 0) await reorderBookmarks(updates);
              endDrag();
            }}
            onDragEnd={() => endDrag()}
          >
            <EagleEyeItem
              bookmark={bm}
              thumbSize={thumbSize}
              compact={compact}
              isSelected={isSelected}
              onClick={(e) => handleClick(bm, e)}
            />
          </div>
        );
      })}
    </div>
  );
}

// ── Nav label helper ────────────────────────────────────────
function getNavTitle(
  nav: ReturnType<typeof useBookmarkStore.getState>['currentNav'],
): string {
  switch (nav.type) {
    case 'all': return 'All bookmarks';
    case 'unsorted': return 'Unsorted';
    case 'favorites': return 'Favorites';
    case 'recent': return 'Recent';
    case 'archived': return 'Archived';
    case 'trash': return 'Trash';
    case 'collection': return 'Collection';
    case 'folder': return 'Folder';
    case 'tag': return 'Tag';
    case 'bookmarkType': {
      const labels: Record<string, string> = {
        link: 'Links', note: 'Notes', image: 'Images',
        video: 'Videos', pdf: 'PDFs', file: 'Files',
      };
      return labels[nav.bookmarkType] ?? nav.bookmarkType;
    }
    case 'noTags': return 'Without tags';
  }
}

// ── Eagle-eye item (uses hooks for long-press) ──────────────
function EagleEyeItem({
  bookmark, thumbSize, compact, isSelected, onClick,
}: {
  bookmark: Bookmark; thumbSize: number; compact: boolean;
  isSelected: boolean; onClick: (e: React.MouseEvent) => void;
}) {
  const openCtx = useCallback((pos: { x: number; y: number }) => {
    window.dispatchEvent(new CustomEvent('aurora:context-menu', { detail: { bookmark, position: pos } }));
  }, [bookmark]);
  const longPress = useLongPress(openCtx);

  return (
    <div
      className={clsx(
        'group rounded-lg border overflow-hidden cursor-pointer select-none transition-all duration-120',
        isSelected
          ? 'border-aurora-primary ring-1 ring-aurora-primary/30'
          : 'border-aurora-border hover:border-aurora-border-strong',
      )}
      style={{
        backgroundColor: 'var(--aurora-surface)',
        minHeight: `${thumbSize}px`,
      }}
      onClick={onClick}
      onDoubleClick={(e) => openCtx({ x: e.clientX, y: e.clientY })}
      onContextMenu={(e) => { e.preventDefault(); openCtx({ x: e.clientX, y: e.clientY }); }}
      {...longPress}
    >
      <div
        className="w-full flex items-center justify-center overflow-hidden"
        style={{
          height: `${Math.max(thumbSize * 0.6, 40)}px`,
          backgroundColor: 'var(--aurora-surface-hover)',
        }}
      >
        {bookmark.coverUrl ? (
          <LazyImage
            src={bookmark.coverUrl}
            alt=""
            draggable={false}
            className="w-full h-full object-cover"
            onError={(e) => handleCoverError(e, bookmark)}
          />
        ) : (
          <span style={{ fontSize: compact ? '1.2rem' : '2rem' }}>{bookmark.favicon}</span>
        )}
      </div>
      {!compact && (
        <div className="p-1.5">
          <p className="text-2xs font-medium text-aurora-text leading-tight aurora-truncate">
            {bookmark.title}
          </p>
          <p className="text-2xs text-aurora-text-muted font-mono aurora-truncate mt-0.5">
            {bookmark.domain}
          </p>
        </div>
      )}
      {compact && (
        <div className="px-1 py-0.5">
          <p className="text-aurora-text leading-none aurora-truncate" style={{ fontSize: '0.55rem' }}>
            {bookmark.title}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Headline item (uses hooks for long-press) ───────────────
function HeadlineItem({ bookmark, orderedIds }: { bookmark: Bookmark; orderedIds: string[] }) {
  const openCtx = useCallback((pos: { x: number; y: number }) => {
    window.dispatchEvent(new CustomEvent('aurora:context-menu', { detail: { bookmark, position: pos } }));
  }, [bookmark]);
  const longPress = useLongPress(openCtx);

  return (
    <div
      className="group flex items-start gap-3 px-3 rounded-aurora cursor-pointer select-none hover:bg-aurora-surface-hover transition-colors"
      style={{ paddingTop: 'var(--aurora-density-py)', paddingBottom: 'var(--aurora-density-py)' }}
      onClick={() => {
        if (useSelectionStore.getState().isSelecting) {
          useSelectionStore.getState().toggle(bookmark.id);
        } else {
          activateBookmark(bookmark);
        }
      }}
      onDoubleClick={(e) => openCtx({ x: e.clientX, y: e.clientY })}
      onContextMenu={(e) => { e.preventDefault(); openCtx({ x: e.clientX, y: e.clientY }); }}
      {...longPress}
    >
      <SelectionCheckbox id={bookmark.id} orderedIds={orderedIds} />
      <span className="text-base mt-0.5">{bookmark.favicon}</span>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-medium text-aurora-text aurora-truncate">
          {bookmark.title}
        </h3>
        {bookmark.description && (
          <p className="text-xs text-aurora-text-muted mt-0.5 line-clamp-2">
            {bookmark.description}
          </p>
        )}
        {bookmark.excerpt && !bookmark.description && (
          <p className="text-xs text-aurora-text-muted mt-0.5 line-clamp-2">
            {bookmark.excerpt}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-2xs text-aurora-text-muted font-mono">
            {bookmark.domain}
          </span>
          <span className="text-aurora-border">·</span>
          <span className="text-2xs text-aurora-text-muted">
            {new Date(bookmark.createdAt).toLocaleDateString()}
          </span>
          {bookmark.tagIds.length > 0 && (
            <>
              <span className="text-aurora-border">·</span>
              <TagList tagIds={bookmark.tagIds} max={3} />
            </>
          )}
        </div>
      </div>
      {bookmark.isFavorite && (
        <Star size={12} className="text-aurora-warning fill-aurora-warning mt-1 shrink-0" />
      )}
    </div>
  );
}

// ── Moodboard item (uses hooks for long-press) ──────────────
function MoodboardItem({ bookmark, orderedIds }: { bookmark: Bookmark; orderedIds: string[] }) {
  const openCtx = useCallback((pos: { x: number; y: number }) => {
    window.dispatchEvent(new CustomEvent('aurora:context-menu', { detail: { bookmark, position: pos } }));
  }, [bookmark]);
  const longPress = useLongPress(openCtx);
  const idx = orderedIds.indexOf(bookmark.id);

  return (
    <div
      className="break-inside-avoid rounded-lg border overflow-hidden cursor-pointer select-none group transition-all hover:border-aurora-border-strong"
      style={{
        backgroundColor: 'var(--aurora-surface)',
        borderColor: 'var(--aurora-border)',
      }}
      onClick={() => {
        if (useSelectionStore.getState().isSelecting) {
          useSelectionStore.getState().toggle(bookmark.id);
        } else {
          activateBookmark(bookmark);
        }
      }}
      onDoubleClick={(e) => openCtx({ x: e.clientX, y: e.clientY })}
      onContextMenu={(e) => { e.preventDefault(); openCtx({ x: e.clientX, y: e.clientY }); }}
      {...longPress}
    >
      <div
        className="w-full flex items-center justify-center overflow-hidden"
        style={{
          height: `${100 + (idx % 4) * 40}px`,
          backgroundColor: 'var(--aurora-surface-hover)',
        }}
      >
        {bookmark.coverUrl ? (
          <LazyImage
            src={bookmark.coverUrl}
            alt=""
            draggable={false}
            className="w-full h-full object-cover"
            onError={(e) => handleCoverError(e, bookmark)}
          />
        ) : (
          <span className="text-3xl">{bookmark.favicon}</span>
        )}
      </div>
      <div className="p-2">
        <p className="text-xs font-medium text-aurora-text leading-tight aurora-truncate">
          {bookmark.title}
        </p>
        <p className="text-2xs text-aurora-text-muted font-mono mt-0.5">
          {bookmark.domain}
        </p>
      </div>
    </div>
  );
}

// ── Empty state ─────────────────────────────────────────────
function EmptyState({
  nav,
  filtered,
}: {
  nav: ReturnType<typeof useBookmarkStore.getState>['currentNav'];
  filtered: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <BookmarkX
        size={48}
        className="text-aurora-text-muted mb-4"
        strokeWidth={1}
      />
      <p className="text-sm text-aurora-text-muted">
        {filtered
          ? 'No bookmarks match the current filters'
          : nav.type === 'trash'
            ? 'Trash is empty'
            : nav.type === 'favorites'
              ? 'No favorites yet'
              : 'No bookmarks here yet'}
      </p>
      {!filtered && nav.type !== 'trash' && (
        <p className="text-xs text-aurora-text-muted mt-1">
          Press{' '}
          <kbd className="px-1 py-0.5 rounded bg-aurora-surface text-aurora-text-muted text-2xs font-mono border border-aurora-border">
            +
          </kbd>{' '}
          to add one
        </p>
      )}
    </div>
  );
}

// ── Client-side filter logic ────────────────────────────────
function applyFilters(bookmarks: Bookmark[], f: ActiveFilters): Bookmark[] {
  if (!isFiltering(f)) return bookmarks;

  return bookmarks.filter((bm) => {
    if (f.types.length > 0 && !f.types.includes(bm.type)) return false;

    if (f.domains.length > 0 && !f.domains.includes(bm.domain)) return false;

    if (f.tagIds.length > 0 && !f.tagIds.some((t) => bm.tagIds.includes(t)))
      return false;

    if (
      f.excludeTagIds.length > 0 &&
      f.excludeTagIds.some((t) => bm.tagIds.includes(t))
    )
      return false;

    if (f.hasNote === true && !bm.note) return false;

    if (f.noTags && bm.tagIds.length > 0) return false;

    // Date range
    if (f.dateFrom) {
      const from = new Date(f.dateFrom).getTime();
      if (bm.createdAt < from) return false;
    }
    if (f.dateTo) {
      const to = new Date(f.dateTo).getTime() + 86_400_000; // inclusive end
      if (bm.createdAt >= to) return false;
    }

    return true;
  });
}

// ── Draggable bookmark wrapper (handles reorder DnD) ────────
function DraggableBookmark({
  bookmark,
  index,
  allBookmarks,
  orientation = 'vertical',
  collectionId,
  children,
}: {
  bookmark: Bookmark;
  index: number;
  allBookmarks: Bookmark[];
  orientation?: 'vertical' | 'horizontal';
  collectionId?: string | null;
  children: React.ReactNode;
}) {
  const reorderBookmarks = useBookmarkStore((s) => s.reorderBookmarks);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const drag = getCurrentDrag();
    if (!drag || drag.type !== 'bookmark') return;
    if (drag.id === bookmark.id) return;

    e.dataTransfer.dropEffect = 'move';
    const target = e.currentTarget as HTMLElement;
    const pos = getDropPosition(e as any, target, orientation);
    showDropIndicator(target, pos, orientation);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    hideAllDropIndicators();
    const drag = getCurrentDrag();
    if (!drag || drag.type !== 'bookmark') return;
    if (drag.id === bookmark.id) return;

    const target = e.currentTarget as HTMLElement;
    const pos = getDropPosition(e as any, target, orientation);
    const updates = computeReorder(allBookmarks, drag.ids, bookmark.id, pos);
    if (updates.size > 0) await reorderBookmarks(updates);
    endDrag();
  };

  const handleDragLeave = () => {
    hideAllDropIndicators();
  };

  return (
    <div
      data-bookmark-index={index}
      data-dnd-droppable
      draggable
      onDragStart={(e) => startBookmarkDrag(e, bookmark.id, collectionId)}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragLeave={handleDragLeave}
      onDragEnd={() => endDrag()}
    >
      {children}
    </div>
  );
}

// ── Main content area ───────────────────────────────────────
export function ContentArea() {
  const viewMode = useUIStore((s) => s.viewMode);
  const { bookmarks, currentNav, isLoading, reorderBookmarks } = useBookmarkStore();
  const currentCollectionId = currentNav.type === 'collection' ? currentNav.id : null;
  const focusMode = useSettingsStore((s) => s.settings.focusMode);

  // Filters (shared with the navbar filter panel)
  const filters = useFilterStore((s) => s.filters);
  const filtered = useMemo(
    () => applyFilters(bookmarks, filters),
    [bookmarks, filters],
  );
  const orderedIds = useMemo(() => filtered.map((b) => b.id), [filtered]);

  // Eagle-eye zoom slider
  const [thumbSize, setThumbSize] = useState(160);

  // ── Virtual scrolling ──────────────────────────────────────
  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset scroll position on every navigation change (fixes Unsorted/view switch bug)
  const navKey = currentNav.type + ('id' in currentNav ? (currentNav as any).id : '');
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [navKey, viewMode]);

  // Estimated item heights per view mode (px)
  const estimatedItemHeight = useMemo(() => {
    switch (viewMode) {
      case 'list': return 56;
      case 'headlines': return 44;
      case 'cards': return 280;
      case 'eagle-eye': return thumbSize + 24;
      case 'moodboard': return 260;
      default: return 72;
    }
  }, [viewMode, thumbSize]);

  // Column counts per view mode (approximate — matches Tailwind breakpoints)
  const columns = useMemo(() => {
    if (viewMode === 'list' || viewMode === 'headlines') return 1;
    if (viewMode === 'cards') return 2; // sm:2, xl:3 — use median
    if (viewMode === 'eagle-eye') {
      const containerWidth = scrollRef.current?.clientWidth ?? 800;
      return Math.max(1, Math.floor(containerWidth / (thumbSize + 8)));
    }
    if (viewMode === 'moodboard') return 3; // columns-2 sm:3 lg:4 — use median
    return 1;
  }, [viewMode, thumbSize]);

  const virtual = useVirtualList({
    itemCount: filtered.length,
    estimatedItemHeight,
    overscan: 8,
    columns,
    containerRef: scrollRef as RefObject<HTMLElement | null>,
  });

  const visibleSlice = useMemo(
    () => filtered.slice(virtual.startIndex, virtual.endIndex),
    [filtered, virtual.startIndex, virtual.endIndex],
  );

  // Context menu state (double-click / long-press / right-click)
  const [ctxMenu, setCtxMenu] = useState<{
    bookmark: Bookmark;
    position: { x: number; y: number };
  } | null>(null);

  // Share dialog state
  const [shareBookmark, setShareBookmark] = useState<Bookmark | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const { bookmark, position } = (e as CustomEvent).detail;
      setCtxMenu({ bookmark, position });
    };
    const shareHandler = (e: Event) => {
      setShareBookmark((e as CustomEvent).detail);
    };
    window.addEventListener('aurora:context-menu', handler);
    window.addEventListener('aurora:share-bookmark', shareHandler);
    return () => {
      window.removeEventListener('aurora:context-menu', handler);
      window.removeEventListener('aurora:share-bookmark', shareHandler);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 size={24} className="text-aurora-primary animate-spin" />
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-4" style={{ overscrollBehavior: 'contain' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-medium text-aurora-text">
            {getNavTitle(currentNav)}
          </h1>
          <p className="text-xs text-aurora-text-muted mt-0.5">
            {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            {isFiltering(filters) && ` (${bookmarks.length} total)`}
          </p>
        </div>
      </div>

      {/* Eagle-eye zoom controls */}
      {viewMode === 'eagle-eye' && (
        <div className="flex items-center gap-2 mb-3">
          <ZoomOut size={14} className="text-aurora-text-muted" />
          <input
            type="range"
            min={40}
            max={320}
            step={10}
            value={thumbSize}
            onChange={(e) => setThumbSize(Number(e.target.value))}
            className="flex-1 h-1 accent-aurora-primary"
          />
          <ZoomIn size={14} className="text-aurora-text-muted" />
          <span className="text-2xs text-aurora-text-muted tabular-nums w-8 text-right">
            {thumbSize}
          </span>
        </div>
      )}

      {/* Content — virtual scrolled: only visible items are mounted */}
      {filtered.length === 0 ? (
        <EmptyState nav={currentNav} filtered={isFiltering(filters)} />
      ) : (
        <div style={{ height: virtual.totalHeight, position: 'relative' }}>
          <div style={{ transform: `translateY(${virtual.offsetTop}px)` }}>
            {viewMode === 'list' ? (
              <div className="flex flex-col" style={{ gap: 'var(--aurora-density-gap)' }}>
                {visibleSlice.map((bm, i) => (
                  <DraggableBookmark key={bm.id} bookmark={bm} index={virtual.startIndex + i} allBookmarks={filtered} collectionId={currentCollectionId}>
                    <BookmarkListItem
                      bookmark={bm}
                      orderedIds={orderedIds}
                    />
                  </DraggableBookmark>
                ))}
              </div>
            ) : viewMode === 'cards' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" style={{ gap: 'var(--aurora-density-grid-gap)' }}>
                {visibleSlice.map((bm, i) => (
                  <DraggableBookmark key={bm.id} bookmark={bm} index={virtual.startIndex + i} allBookmarks={filtered} collectionId={currentCollectionId}>
                    <BookmarkCard
                      bookmark={bm}
                      orderedIds={orderedIds}
                      visibility={DEFAULT_VISIBILITY}
                    />
                  </DraggableBookmark>
                ))}
              </div>
            ) : viewMode === 'eagle-eye' ? (
              <EagleEyeGrid
                bookmarks={visibleSlice}
                orderedIds={orderedIds}
                thumbSize={thumbSize}
                collectionId={currentCollectionId}
              />
            ) : viewMode === 'headlines' ? (
              <div className="flex flex-col" style={{ gap: 'var(--aurora-density-gap)' }}>
                {visibleSlice.map((bm, i) => (
                  <DraggableBookmark key={bm.id} bookmark={bm} index={virtual.startIndex + i} allBookmarks={filtered} collectionId={currentCollectionId}>
                    <HeadlineItem bookmark={bm} orderedIds={orderedIds} />
                  </DraggableBookmark>
                ))}
              </div>
            ) : viewMode === 'moodboard' ? (
              <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
                {visibleSlice.map((bm, i) => (
                  <DraggableBookmark key={bm.id} bookmark={bm} index={virtual.startIndex + i} allBookmarks={filtered} collectionId={currentCollectionId}>
                    <MoodboardItem bookmark={bm} orderedIds={orderedIds} />
                  </DraggableBookmark>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Batch toolbar */}
      <BatchToolbar />

      {/* Context menu (double-click on desktop / long-press on mobile) */}
      {ctxMenu && (
        <ContextMenu
          bookmark={ctxMenu.bookmark}
          position={ctxMenu.position}
          onClose={() => setCtxMenu(null)}
        />
      )}

      {/* Share dialog */}
      {shareBookmark && (
        <ShareDialog
          bookmark={shareBookmark}
          onClose={() => setShareBookmark(null)}
        />
      )}
    </div>
  );
}
