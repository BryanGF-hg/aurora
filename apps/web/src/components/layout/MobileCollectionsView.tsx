// ═══════════════════════════════════════════════════════════════
// Aurora — Mobile Collections View (fullscreen)
// Shows all collections in a nested tree with expand/collapse
// ═══════════════════════════════════════════════════════════════

import { useState } from 'react';
import { ChevronRight, ChevronDown, FolderOpen, ArrowLeft } from 'lucide-react';
import { useCollectionStore } from '@/stores/collection-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useUIStore } from '@/stores/ui-store';
import clsx from 'clsx';
import type { Collection } from '@/types';

function CollectionNode({
  collection,
  allCollections,
  depth = 0,
  onSelect,
}: {
  collection: Collection;
  allCollections: Collection[];
  depth?: number;
  onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(depth === 0);
  const children = allCollections.filter((c) => c.parentId === collection.id);
  const hasChildren = children.length > 0;

  return (
    <div>
      <button
        onClick={() => {
          if (hasChildren) setExpanded(!expanded);
          onSelect(collection.id);
        }}
        className={clsx(
          'w-full flex items-center gap-2 px-4 py-3 text-sm transition-colors',
          'text-aurora-text-secondary hover:text-aurora-text hover:bg-aurora-surface-hover',
          'active:bg-aurora-surface-hover',
        )}
        style={{ paddingLeft: `${16 + depth * 20}px` }}
      >
        {/* Expand/collapse chevron */}
        {hasChildren ? (
          <span
            className="shrink-0 text-aurora-text-muted"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
        ) : (
          <span className="w-[14px] shrink-0" />
        )}

        <span className="text-lg shrink-0">{collection.icon}</span>
        <span className="flex-1 text-left truncate">{collection.name}</span>

        {collection.itemCount > 0 && (
          <span className="text-xs text-aurora-text-muted tabular-nums">
            {collection.itemCount}
          </span>
        )}
      </button>

      {/* Children */}
      {hasChildren && expanded && (
        <div>
          {children.map((child) => (
            <CollectionNode
              key={child.id}
              collection={child}
              allCollections={allCollections}
              depth={depth + 1}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function MobileCollectionsView() {
  const collections = useCollectionStore((s) => s.collections);
  const navigateTo = useBookmarkStore((s) => s.navigateTo);
  const setMobileView = useUIStore((s) => s.setMobileView);

  const rootCollections = collections.filter((c) => !c.parentId);

  const handleSelect = (id: string) => {
    navigateTo({ type: 'collection', id });
    setMobileView('none');
  };

  return (
    <div
      className="fixed inset-0 md:hidden flex flex-col"
      style={{
        zIndex: 'var(--aurora-z-modal, 50)',
        backgroundColor: 'var(--aurora-bg)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 h-[48px] px-3 border-b shrink-0"
        style={{ borderColor: 'var(--aurora-border)' }}
      >
        <button
          onClick={() => setMobileView('none')}
          className="p-2 -ml-1 rounded-aurora hover:bg-aurora-surface-hover transition-colors"
          aria-label="Back"
        >
          <ArrowLeft size={18} className="text-aurora-text-secondary" />
        </button>
        <div className="flex items-center gap-2">
          <FolderOpen size={18} style={{ color: 'var(--aurora-primary)' }} />
          <h2 className="text-sm font-semibold text-aurora-text">Collections</h2>
        </div>
        <span className="ml-auto text-xs text-aurora-text-muted tabular-nums">
          {collections.length}
        </span>
      </div>

      {/* Collection tree */}
      <div className="flex-1 overflow-y-auto aurora-scrollable">
        {rootCollections.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <FolderOpen size={40} className="text-aurora-text-muted mb-3 opacity-40" />
            <p className="text-sm text-aurora-text-muted">No collections yet</p>
            <p className="text-xs text-aurora-text-muted mt-1">
              Create collections to organize your bookmarks
            </p>
          </div>
        ) : (
          <div className="py-1">
            {rootCollections.map((c) => (
              <CollectionNode
                key={c.id}
                collection={c}
                allCollections={collections}
                onSelect={handleSelect}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
