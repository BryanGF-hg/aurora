// ═══════════════════════════════════════════════════════════════
// Aurora — Sidebar (Phase 2: wired to IndexedDB)
// ═══════════════════════════════════════════════════════════════

import {
  Bookmark,
  Tags,
  Star,
  Clock,
  Archive,
  Trash2,
  Settings,
  ChevronRight,
  ChevronDown,
  Plus,
  Pencil,
  Smile,
  GripVertical,
} from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { useUIStore } from '@/stores/ui-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useCollectionStore } from '@/stores/collection-store';
import { useTagStore } from '@/stores/tag-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useSettingsStore } from '@/stores/settings-store';
import {
  readDragId,
  resolveDropIds,
  startCollectionDrag,
  getCurrentDrag,
  endDrag,
  computeReorder,
  getDropPosition,
  showDropIndicator,
  hideAllDropIndicators,
} from '@/lib/dnd';
import type { CollectionTreeNode } from '@/database';
import type { NavigationTarget, Bookmark as BookmarkEntity } from '@/types';
import clsx from 'clsx';

// ── Helpers for nesting collections safely ──────────────────
type CollectionDropZone = 'before' | 'inside' | 'after';

function getCollectionDropZone(e: DragEvent, el: HTMLElement | null): CollectionDropZone {
  if (!el) return 'inside';
  const rect = el.getBoundingClientRect();
  const ratio = (e.clientY - rect.top) / Math.max(rect.height, 1);
  if (ratio < 0.25) return 'before';
  if (ratio > 0.75) return 'after';
  return 'inside';
}

async function isCollectionOrDescendant(candidateParentId: string, draggedId: string): Promise<boolean> {
  if (candidateParentId === draggedId) return true;
  const { collectionRepository } = await import('@/database');
  const descendants = await collectionRepository.getDescendantIds(draggedId);
  return descendants.includes(candidateParentId);
}

// ── Nav item component ───────────────────────────────────────
interface NavItemProps {
  id: string;
  label: string;
  icon: typeof Bookmark;
  count?: number;
  collapsed: boolean;
  active?: boolean;
  onClick?: () => void;
  /** When set, the item accepts dropped bookmarks (ids) */
  onDropBookmarks?: (ids: string[]) => void;
  /** When set, dropping a collection moves it to root (parentId: null) */
  onDropCollectionToRoot?: (collectionId: string) => void;
}

function NavItem({
  label,
  icon: Icon,
  count,
  collapsed,
  active,
  onClick,
  onDropBookmarks,
  onDropCollectionToRoot,
}: NavItemProps) {
  const [dropActive, setDropActive] = useState(false);

  const hasDropHandler = Boolean(onDropBookmarks || onDropCollectionToRoot);

  const dndProps = hasDropHandler
    ? {
        onDragOver: (e: DragEvent) => {
          const drag = getCurrentDrag();
          if (drag?.type === 'collection' && !onDropCollectionToRoot) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (!dropActive) setDropActive(true);
        },
        onDragLeave: () => setDropActive(false),
        onDrop: async (e: DragEvent) => {
          e.preventDefault();
          setDropActive(false);
          const drag = getCurrentDrag();
          if (drag?.type === 'collection' && onDropCollectionToRoot) {
            await onDropCollectionToRoot(drag.id);
            endDrag();
            return;
          }
          const id = readDragId(e);
          if (id && onDropBookmarks) {
            onDropBookmarks(resolveDropIds(id));
          }
          endDrag();
        },
      }
    : {};

  return (
    <button
      onClick={onClick}
      {...dndProps}
      className={clsx(
        'w-full flex items-center gap-2 rounded-aurora transition-colors duration-120',
        'hover:bg-aurora-surface-hover',
        dropActive && 'ring-1 ring-aurora-primary bg-aurora-primary/10',
        active
          ? 'text-aurora-primary bg-aurora-surface-hover'
          : 'text-aurora-text-secondary hover:text-aurora-text',
        collapsed ? 'justify-center p-2' : 'px-2 py-1.5',
      )}
      title={collapsed ? label : undefined}
    >
      <Icon size={collapsed ? 20 : 16} className="shrink-0" />
      {!collapsed && (
        <>
          <span className="flex-1 text-left text-sm aurora-truncate">{label}</span>
          {count !== undefined && (
            <span className="text-xs text-aurora-text-muted tabular-nums">{count}</span>
          )}
        </>
      )}
    </button>
  );
}

// ── Collection tree item (with DnD reordering & nesting) ─────
function CollectionItem({
  node,
  collapsed,
  depth = 0,
  siblings,
}: {
  node: CollectionTreeNode;
  collapsed: boolean;
  depth?: number;
  /** All siblings at this tree level, used for reorder calculations */
  siblings?: CollectionTreeNode[];
}) {
  const navigateTo = useBookmarkStore((s) => s.navigateTo);
  const updateBookmark = useBookmarkStore((s) => s.updateBookmark);
  const toggleExpand = useCollectionStore((s) => s.toggleExpand);
  const updateCollection = useCollectionStore((s) => s.updateCollection);
  const reorderCollections = useCollectionStore((s) => s.reorderCollections);
  const loadCollections = useCollectionStore((s) => s.loadCollections);
  const currentNav = useBookmarkStore((s) => s.currentNav);
  const deselectAll = useSelectionStore((s) => s.deselectAll);
  const hasChildren = node.children.length > 0;
  const [dropActive, setDropActive] = useState(false);
  const [nestActive, setNestActive] = useState(false);
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);

  const handleRename = async () => {
    setMenuPos(null);
    const name = prompt('Rename collection:', node.name);
    if (name?.trim() && name.trim() !== node.name) {
      await updateCollection(node.id, { name: name.trim() });
    }
  };

  const handleIcon = async () => {
    setMenuPos(null);
    const icon = prompt('New icon (emoji):', node.icon);
    if (icon?.trim()) {
      await updateCollection(node.id, { icon: icon.trim() });
    }
  };

  const handleDelete = async () => {
    setMenuPos(null);
    if (!confirm(`Delete "${node.name}"? Bookmarks inside are kept and moved to Unsorted.`)) return;
    const { collectionRepository, bookmarkRepository } = await import('@/database');
    const ids = await collectionRepository.getDescendantIds(node.id);
    const affected = await bookmarkRepository.getFiltered({ collectionIds: ids });
    for (const b of affected) await bookmarkRepository.update({ id: b.id, collectionId: null });
    for (const id of ids.reverse()) await collectionRepository.delete(id);
    await Promise.all([
      loadCollections(),
      useBookmarkStore.getState().loadBookmarks(),
    ]);
  };

  const isActive =
    currentNav.type === 'collection' && currentNav.id === node.id;

  const handleDragStart = (e: DragEvent) => {
    startCollectionDrag(e, node.id);
    e.stopPropagation();
  };

  const handleDragOver = (e: DragEvent) => {
    const drag = getCurrentDrag();

    if (drag?.type === 'collection') {
      if (drag.id === node.id) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';

      const target = e.currentTarget as HTMLElement | null;
      const zone = getCollectionDropZone(e, target);

      if (zone === 'inside') {
        hideAllDropIndicators();
        if (!nestActive) setNestActive(true);
      } else {
        setNestActive(false);
        if (target) {
          const pos = getDropPosition(e, target);
          showDropIndicator(target, pos);
        }
      }
    } else if (drag?.type === 'bookmark') {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
      if (!dropActive) setDropActive(true);
    }
  };

  const handleDragLeave = () => {
    setDropActive(false);
    setNestActive(false);
    hideAllDropIndicators();
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const target = e.currentTarget as HTMLElement | null;
    const zone = getCollectionDropZone(e, target);
    const siblingPos = target ? getDropPosition(e, target) : 'after';

    setDropActive(false);
    setNestActive(false);
    hideAllDropIndicators();

    const drag = getCurrentDrag();

    if (drag?.type === 'collection') {
      if (drag.id === node.id) {
        endDrag();
        return;
      }

      if (await isCollectionOrDescendant(node.id, drag.id)) {
        endDrag();
        return;
      }

      if (zone === 'inside') {
        // Move dragged collection inside this collection as a subcollection
        await updateCollection(drag.id, { parentId: node.id });
        if (!node.isExpanded) {
          toggleExpand(node.id);
        }
        await loadCollections();
      } else if (siblings) {
        // Reorder as sibling at current node's parent level
        const targetParentId = node.parentId ?? null;
        await updateCollection(drag.id, { parentId: targetParentId });
        const updates = computeReorder(siblings, [drag.id], node.id, siblingPos);
        if (updates.size > 0) await reorderCollections(updates);
        await loadCollections();
      }
    } else {
      // Bookmark drop into collection
      const id = readDragId(e);
      if (!id) {
        endDrag();
        return;
      }
      const ids = resolveDropIds(id);
      for (const bid of ids) {
        await updateBookmark(bid, { collectionId: node.id });
      }
      deselectAll();
    }

    endDrag();
  };

  const handleDragEnd = () => {
    setDropActive(false);
    setNestActive(false);
    hideAllDropIndicators();
    endDrag();
  };

  return (
    <div>
      <button
        draggable
        data-dnd-droppable
        className={clsx(
          'w-full flex items-center gap-1 rounded-aurora transition-colors duration-120 group',
          'hover:bg-aurora-surface-hover',
          dropActive && 'ring-1 ring-aurora-primary bg-aurora-primary/10',
          nestActive && 'ring-2 ring-aurora-primary bg-aurora-primary/15',
          isActive
            ? 'text-aurora-primary bg-aurora-surface-hover'
            : 'text-aurora-text-secondary hover:text-aurora-text',
          collapsed ? 'justify-center p-2' : 'px-1 py-1.5',
        )}
        style={{ paddingLeft: collapsed ? undefined : `${4 + depth * 16}px` }}
        title={collapsed ? node.name : undefined}
        onClick={() => navigateTo({ type: 'collection', id: node.id })}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenuPos({ x: e.clientX, y: e.clientY });
        }}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onDragEnd={handleDragEnd}
      >
        {/* Drag handle — visible on hover */}
        {!collapsed && (
          <span className="w-4 h-4 flex items-center justify-center text-aurora-text-muted opacity-0 group-hover:opacity-50 cursor-grab shrink-0">
            <GripVertical size={12} />
          </span>
        )}
        {hasChildren && !collapsed && (
          <span
            className="w-4 h-4 flex items-center justify-center text-aurora-text-muted shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              toggleExpand(node.id);
            }}
          >
            {node.isExpanded ? (
              <ChevronDown size={12} />
            ) : (
              <ChevronRight size={12} />
            )}
          </span>
        )}
        <span className="text-base shrink-0">{node.icon}</span>
        {!collapsed && (
          <>
            <span className="flex-1 text-left text-sm aurora-truncate">
              {node.name}
            </span>
            <span className="text-xs text-aurora-text-muted tabular-nums">
              {node.itemCount}
            </span>
          </>
        )}
      </button>

      {menuPos && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMenuPos(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenuPos(null);
            }}
          />
          <div
            className="fixed z-50 min-w-[160px] py-1 rounded-lg border shadow-xl"
            style={{
              left: menuPos.x,
              top: menuPos.y,
              backgroundColor: 'var(--aurora-surface)',
              borderColor: 'var(--aurora-border)',
            }}
          >
            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-aurora-text-secondary hover:bg-aurora-surface-hover hover:text-aurora-text text-left"
              onClick={handleRename}
            >
              <Pencil size={13} /> Rename
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-aurora-text-secondary hover:bg-aurora-surface-hover hover:text-aurora-text text-left"
              onClick={handleIcon}
            >
              <Smile size={13} /> Change icon
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-aurora-danger hover:bg-aurora-danger/10 text-left"
              onClick={handleDelete}
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </>
      )}

      {hasChildren && node.isExpanded && !collapsed && (
        <div>
          {node.children.map((child) => (
            <CollectionItem
              key={child.id}
              node={child}
              collapsed={false}
              depth={depth + 1}
              siblings={node.children}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main sidebar ─────────────────────────────────────────────
export function Sidebar() {
  const { sidebarState } = useUIStore();
  const collapsed = sidebarState === 'collapsed';

  const {
    currentNav,
    navigateTo,
    totalCount,
    unsortedCount,
    favoritesCount,
    trashedCount,
    updateBookmark,
    moveToTrash,
  } = useBookmarkStore();
  const {
    tree: collectionTree,
    createCollection,
    updateCollection,
    loadCollections,
  } = useCollectionStore();
  const { tags } = useTagStore();
  const deselectAll = useSelectionStore((s) => s.deselectAll);
  const account = useSettingsStore((s) => s.settings.account);
  const [rootDropActive, setRootDropActive] = useState(false);

  const isNavActive = (type: NavigationTarget['type']) => currentNav.type === type;

  const handleNewCollection = async () => {
    const name = prompt('New collection name:');
    if (!name?.trim()) return;
    const col = await createCollection({ name: name.trim() } as Parameters<typeof createCollection>[0]);
    navigateTo({ type: 'collection', id: col.id });
  };

  const applyToIds = async (ids: string[], changes: Partial<BookmarkEntity>) => {
    for (const id of ids) await updateBookmark(id, changes);
    deselectAll();
  };

  const moveCollectionToRoot = async (collectionId: string) => {
    await updateCollection(collectionId, { parentId: null });
    await loadCollections();
  };

  return (
    <aside
      className={clsx(
        'fixed top-[48px] left-0 bottom-0 flex-col border-r transition-all duration-180',
        'hidden md:flex aurora-scrollable',
        collapsed ? 'w-[56px]' : 'w-[260px]',
      )}
      style={{
        backgroundColor: 'var(--aurora-sidebar)',
        borderColor: 'var(--aurora-border)',
        zIndex: 'var(--aurora-z-sidebar)',
      }}
    >
      {/* Main nav */}
      <nav className="flex-1 py-2 px-1.5 space-y-0.5">
        {/* Quick links */}
        <div className="space-y-0.5">
          <NavItem
            id="all"
            label="All bookmarks"
            icon={Bookmark}
            count={totalCount}
            collapsed={collapsed}
            active={isNavActive('all')}
            onClick={() => navigateTo({ type: 'all' })}
          />
          <NavItem
            id="unsorted"
            label="Unsorted"
            icon={Clock}
            count={unsortedCount}
            collapsed={collapsed}
            active={isNavActive('unsorted')}
            onClick={() => navigateTo({ type: 'unsorted' })}
            onDropBookmarks={(ids) => applyToIds(ids, { collectionId: null })}
          />
          <NavItem
            id="favorites"
            label="Favorites"
            icon={Star}
            count={favoritesCount}
            collapsed={collapsed}
            active={isNavActive('favorites')}
            onClick={() => navigateTo({ type: 'favorites' })}
            onDropBookmarks={(ids) => applyToIds(ids, { isFavorite: true })}
          />
        </div>

        {/* Collections divider (also accepts dropping a subcollection back to root) */}
        <div
          className={clsx(
            'pt-3 pb-1 rounded-aurora transition-colors duration-120',
            rootDropActive && 'ring-1 ring-aurora-primary bg-aurora-primary/10',
          )}
          onDragOver={(e) => {
            const drag = getCurrentDrag();
            if (drag?.type !== 'collection') return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (!rootDropActive) setRootDropActive(true);
          }}
          onDragLeave={() => setRootDropActive(false)}
          onDrop={async (e) => {
            const drag = getCurrentDrag();
            setRootDropActive(false);
            if (drag?.type !== 'collection') return;
            e.preventDefault();
            await moveCollectionToRoot(drag.id);
            endDrag();
          }}
        >
          {!collapsed && (
            <div className="flex items-center justify-between px-2">
              <span className="text-xs font-medium uppercase tracking-wider text-aurora-text-muted">
                Collections
              </span>
              <button
                className="p-0.5 rounded hover:bg-aurora-surface-hover transition-colors duration-120"
                aria-label="New collection"
                onClick={handleNewCollection}
              >
                <Plus size={14} className="text-aurora-text-muted" />
              </button>
            </div>
          )}
          {collapsed && <div className="w-8 h-px mx-auto bg-aurora-border" />}
        </div>

        {/* Collections tree */}
        <div className="space-y-0.5">
          {collectionTree.length > 0 ? (
            collectionTree.map((node) => (
              <CollectionItem
                key={node.id}
                node={node}
                collapsed={collapsed}
                siblings={collectionTree}
              />
            ))
          ) : (
            !collapsed && (
              <p className="px-3 py-2 text-xs text-aurora-text-muted">
                No collections yet
              </p>
            )
          )}
        </div>

        {/* Tags section */}
        <div className="pt-3 pb-1">
          {!collapsed && (
            <div className="flex items-center justify-between px-2">
              <span className="text-xs font-medium uppercase tracking-wider text-aurora-text-muted">
                Tags
              </span>
              <button
                className="p-0.5 rounded hover:bg-aurora-surface-hover transition-colors duration-120"
                aria-label="Manage tags"
                onClick={() => window.dispatchEvent(new CustomEvent('aurora:open-tags'))}
              >
                <Tags size={14} className="text-aurora-text-muted" />
              </button>
            </div>
          )}
        </div>

        {/* Tags cloud */}
        {!collapsed && (
          <div className="flex flex-wrap gap-1 px-2">
            {tags.slice(0, 12).map((tag) => (
              <button
                key={tag.id}
                className={clsx(
                  'text-xs px-2 py-0.5 rounded-full cursor-pointer transition-colors duration-120 hover:opacity-80',
                  currentNav.type === 'tag' && currentNav.id === tag.id && 'ring-1 ring-aurora-primary',
                )}
                style={{
                  backgroundColor: tag.color + '22',
                  color: tag.color,
                }}
                onClick={() => navigateTo({ type: 'tag', id: tag.id })}
              >
                {tag.name}
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* Account badge (if configured) */}
      {account?.name && (
        <div
          className="border-t px-2 py-2 cursor-pointer hover:bg-aurora-surface-hover transition-colors"
          style={{ borderColor: 'var(--aurora-border)' }}
          onClick={() => window.dispatchEvent(new CustomEvent('aurora:open-settings'))}
          title="Account settings"
        >
          <div className={clsx('flex items-center', collapsed ? 'justify-center' : 'gap-2')}>
            {account.avatar ? (
              <img src={account.avatar} alt="" className="w-6 h-6 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-aurora-primary/20 flex items-center justify-center shrink-0">
                <span className="text-xs text-aurora-primary font-medium">{account.name[0]?.toUpperCase()}</span>
              </div>
            )}
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-medium text-aurora-text aurora-truncate">{account.name}</p>
                {account.email && (
                  <p className="text-2xs text-aurora-text-muted aurora-truncate">{account.email}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <div
        className="border-t py-2 px-1.5 space-y-0.5"
        style={{ borderColor: 'var(--aurora-border)' }}
      >
        <NavItem
          id="archive"
          label="Archive"
          icon={Archive}
          collapsed={collapsed}
          active={isNavActive('archived')}
          onClick={() => navigateTo({ type: 'archived' })}
        />
        <NavItem
          id="trash"
          label="Trash"
          icon={Trash2}
          count={trashedCount > 0 ? trashedCount : undefined}
          collapsed={collapsed}
          active={isNavActive('trash')}
          onClick={() => navigateTo({ type: 'trash' })}
          onDropBookmarks={async (ids) => {
            for (const id of ids) await moveToTrash(id);
            deselectAll();
          }}
        />
        <NavItem
          id="settings"
          label="Settings"
          icon={Settings}
          collapsed={collapsed}
          onClick={() => window.dispatchEvent(new CustomEvent('aurora:open-settings'))}
        />
      </div>
    </aside>
  );
}
