// ═══════════════════════════════════════════════════════════════
// Aurora — Filter Store (Zustand)
// Shared active-filter state so the filter UI can live in the navbar
// while the content area reads the same filters to narrow results.
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { EMPTY_FILTERS, type ActiveFilters } from '@/components/content/filter-types';

interface FilterState {
  filters: ActiveFilters;
  setFilters: (filters: ActiveFilters) => void;
  clearFilters: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  filters: EMPTY_FILTERS,
  setFilters: (filters) => set({ filters }),
  clearFilters: () => set({ filters: EMPTY_FILTERS }),
}));
