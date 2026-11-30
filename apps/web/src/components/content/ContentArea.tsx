// ═══════════════════════════════════════════════════════════════
// Aurora — Content Area (Phase 3: advanced organization)
// Multi-select, eagle-eye, configurable cards, filter bar
// ═══════════════════════════════════════════════════════════════

import { useState, useMemo, useEffect } from 'react';
import {
  ExternalLink,
  Eye,
  Star,
  MoreHorizontal,
  Loader2,
  BookmarkX,
  Check,
  StickyNote,
  ZoomIn,
  ZoomOut,
  RefreshCw,
} from 'lucide-react';
import { useUIStore } from '@/stores/ui-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useTagStore } from '@/stores/tag-store';
import { useCollectionStore } from '@/stores/collection-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useFilterStore } from '@/stores/filter-store';
import { startBookmarkDrag } from '@/lib/dnd';
import { type ActiveFilters, isFiltering } from './filter-types';
import { BatchToolbar } from './BatchToolbar';
import { fetchMetadata } from '@/lib/sync-client';
import type { Bookmark, Tag, CardVisibility } from '@/types';
import clsx from 'clsx';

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

function CollectionLabel({ collectionId }: { collectionId: string | null }) {
  const collections = useCollectionStore((s) => s.collections);
  const collection = collectionId ? collections.find((item) => item.id === collectionId) : undefined;
  return (
    <span className="text-2xs text-aurora-text-muted truncate max-w-[140px]" title={collection?.name ?? 'Unsorted'}>
      {collection ? `${collection.icon} ${collection.name}` : 'Unsorted'}
    </span>
  );
}

function inspectBookmark(bookmark: Bookmark): void {
  useBookmarkStore.getState().selectBookmark(bookmark);
  useUIStore.getState().setInspectorOpen(true);
}

function InspectButton({ bookmark }: { bookmark: Bookmark }) {
  return (
    <button
      className="p-1 rounded hover:bg-aurora-surface-hover"
      aria-label="Open inspector"
      title="Open inspector"
      onClick={(e) => {
        e.stopPropagation();
        inspectBookmark(bookmark);
      }}
    >
      <Eye size={14} className="text-aurora-text-muted" />
    </button>
  );
}

function BookmarkActionMenu({ bookmark }: { bookmark: Bookmark }) {
  const [open, setOpen] = useState(false);
  const toggleFavorite = useBookmarkStore((s) => s.toggleFavorite);
  const moveToTrash = useBookmarkStore((s) => s.moveToTrash);
  const close = () => setOpen(false);

  return (
    <div className="relative">
      <button className="p-1 rounded hover:bg-aurora-surface-hover" aria-label="Bookmark actions" title="Bookmark actions" onClick={(e) => { e.stopPropagation(); setOpen((value) => !value); }}>
        <MoreHorizontal size={14} className="text-aurora-text-muted" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={close} />
          <div className="absolute right-0 top-full z-30 mt-1 min-w-[150px] rounded-lg border py-1 shadow-xl" style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}>
            <button className="w-full px-3 py-1.5 text-left text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover" onClick={() => { inspectBookmark(bookmark); close(); }}>Open inspector</button>
            {bookmark.url && <button className="w-full px-3 py-1.5 text-left text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover" onClick={() => { openBookmark(bookmark); close(); }}>Open link</button>}
            <button className="w-full px-3 py-1.5 text-left text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover" onClick={() => { void toggleFavorite(bookmark.id); close(); }}>{bookmark.isFavorite ? 'Remove favorite' : 'Add favorite'}</button>
            <button className="w-full px-3 py-1.5 text-left text-xs text-aurora-danger hover:bg-aurora-danger/10" onClick={() => { void moveToTrash(bookmark.id); close(); }}>Move to trash</button>
          </div>
        </>
      )}
    </div>
  );
}

function BookmarkPreview({ bookmark, height = 96 }: { bookmark: Bookmark; height?: number }) {
  const [reloading, setReloading] = useState(false);
  const reload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setReloading(true);
    const settings = useSettingsStore.getState().settings;
    let coverUrl = bookmark.coverUrl;
    try {
      if (settings.syncEnabled && settings.syncServerUrl && bookmark.url) {
        const metadata = await fetchMetadata(settings.syncServerUrl, bookmark.url);
        coverUrl = metadata.image ?? coverUrl;
      } else if (coverUrl) {
        coverUrl = `${coverUrl}${coverUrl.includes('?') ? '&' : '?'}auroraReload=${Date.now()}`;
      }
      if (coverUrl) await useBookmarkStore.getState().updateBookmark(bookmark.id, { coverUrl });
    } finally {
      setReloading(false);
    }
  };

  return (
    <div className="relative w-full flex items-center justify-center overflow-hidden" style={{ height, backgroundColor: 'var(--aurora-surface-hover)' }}>
      {bookmark.coverUrl ? (
        <img src={bookmark.coverUrl} alt="" draggable={false} loading="lazy" className="w-full h-full object-cover" />
      ) : (
        <span className="text-3xl">{bookmark.favicon}</span>
      )}
      <button
        className="absolute top-1 right-1 p-1 rounded bg-aurora-bg/70 text-aurora-text-muted hover:text-aurora-text"
        onClick={reload}
        disabled={reloading}
        aria-label="Reload preview"
        title="Reload preview"
      >
        <RefreshCw size={12} className={reloading ? 'animate-spin' : undefined} />
      </button>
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
function openBookmark(bm: Bookmark): void {
  if (bm.url) window.open(bm.url, '_blank', 'noopener,noreferrer');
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
  const { selectedIds, toggle, rangeTo, isSelecting } = useSelectionStore();
  const isSelected = selectedIds.has(bookmark.id);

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
      inspectBookmark(bookmark);
    }
  };

  const created = visibility.date
    ? new Date(bookmark.createdAt).toLocaleDateString()
    : null;

  return (
    <div
      className={clsx(
        'group rounded-lg border p-3 transition-all duration-120 cursor-pointer select-none',
        isSelected
          ? 'border-aurora-primary bg-aurora-primary/5'
          : 'hover:border-aurora-border-strong',
      )}
      style={{
        backgroundColor: isSelected
          ? undefined
          : 'var(--aurora-surface)',
        borderColor: isSelected ? undefined : 'var(--aurora-border)',
      }}
      onClick={handleClick}
      onDoubleClick={() => openBookmark(bookmark)}
    >
      <BookmarkPreview bookmark={bookmark} height={72} />
      <div className="flex items-start gap-3">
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
            <CollectionLabel collectionId={bookmark.collectionId} />
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-120">
          <button
            className="p-1 rounded hover:bg-aurora-surface-hover"
            aria-label="Favorite"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(bookmark.id);
            }}
          >
            <Star
              size={14}
              className={
                bookmark.isFavorite
                  ? 'text-aurora-warning fill-aurora-warning'
                  : 'text-aurora-text-muted'
              }
            />
          </button>
          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            className="p-1 rounded hover:bg-aurora-surface-hover"
            aria-label="Open link"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink size={14} className="text-aurora-text-muted" />
          </a>
          <InspectButton bookmark={bookmark} />
          <BookmarkActionMenu bookmark={bookmark} />
        </div>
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
      inspectBookmark(bookmark);
    }
  };

  return (
    <div
      className={clsx(
        'group flex items-center gap-3 px-3 py-2 rounded-aurora transition-colors duration-120 cursor-pointer select-none',
        isSelected
          ? 'bg-aurora-primary/10'
          : 'hover:bg-aurora-surface-hover',
      )}
      onClick={handleClick}
      onDoubleClick={() => openBookmark(bookmark)}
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
      <CollectionLabel collectionId={bookmark.collectionId} />
      <div className="hidden md:flex gap-1">
        <TagList tagIds={bookmark.tagIds} max={2} />
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-120">
        <button
          className="p-1 rounded hover:bg-aurora-surface"
          aria-label="Toggle favorite"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(bookmark.id);
          }}
        >
          <Star size={14} className="text-aurora-text-muted" />
        </button>
        <InspectButton bookmark={bookmark} />
        <BookmarkActionMenu bookmark={bookmark} />
      </div>
    </div>
  );
}

// ── Eagle-eye view ──────────────────────────────────────────
function EagleEyeGrid({
  bookmarks,
  orderedIds,
  thumbSize,
}: {
  bookmarks: Bookmark[];
  orderedIds: string[];
  thumbSize: number;
}) {
  const { selectedIds, toggle, rangeTo, isSelecting } = useSelectionStore();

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
      inspectBookmark(bm);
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
      {bookmarks.map((bm) => {
        const isSelected = selectedIds.has(bm.id);
        return (
          <div
            key={bm.id}
            draggable
            onDragStart={(e) => startBookmarkDrag(e, bm.id)}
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
            onClick={(e) => handleClick(bm, e)}
            onDoubleClick={() => openBookmark(bm)}
          >
            {/* Cover: preview image when saved, else favicon */}
            <BookmarkPreview bookmark={bm} height={Math.max(thumbSize * 0.6, 40)} />
            {/* Compact metadata */}
            {!compact && (
              <div className="p-1.5">
                <p className="text-2xs font-medium text-aurora-text leading-tight aurora-truncate">
                  {bm.title}
                </p>
                <p className="text-2xs text-aurora-text-muted font-mono aurora-truncate mt-0.5">
                  {bm.domain}
                </p>
              </div>
            )}
            {compact && (
              <div className="px-1 py-0.5">
                <p
                  className="text-aurora-text leading-none aurora-truncate"
                  style={{ fontSize: '0.55rem' }}
                >
                  {bm.title}
                </p>
              </div>
            )}
            <div className="px-1.5 pb-1 flex items-center justify-between gap-1">
              <CollectionLabel collectionId={bm.collectionId} />
              <div className="flex items-center gap-1">
                <InspectButton bookmark={bm} />
                <BookmarkActionMenu bookmark={bm} />
              </div>
            </div>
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
  }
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

// ── Main content area ───────────────────────────────────────
export function ContentArea() {
  const viewMode = useUIStore((s) => s.viewMode);
  const cardVisibility = useSettingsStore((s) => s.settings.cardVisibility);
  const thumbnailSize = useSettingsStore((s) => s.settings.thumbnailSize);
  const setSetting = useSettingsStore((s) => s.setSetting);
  const { bookmarks, currentNav, isLoading } = useBookmarkStore();

  // Filters (shared with the navbar filter panel)
  const filters = useFilterStore((s) => s.filters);
  const filtered = useMemo(
    () => applyFilters(bookmarks, filters),
    [bookmarks, filters],
  );
  const orderedIds = useMemo(() => filtered.map((b) => b.id), [filtered]);

  // Eagle-eye zoom slider
  const [thumbSize, setThumbSize] = useState(thumbnailSize);
  useEffect(() => setThumbSize(thumbnailSize), [thumbnailSize]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 size={24} className="text-aurora-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 aurora-scrollable p-4">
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
            onChange={(e) => {
              const value = Number(e.target.value);
              setThumbSize(value);
              setSetting('thumbnailSize', value);
            }}
            className="flex-1 h-1 accent-aurora-primary"
          />
          <ZoomIn size={14} className="text-aurora-text-muted" />
          <span className="text-2xs text-aurora-text-muted tabular-nums w-8 text-right">
            {thumbSize}
          </span>
        </div>
      )}

      {/* Content */}
      {filtered.length === 0 ? (
        <EmptyState nav={currentNav} filtered={isFiltering(filters)} />
      ) : viewMode === 'list' ? (
        <div className="space-y-0.5">
          {filtered.map((bm, i) => (
            <div
              key={bm.id}
              data-bookmark-index={i}
              draggable
              onDragStart={(e) => startBookmarkDrag(e, bm.id)}
            >
              <BookmarkListItem
                bookmark={bm}
                orderedIds={orderedIds}
              />
            </div>
          ))}
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((bm, i) => (
            <div
              key={bm.id}
              data-bookmark-index={i}
              draggable
              onDragStart={(e) => startBookmarkDrag(e, bm.id)}
            >
              <BookmarkCard
                bookmark={bm}
                orderedIds={orderedIds}
                visibility={cardVisibility}
              />
            </div>
          ))}
        </div>
      ) : viewMode === 'eagle-eye' ? (
        <EagleEyeGrid
          bookmarks={filtered}
          orderedIds={orderedIds}
          thumbSize={thumbSize}
        />
      ) : viewMode === 'headlines' ? (
        <div className="space-y-0.5">
          {filtered.map((bm, i) => (
            <div
              key={bm.id}
              data-bookmark-index={i}
              draggable
              onDragStart={(e) => startBookmarkDrag(e, bm.id)}
              className="group flex items-start gap-3 px-3 py-3 rounded-aurora cursor-pointer select-none hover:bg-aurora-surface-hover transition-colors"
              onClick={() => {
                if (useSelectionStore.getState().isSelecting) {
                  useSelectionStore.getState().toggle(bm.id);
                } else {
                  inspectBookmark(bm);
                }
              }}
              onDoubleClick={() => openBookmark(bm)}
            >
              <SelectionCheckbox id={bm.id} orderedIds={orderedIds} />
              <span className="text-base mt-0.5">{bm.favicon}</span>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-aurora-text aurora-truncate">
                  {bm.title}
                </h3>
                {bm.description && (
                  <p className="text-xs text-aurora-text-muted mt-0.5 line-clamp-2">
                    {bm.description}
                  </p>
                )}
                {bm.excerpt && !bm.description && (
                  <p className="text-xs text-aurora-text-muted mt-0.5 line-clamp-2">
                    {bm.excerpt}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-2xs text-aurora-text-muted font-mono">
                    {bm.domain}
                  </span>
                  <CollectionLabel collectionId={bm.collectionId} />
                  <span className="text-aurora-border">·</span>
                  <span className="text-2xs text-aurora-text-muted">
                    {new Date(bm.createdAt).toLocaleDateString()}
                  </span>
                  {bm.tagIds.length > 0 && (
                    <>
                      <span className="text-aurora-border">·</span>
                      <TagList tagIds={bm.tagIds} max={3} />
                    </>
                  )}
                </div>
              </div>
              {bm.isFavorite && (
                <Star size={12} className="text-aurora-warning fill-aurora-warning mt-1 shrink-0" />
              )}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                <InspectButton bookmark={bm} />
                <BookmarkActionMenu bookmark={bm} />
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === 'moodboard' ? (
        <div
          className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3"
        >
          {filtered.map((bm, i) => (
            <div
              key={bm.id}
              data-bookmark-index={i}
              draggable
              onDragStart={(e) => startBookmarkDrag(e, bm.id)}
              className="break-inside-avoid rounded-lg border overflow-hidden cursor-pointer select-none group transition-all hover:border-aurora-border-strong"
              style={{
                backgroundColor: 'var(--aurora-surface)',
                borderColor: 'var(--aurora-border)',
              }}
              onClick={() => {
                if (useSelectionStore.getState().isSelecting) {
                  useSelectionStore.getState().toggle(bm.id);
                } else {
                  inspectBookmark(bm);
                }
              }}
              onDoubleClick={() => openBookmark(bm)}
            >
              {/* Cover area: preview image when saved, else favicon */}
              <BookmarkPreview bookmark={bm} height={100 + (i % 4) * 40} />
              <div className="p-2">
                <p className="text-xs font-medium text-aurora-text leading-tight aurora-truncate">
                  {bm.title}
                </p>
                <p className="text-2xs text-aurora-text-muted font-mono mt-0.5">
                  {bm.domain}
                </p>
                <CollectionLabel collectionId={bm.collectionId} />
                <div className="mt-1 flex items-center gap-1 opacity-0 group-hover:opacity-100">
                  <InspectButton bookmark={bm} />
                  <BookmarkActionMenu bookmark={bm} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Batch toolbar */}
      <BatchToolbar />
    </div>
  );
}
