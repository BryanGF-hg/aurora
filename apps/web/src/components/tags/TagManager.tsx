// ═══════════════════════════════════════════════════════════════
// Aurora — Tag Manager (Phase: management)
// Create / read / edit / delete tags. Opens on the `aurora:open-tags`
// event (sidebar "manage tags" button).
// ═══════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { X, Plus, Trash2, Check, Hash } from 'lucide-react';
import { useTagStore } from '@/stores/tag-store';
import { useBookmarkStore } from '@/stores/bookmark-store';

const SWATCHES = ['#A8E6CF', '#FF8A3D', '#6EC7FF', '#C89BFF', '#FF6B9D', '#FFD36E', '#7CE38B', '#9C9A92'];

export function TagManager() {
  const [open, setOpen] = useState(false);
  const { tags, createTag, updateTag, deleteTag } = useTagStore();
  const navigateTo = useBookmarkStore((s) => s.navigateTo);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(SWATCHES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('aurora:open-tags', onOpen);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('aurora:open-tags', onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!open) return null;

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await createTag({ name: newName.trim(), color: newColor } as Parameters<typeof createTag>[0]);
    setNewName('');
  };

  const saveEdit = async (id: string) => {
    if (editName.trim()) await updateTag(id, { name: editName.trim() });
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-[var(--aurora-z-modal,100)] flex items-start justify-center pt-[10vh] px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 h-12 border-b" style={{ borderColor: 'var(--aurora-border)' }}>
          <Hash size={16} className="text-aurora-primary" />
          <span className="text-sm font-medium text-aurora-text flex-1">Manage tags</span>
          <button className="p-1 rounded hover:bg-aurora-surface-hover" onClick={() => setOpen(false)} aria-label="Close">
            <X size={15} className="text-aurora-text-muted" />
          </button>
        </div>

        {/* Create row */}
        <div className="p-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--aurora-border)' }}>
          <div className="flex gap-1">
            {SWATCHES.map((c) => (
              <button
                key={c}
                onClick={() => setNewColor(c)}
                className="w-5 h-5 rounded-full border-2 transition-transform"
                style={{ backgroundColor: c, borderColor: newColor === c ? 'var(--aurora-text)' : 'transparent' }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); }}
            placeholder="New tag name…"
            className="flex-1 px-2 py-1.5 rounded-md text-sm bg-aurora-bg border border-aurora-border text-aurora-text placeholder:text-aurora-text-muted outline-none focus:border-aurora-primary"
          />
          <button className="p-1.5 rounded-md bg-aurora-primary text-aurora-bg hover:opacity-90" onClick={handleCreate} aria-label="Add tag">
            <Plus size={15} />
          </button>
        </div>

        {/* Tag list */}
        <div className="flex-1 overflow-y-auto aurora-scrollable p-2">
          {tags.length === 0 ? (
            <p className="text-sm text-aurora-text-muted text-center py-6">No tags yet.</p>
          ) : (
            tags.map((tag) => (
              <div key={tag.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-aurora-surface-hover group">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                {editingId === tag.id ? (
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(tag.id); if (e.key === 'Escape') setEditingId(null); }}
                    onBlur={() => saveEdit(tag.id)}
                    className="flex-1 px-2 py-1 rounded text-sm bg-aurora-bg border border-aurora-primary text-aurora-text outline-none"
                  />
                ) : (
                  <button
                    className="flex-1 text-left text-sm text-aurora-text-secondary hover:text-aurora-text"
                    onClick={() => { navigateTo({ type: 'tag', id: tag.id }); setOpen(false); }}
                    title="View bookmarks with this tag"
                  >
                    {tag.name}
                    <span className="ml-2 text-2xs text-aurora-text-muted tabular-nums">{tag.usageCount}</span>
                  </button>
                )}
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  {/* Color editor */}
                  {SWATCHES.slice(0, 4).map((c) => (
                    <button key={c} onClick={() => updateTag(tag.id, { color: c })} className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c }} aria-label={`Set ${c}`} />
                  ))}
                  {editingId === tag.id ? (
                    <button className="p-1 rounded hover:bg-aurora-surface-hover text-aurora-primary" onClick={() => saveEdit(tag.id)} aria-label="Save">
                      <Check size={14} />
                    </button>
                  ) : (
                    <button className="p-1 rounded hover:bg-aurora-surface-hover text-aurora-text-muted" onClick={() => { setEditingId(tag.id); setEditName(tag.name); }} aria-label="Rename">
                      <Hash size={13} />
                    </button>
                  )}
                  <button className="p-1 rounded hover:bg-aurora-danger/10 text-aurora-danger" onClick={() => { if (confirm(`Delete tag "${tag.name}"?`)) deleteTag(tag.id); }} aria-label="Delete">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
