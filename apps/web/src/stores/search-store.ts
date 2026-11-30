// ═══════════════════════════════════════════════════════════════
// Aurora — Search Store (Phase 4)
// Manages search index, results, and recent searches
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { buildIndex, search, type InvertedIndex } from '@/lib/search-engine';
import type { Bookmark, SearchResult } from '@/types';

const MAX_RECENT_SEARCHES = 10;
const RECENT_SEARCHES_KEY = 'aurora-recent-searches';

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecentSearches(searches: string[]): void {
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
}

interface SearchState {
  // Index
  index: InvertedIndex | null;
  isIndexing: boolean;

  // Results
  results: SearchResult[];
  query: string;

  // Recent searches
  recentSearches: string[];

  // Actions
  buildSearchIndex: (bookmarks: Bookmark[]) => void;
  performSearch: (query: string) => void;
  clearResults: () => void;
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
}

export const useSearchStore = create<SearchState>((set, get) => ({
  index: null,
  isIndexing: false,
  results: [],
  query: '',
  recentSearches: loadRecentSearches(),

  buildSearchIndex: (bookmarks) => {
    set({ isIndexing: true });
    // Build index asynchronously to avoid blocking UI
    requestAnimationFrame(() => {
      const index = buildIndex(bookmarks);
      set({ index, isIndexing: false });
    });
  },

  performSearch: (query) => {
    const { index } = get();
    if (!index || !query.trim()) {
      set({ results: [], query });
      return;
    }
    const results = search(query, index);
    set({ results, query });
  },

  clearResults: () => set({ results: [], query: '' }),

  addRecentSearch: (query) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const { recentSearches } = get();
    const updated = [
      trimmed,
      ...recentSearches.filter((s) => s !== trimmed),
    ].slice(0, MAX_RECENT_SEARCHES);
    saveRecentSearches(updated);
    set({ recentSearches: updated });
  },

  removeRecentSearch: (query) => {
    const { recentSearches } = get();
    const updated = recentSearches.filter((s) => s !== query);
    saveRecentSearches(updated);
    set({ recentSearches: updated });
  },

  clearRecentSearches: () => {
    saveRecentSearches([]);
    set({ recentSearches: [] });
  },
}));
