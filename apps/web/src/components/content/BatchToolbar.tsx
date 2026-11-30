// ═══════════════════════════════════════════════════════════════
// Aurora — Batch Operations Toolbar
// Floating toolbar when items are selected
// ═══════════════════════════════════════════════════════════════

import {
  X,
  Trash2,
  Star,
  Archive,
  FolderInput,
  Tags,
  CheckSquare,
  RotateCcw,
} from 'lucide-react';
import { useSelectionStore } from '@/stores/selection-store';
import { useBookmarkStore } from '@/stores/bookmark-store';

export function BatchToolbar() {
  const { selectedIds, deselectAll, selectAll } = useSelectionStore();
  const { bookmarks, moveToTrash, toggleFavorite, restoreFromTrash, currentNav } =
    useBookmarkStore();

  const count = selectedIds.size;
  if (count === 0) return null;

  const allIds = bookmarks.map((b) => b.id);
  const allSelected = count === allIds.length && allIds.length > 0;

  const handleSelectAll = () => selectAll(allIds);

  const handleTrash = async () => {
    for (const id of selectedIds) await moveToTrash(id);
    deselectAll();
  };

  const handleRestore = async () => {
    for (const id of selectedIds) await restoreFromTrash(id);
    deselectAll();
  };

  const handleFavorite = async () => {
    for (const id of selectedIds) await toggleFavorite(id);
    deselectAll();
  };

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-2xl border backdrop-blur-sm"
      style={{
        backgroundColor: 'var(--aurora-surface)',
        borderColor: 'var(--aurora-border)',
      }}
    >
      {/* Count */}
      <span className="text-sm font-medium text-aurora-primary tabular-nums mr-1">
        {count} selected
      </span>

      <div className="w-px h-5 bg-aurora-border" />

      {/* Select all */}
      <button
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover transition-colors"
        onClick={allSelected ? deselectAll : handleSelectAll}
        title={allSelected ? 'Deselect all' : 'Select all'}
      >
        <CheckSquare size={14} />
        {allSelected ? 'None' : 'All'}
      </button>

      {/* Favorite */}
      <button
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover hover:text-aurora-warning transition-colors"
        onClick={handleFavorite}
        title="Toggle favorite"
      >
        <Star size={14} />
      </button>

      {/* Move (placeholder — no folder picker yet) */}
      <button
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover transition-colors"
        title="Move to collection"
      >
        <FolderInput size={14} />
      </button>

      {/* Tag (placeholder) */}
      <button
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover transition-colors"
        title="Assign tags"
      >
        <Tags size={14} />
      </button>

      {/* Archive */}
      <button
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover transition-colors"
        title="Archive"
      >
        <Archive size={14} />
      </button>

      <div className="w-px h-5 bg-aurora-border" />

      {/* Trash / Restore */}
      {currentNav.type === 'trash' ? (
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover hover:text-aurora-primary transition-colors"
          onClick={handleRestore}
          title="Restore selected"
        >
          <RotateCcw size={14} />
        </button>
      ) : (
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-aurora-text-secondary hover:bg-aurora-surface-hover hover:text-aurora-danger transition-colors"
          onClick={handleTrash}
          title="Move to trash"
        >
          <Trash2 size={14} />
        </button>
      )}

      {/* Dismiss */}
      <button
        className="p-1.5 rounded-lg text-aurora-text-muted hover:bg-aurora-surface-hover transition-colors"
        onClick={deselectAll}
        title="Clear selection"
      >
        <X size={14} />
      </button>
    </div>
  );
}
