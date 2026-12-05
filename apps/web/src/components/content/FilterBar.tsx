// ═══════════════════════════════════════════════════════════════
// Aurora — Advanced Filter Bar
// Multi-field filter: type, domain, date, tags, has:highlight, etc.
// ═══════════════════════════════════════════════════════════════

import { X } from 'lucide-react';
import { useTagStore } from '@/stores/tag-store';
import type { BookmarkType } from '@/types';

export interface ActiveFilters {
  types: BookmarkType[];
  domains: string[];
  tagIds: string[];
  excludeTagIds: string[];
  hasHighlight: boolean | null;
  hasNote: boolean | null;
  dateFrom: string;      // ISO date string
  dateTo: string;
}

export const EMPTY_FILTERS: ActiveFilters = {
  types: [],
  domains: [],
  tagIds: [],
  excludeTagIds: [],
  hasHighlight: null,
  hasNote: null,
  dateFrom: '',
  dateTo: '',
};

export function isFiltering(f: ActiveFilters): boolean {
  return (
    f.types.length > 0 ||
    f.domains.length > 0 ||
    f.tagIds.length > 0 ||
    f.excludeTagIds.length > 0 ||
    f.hasHighlight !== null ||
    f.hasNote !== null ||
    f.dateFrom !== '' ||
    f.dateTo !== ''
  );
}

interface FilterBarProps {
  filters: ActiveFilters;
  onChange: (filters: ActiveFilters) => void;
}

const BOOKMARK_TYPES: { value: BookmarkType; label: string }[] = [
  { value: 'link', label: 'Link' },
  { value: 'note', label: 'Note' },
  { value: 'image', label: 'Image' },
  { value: 'video', label: 'Video' },
  { value: 'pdf', label: 'PDF' },
  { value: 'file', label: 'File' },
];

export function FilterBar({ filters, onChange }: FilterBarProps) {
  const tags = useTagStore((s) => s.tags);
  const active = isFiltering(filters);

  const toggleType = (t: BookmarkType) => {
    const next = filters.types.includes(t)
      ? filters.types.filter((x) => x !== t)
      : [...filters.types, t];
    onChange({ ...filters, types: next });
  };

  const toggleTag = (id: string) => {
    const next = filters.tagIds.includes(id)
      ? filters.tagIds.filter((x) => x !== id)
      : [...filters.tagIds, id];
    onChange({ ...filters, tagIds: next });
  };

  return (
    <div className="space-y-3">
          {/* Type chips */}
          <div>
            <span className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted mb-1.5 block">
              Type
            </span>
            <div className="flex flex-wrap gap-1">
              {BOOKMARK_TYPES.map((t) => (
                <button
                  key={t.value}
                  className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                    filters.types.includes(t.value)
                      ? 'bg-aurora-primary/20 border-aurora-primary/40 text-aurora-primary'
                      : 'border-aurora-border text-aurora-text-muted hover:border-aurora-border-strong'
                  }`}
                  onClick={() => toggleType(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tags include */}
          <div>
            <span className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted mb-1.5 block">
              Include tags
            </span>
            <div className="flex flex-wrap gap-1">
              {tags.slice(0, 12).map((tag) => (
                <button
                  key={tag.id}
                  className={`text-xs px-2 py-0.5 rounded-full transition-colors ${
                    filters.tagIds.includes(tag.id)
                      ? 'ring-1 ring-aurora-primary'
                      : 'hover:opacity-80'
                  }`}
                  style={{
                    backgroundColor: tag.color + '22',
                    color: tag.color,
                  }}
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.name}
                </button>
              ))}
            </div>
          </div>

          {/* Boolean filters */}
          <div className="flex flex-wrap gap-2">
            <button
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                filters.hasHighlight === true
                  ? 'bg-aurora-primary/20 border-aurora-primary/40 text-aurora-primary'
                  : 'border-aurora-border text-aurora-text-muted hover:border-aurora-border-strong'
              }`}
              onClick={() =>
                onChange({
                  ...filters,
                  hasHighlight: filters.hasHighlight === true ? null : true,
                })
              }
            >
              has:highlight
            </button>
            <button
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                filters.hasNote === true
                  ? 'bg-aurora-primary/20 border-aurora-primary/40 text-aurora-primary'
                  : 'border-aurora-border text-aurora-text-muted hover:border-aurora-border-strong'
              }`}
              onClick={() =>
                onChange({
                  ...filters,
                  hasNote: filters.hasNote === true ? null : true,
                })
              }
            >
              has:note
            </button>
          </div>

          {/* Date range */}
          <div className="flex gap-2 items-center">
            <span className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted">
              Date
            </span>
            <input
              type="date"
              className="text-xs bg-transparent border border-aurora-border rounded px-2 py-1 text-aurora-text-secondary"
              value={filters.dateFrom}
              onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
            />
            <span className="text-xs text-aurora-text-muted">→</span>
            <input
              type="date"
              className="text-xs bg-transparent border border-aurora-border rounded px-2 py-1 text-aurora-text-secondary"
              value={filters.dateTo}
              onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
            />
          </div>

      {/* Clear */}
      {active && (
        <button
          className="flex items-center gap-1 text-xs text-aurora-text-muted hover:text-aurora-danger transition-colors"
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          <X size={12} />
          Clear all filters
        </button>
      )}
    </div>
  );
}
