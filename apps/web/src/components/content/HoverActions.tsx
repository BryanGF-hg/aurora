// ═══════════════════════════════════════════════════════════════
// Aurora — Configurable Hover Actions
// Renders action buttons based on user's actionButtons setting
// ═══════════════════════════════════════════════════════════════

import {
  CheckSquare,
  ExternalLink,
  Eye,
  PanelRight,
  Copy,
  Sparkles,
  Star,
  Tags,
  Pencil,
  Trash2,
  MoreHorizontal,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useSelectionStore } from '@/stores/selection-store';
import type { Bookmark, BookmarkAction } from '@/types';
import { openBookmark } from './ContentArea';

const MAX_VISIBLE = 6;

const ICON_MAP: Record<BookmarkAction, typeof Star> = {
  'select': CheckSquare,
  'open-new-tab': ExternalLink,
  'preview': Eye,
  'inspector': PanelRight,
  'copy-link': Copy,
  'ask-ai': Sparkles,
  'favorite': Star,
  'tags': Tags,
  'edit': Pencil,
  'delete': Trash2,
};

export function HoverActions({
  bookmark,
  size = 14,
}: {
  bookmark: Bookmark;
  size?: number;
}) {
  const actionIds = useSettingsStore((s) => s.settings.actionButtons);
  const toggleFavorite = useBookmarkStore((s) => s.toggleFavorite);
  const moveToTrash = useBookmarkStore((s) => s.moveToTrash);
  const toggle = useSelectionStore((s) => s.toggle);

  const visible = actionIds.slice(0, MAX_VISIBLE);
  const overflow = actionIds.slice(MAX_VISIBLE);

  const handleAction = (action: BookmarkAction, e: React.MouseEvent) => {
    e.stopPropagation();
    switch (action) {
      case 'select':
        toggle(bookmark.id);
        break;
      case 'open-new-tab':
        openBookmark(bookmark);
        break;
      case 'preview':
        window.dispatchEvent(new CustomEvent('aurora:preview-bookmark', { detail: bookmark }));
        break;
      case 'inspector':
        useBookmarkStore.getState().selectBookmark(bookmark);
        break;
      case 'copy-link':
        navigator.clipboard.writeText(bookmark.url).catch(() => {});
        break;
      case 'ask-ai':
        // Placeholder — AI features deferred
        break;
      case 'favorite':
        toggleFavorite(bookmark.id);
        break;
      case 'tags':
        // Will open tag editor
        break;
      case 'edit':
        // Will open edit modal
        break;
      case 'delete':
        moveToTrash(bookmark.id);
        break;
    }
  };

  return (
    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-120">
      {visible.map((actionId) => {
        const Icon = ICON_MAP[actionId];
        const isFav = actionId === 'favorite';
        return (
          <button
            key={actionId}
            className="p-1 rounded hover:bg-aurora-surface-hover"
            aria-label={actionId}
            onClick={(e) => handleAction(actionId, e)}
          >
            <Icon
              size={size}
              className={
                isFav && bookmark.isFavorite
                  ? 'text-aurora-warning fill-aurora-warning'
                  : 'text-aurora-text-muted'
              }
            />
          </button>
        );
      })}
      {overflow.length > 0 && (
        <button
          className="p-1 rounded hover:bg-aurora-surface-hover"
          aria-label="More actions"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal size={size} className="text-aurora-text-muted" />
        </button>
      )}
    </div>
  );
}
