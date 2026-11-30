import type { BookmarkType } from '@/types';

export interface ActiveFilters {
  types: BookmarkType[];
  domains: string[];
  tagIds: string[];
  excludeTagIds: string[];
  hasHighlight: boolean | null;
  hasNote: boolean | null;
  dateFrom: string;
  dateTo: string;
}

export const EMPTY_FILTERS: ActiveFilters = {
  types: [], domains: [], tagIds: [], excludeTagIds: [],
  hasHighlight: null, hasNote: null, dateFrom: '', dateTo: '',
};

export function isFiltering(f: ActiveFilters): boolean {
  return f.types.length > 0 || f.domains.length > 0 || f.tagIds.length > 0 ||
    f.excludeTagIds.length > 0 || f.hasHighlight !== null || f.hasNote !== null ||
    f.dateFrom !== '' || f.dateTo !== '';
}
