// ═══════════════════════════════════════════════════════════════
// Aurora — Context Menu (right-click / double-click / long-press)
// Floating action menu for bookmarks
// ═══════════════════════════════════════════════════════════════

import { useEffect, useRef } from 'react';
import {
  ExternalLink,
  Eye,
  PanelRight,
  Copy,
  Star,
  Tags,
  Pencil,
  Trash2,
  Archive,
  FolderInput,
  Share2,
} from 'lucide-react';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { openBookmark } from './ContentArea';
import type { Bookmark } from '@/types';

interface ContextMenuProps {
  bookmark: Bookmark;
  position: { x: number; y: number };
  onClose: () => void;
}

const MENU_ITEMS: {
  id: string;
  label: string;
  icon: typeof Star;
  danger?: boolean;
}[] = [
  { id: 'open', label: 'Open in new tab', icon: ExternalLink },
  { id: 'preview', label: 'Preview', icon: Eye },
  { id: 'inspector', label: 'Open in inspector', icon: PanelRight },
  { id: 'copy', label: 'Copy link', icon: Copy },
  { id: 'favorite', label: 'Toggle favorite', icon: Star },
  { id: 'tags', label: 'Edit tags', icon: Tags },
  { id: 'edit', label: 'Edit', icon: Pencil },
  { id: 'share', label: 'Share', icon: Share2 },
  { id: 'move', label: 'Move to collection', icon: FolderInput },
  { id: 'archive', label: 'Archive', icon: Archive },
  { id: 'delete', label: 'Move to trash', icon: Trash2, danger: true },
];

export function ContextMenu({ bookmark, position, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const toggleFavorite = useBookmarkStore((s) => s.toggleFavorite);
  const moveToTrash = useBookmarkStore((s) => s.moveToTrash);

  // Close on click-outside or Escape
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  // Keep menu within viewport
  const style: React.CSSProperties = {
    position: 'fixed',
    top: Math.min(position.y, window.innerHeight - 350),
    left: Math.min(position.x, window.innerWidth - 200),
    zIndex: 60,
  };

  const handleAction = (id: string) => {
    switch (id) {
      case 'open':
        openBookmark(bookmark);
        break;
      case 'preview':
        window.dispatchEvent(new CustomEvent('aurora:preview-bookmark', { detail: bookmark }));
        break;
      case 'inspector':
        useBookmarkStore.getState().selectBookmark(bookmark);
        break;
      case 'copy':
        navigator.clipboard.writeText(bookmark.url).catch(() => {});
        break;
      case 'favorite':
        toggleFavorite(bookmark.id);
        break;
      case 'share':
        window.dispatchEvent(new CustomEvent('aurora:share-bookmark', { detail: bookmark }));
        break;
      case 'archive':
        // Will be wired to archiveBookmark
        break;
      case 'delete':
        moveToTrash(bookmark.id);
        break;
      default:
        break;
    }
    onClose();
  };

  return (
    <div
      ref={ref}
      style={{ ...style, borderColor: 'var(--aurora-border)' }}
      className="w-48 rounded-lg border bg-aurora-bg shadow-xl"
    >
      <div className="py-1">
        {MENU_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => handleAction(item.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-sm transition-colors ${
              item.danger
                ? 'text-aurora-danger hover:bg-aurora-danger/10'
                : 'text-aurora-text-secondary hover:bg-aurora-surface-hover hover:text-aurora-text'
            }`}
          >
            <item.icon size={14} />
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
