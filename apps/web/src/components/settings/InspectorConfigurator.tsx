// ═══════════════════════════════════════════════════════════════
// Aurora — Inspector Panel Configurator
// Drag & drop reorder, show/hide, delete for right panel sections
// ═══════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import {
  GripVertical,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import {
  type InspectorSectionConfig,
  DEFAULT_INSPECTOR_SECTIONS,
} from '@/types';
import {
  computeReorder,
  getDropPosition,
  showDropIndicator,
  hideAllDropIndicators,
} from '@/lib/dnd';
import clsx from 'clsx';

export function InspectorConfigurator() {
  const settings = useSettingsStore((s) => s.settings);
  const setSetting = useSettingsStore((s) => s.setSetting);
  const sections = [...settings.inspectorSections].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );

  const [dragId, setDragId] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    const updated = settings.inspectorSections.map((s) =>
      s.id === id ? { ...s, visible: !s.visible } : s,
    );
    setSetting('inspectorSections', updated);
  };

  const resetSections = () => {
    setSetting('inspectorSections', DEFAULT_INSPECTOR_SECTIONS);
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!dragId || dragId === targetId) return;
    e.dataTransfer.dropEffect = 'move';
    const target = e.currentTarget as HTMLElement;
    const pos = getDropPosition(e as any, target);
    showDropIndicator(target, pos);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    hideAllDropIndicators();
    if (!dragId || dragId === targetId) return;

    const updates = computeReorder(
      sections.map((s) => ({ id: s.id, sortOrder: s.sortOrder })),
      [dragId],
      targetId,
      getDropPosition(e as any, e.currentTarget as HTMLElement),
    );

    if (updates.size > 0) {
      const updated = settings.inspectorSections.map((s) => {
        const newOrder = updates.get(s.id);
        return newOrder !== undefined ? { ...s, sortOrder: newOrder } : s;
      });
      setSetting('inspectorSections', updated);
    }

    setDragId(null);
  };

  const handleDragEnd = () => {
    setDragId(null);
    hideAllDropIndicators();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-aurora-text-muted">
          Drag to reorder, toggle visibility of inspector sections.
        </p>
        <button
          onClick={resetSections}
          className="flex items-center gap-1 text-xs text-aurora-text-muted hover:text-aurora-text transition-colors"
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>

      <div className="space-y-1">
        {sections.map((section) => (
          <div
            key={section.id}
            draggable
            data-dnd-droppable
            onDragStart={(e) => handleDragStart(e, section.id)}
            onDragOver={(e) => handleDragOver(e, section.id)}
            onDragLeave={() => hideAllDropIndicators()}
            onDrop={(e) => handleDrop(e, section.id)}
            onDragEnd={handleDragEnd}
            className={clsx(
              'flex items-center gap-2 px-2 py-2 rounded-lg border transition-all duration-120 group',
              dragId === section.id && 'opacity-50',
              section.visible
                ? 'border-aurora-border'
                : 'border-aurora-border/50 opacity-60',
            )}
            style={{ backgroundColor: 'var(--aurora-surface)' }}
          >
            {/* Drag handle */}
            <span className="cursor-grab text-aurora-text-muted opacity-50 group-hover:opacity-100 transition-opacity">
              <GripVertical size={14} />
            </span>

            {/* Section label */}
            <span
              className={clsx(
                'flex-1 text-sm',
                section.visible
                  ? 'text-aurora-text'
                  : 'text-aurora-text-muted line-through',
              )}
            >
              {section.label}
            </span>

            {/* Visibility toggle */}
            <button
              onClick={() => toggleSection(section.id)}
              className={clsx(
                'p-1 rounded transition-colors',
                section.visible
                  ? 'text-aurora-primary hover:bg-aurora-primary/10'
                  : 'text-aurora-text-muted hover:bg-aurora-surface-hover',
              )}
              title={section.visible ? 'Hide section' : 'Show section'}
            >
              {section.visible ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
