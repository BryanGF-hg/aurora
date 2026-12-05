// ═══════════════════════════════════════════════════════════════
// Aurora — Action Button Configurator
// Checkboxes + drag-and-drop reordering for bookmark hover actions
// ═══════════════════════════════════════════════════════════════

import { useState, useRef, useCallback } from 'react';
import { GripVertical } from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import { ALL_BOOKMARK_ACTIONS, type BookmarkAction } from '@/types';
import clsx from 'clsx';

export function ActionButtonConfigurator() {
  const { settings, setSetting } = useSettingsStore();
  const activeActions = settings.actionButtons;

  // ── Drag state ───────────────────────────────────────────
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const dragItem = useRef<number | null>(null);

  const isActive = (id: BookmarkAction) => activeActions.includes(id);

  const toggle = useCallback(
    (id: BookmarkAction) => {
      const next = isActive(id)
        ? activeActions.filter((a) => a !== id)
        : [...activeActions, id];
      setSetting('actionButtons', next);
    },
    [activeActions, setSetting],
  );

  // ── Drag handlers (only for active items) ────────────────
  const handleDragStart = (idx: number) => {
    dragItem.current = idx;
    setDragIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setOverIdx(idx);
  };

  const handleDrop = (idx: number) => {
    if (dragItem.current === null) return;
    const from = dragItem.current;
    if (from === idx) return;
    const next = [...activeActions];
    const [moved] = next.splice(from, 1);
    next.splice(idx, 0, moved);
    setSetting('actionButtons', next);
    dragItem.current = null;
    setDragIdx(null);
    setOverIdx(null);
  };

  const handleDragEnd = () => {
    dragItem.current = null;
    setDragIdx(null);
    setOverIdx(null);
  };

  // Split into active (ordered) + inactive
  const inactiveActions = ALL_BOOKMARK_ACTIONS.filter(
    (a) => !activeActions.includes(a.id),
  );
  const orderedActive = activeActions
    .map((id) => ALL_BOOKMARK_ACTIONS.find((a) => a.id === id)!)
    .filter(Boolean);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-aurora-text mb-1">Active actions</p>
        <p className="text-2xs text-aurora-text-muted mb-3">
          Drag to reorder · shown on bookmark hover
        </p>

        <div className="space-y-1">
          {orderedActive.map((action, idx) => (
            <div
              key={action.id}
              draggable
              onDragStart={() => handleDragStart(idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDrop={() => handleDrop(idx)}
              onDragEnd={handleDragEnd}
              className={clsx(
                'flex items-center gap-2 px-2 py-1.5 rounded-lg border transition-all cursor-grab active:cursor-grabbing',
                dragIdx === idx && 'opacity-40',
                overIdx === idx && dragIdx !== idx && 'border-aurora-primary',
                overIdx !== idx && 'border-aurora-border',
              )}
              style={{ backgroundColor: 'var(--aurora-surface)' }}
            >
              <GripVertical size={14} className="text-aurora-text-muted shrink-0" />
              <label className="flex items-center gap-2 flex-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked
                  onChange={() => toggle(action.id)}
                  className="accent-aurora-primary w-3.5 h-3.5"
                />
                <span className="text-xs text-aurora-text">{action.label}</span>
              </label>
              <span className="text-2xs text-aurora-text-muted font-mono">
                {action.icon}
              </span>
            </div>
          ))}
        </div>
      </div>

      {inactiveActions.length > 0 && (
        <div>
          <p className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted mb-2">
            Available
          </p>
          <div className="space-y-1">
            {inactiveActions.map((action) => (
              <div
                key={action.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg border border-transparent"
              >
                <div className="w-[14px]" /> {/* spacer matching grip */}
                <label className="flex items-center gap-2 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={() => toggle(action.id)}
                    className="accent-aurora-primary w-3.5 h-3.5"
                  />
                  <span className="text-xs text-aurora-text-muted">{action.label}</span>
                </label>
                <span className="text-2xs text-aurora-text-muted font-mono opacity-50">
                  {action.icon}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-2xs text-aurora-text-muted italic">
        Max 6 actions shown at once on hover. Excess actions go into "More" menu.
      </p>
    </div>
  );
}
