// ═══════════════════════════════════════════════════════════════
// Aurora — Bookmark Store (Zustand)
// Bridge between IndexedDB repositories and React UI
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import type { Bookmark, NavigationTarget, CreateInput } from '@/types';
import { bookmarkRepository, collectionRepository, type BookmarkFilters } from '@/database';
import { useTagStore } from './tag-store';
import type { BooruPost } from '@/lib/booru-client';

interface BookmarkState {
  // Data
  bookmarks: Bookmark[];
  selectedBookmark: Bookmark | null;
  isLoading: boolean;
  error: string | null;

  // Current navigation context
  currentNav: NavigationTarget;

  // Counts (denormalized for sidebar)
  totalCount: number;
  unsortedCount: number;
  favoritesCount: number;
  trashedCount: number;

  // Actions
  loadBookmarks: () => Promise<void>;
  navigateTo: (target: NavigationTarget) => Promise<void>;
  selectBookmark: (bookmark: Bookmark | null) => void;
  createBookmark: (input: CreateInput<Bookmark>) => Promise<Bookmark>;
  /** Create a bookmark from a rule34/booru post, upserting its tags. */
  importFromBooru: (
    post: BooruPost,
    tagTypes?: Record<string, string>,
    collectionId?: string | null,
  ) => Promise<Bookmark>;
  updateBookmark: (id: string, changes: Partial<Bookmark>) => Promise<void>;
  deleteBookmark: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  moveToTrash: (id: string) => Promise<void>;
  restoreFromTrash: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  reorderBookmarks: (updates: Map<string, number>) => Promise<void>;
  moveToCollection: (ids: string[], collectionId: string | null) => Promise<void>;
  refreshCounts: () => Promise<void>;
}

async function navToFilters(nav: NavigationTarget): Promise<BookmarkFilters> {
  switch (nav.type) {
    case 'all':
      return { status: 'active' };
    case 'unsorted':
      return { status: 'active', collectionId: null, folderId: null };
    case 'favorites':
      return { status: 'active', isFavorite: true };
    case 'recent':
      return { status: 'active', sortField: 'createdAt', sortDirection: 'desc' };
    case 'archived':
      return { status: 'archived' };
    case 'trash':
      return { status: 'trashed' };
    case 'collection': {
      // Roll up descendants so a parent collection shows its children's bookmarks
      const collectionIds = await collectionRepository.getDescendantIds(nav.id);
      return { status: 'active', collectionIds };
    }
    case 'folder':
      return { status: 'active', folderId: nav.id };
    case 'tag':
      return { status: 'active', tagId: nav.id };
    case 'bookmarkType':
      return { status: 'active', type: nav.bookmarkType };
    case 'noTags':
      return { status: 'active', noTags: true };
  }
}

export const useBookmarkStore = create<BookmarkState>((set, get) => ({
  bookmarks: [],
  selectedBookmark: null,
  isLoading: false,
  error: null,
  currentNav: { type: 'all' },
  totalCount: 0,
  unsortedCount: 0,
  favoritesCount: 0,
  trashedCount: 0,

  loadBookmarks: async () => {
    set({ isLoading: true, error: null });
    try {
      const filters = await navToFilters(get().currentNav);
      const bookmarks = await bookmarkRepository.getFiltered(filters);
      set({ bookmarks, isLoading: false });
      get().refreshCounts();
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  navigateTo: async (target) => {
    set({ currentNav: target, isLoading: true, selectedBookmark: null });
    try {
      const filters = await navToFilters(target);
      const bookmarks = await bookmarkRepository.getFiltered(filters);
      set({ bookmarks, isLoading: false });
      get().refreshCounts();
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  selectBookmark: (bookmark) => set({ selectedBookmark: bookmark }),

  createBookmark: async (input) => {
    const bookmark = await bookmarkRepository.create(input);
    await get().loadBookmarks();
    return bookmark;
  },

  importFromBooru: async (post, tagTypes, collectionId = null) => {
    const tagIds = await useTagStore.getState().ensureTags(post.tags, tagTypes);
    const bookmark = await bookmarkRepository.create({
      type: 'image',
      title: `rule34 #${post.id}`,
      url: post.source,
      domain: 'rule34.xxx',
      note: '',
      coverUrl: post.sampleUrl || post.previewUrl,
      favicon: '🔞',
      tagIds,
      collectionId,
      isFavorite: false,
      status: 'active',
    } as CreateInput<Bookmark>);
    await get().loadBookmarks();
    return bookmark;
  },

  updateBookmark: async (id, changes) => {
    await bookmarkRepository.update({ id, ...changes });
    await get().loadBookmarks();
  },

  deleteBookmark: async (id) => {
    await bookmarkRepository.delete(id);
    set((state) => ({
      bookmarks: state.bookmarks.filter((b) => b.id !== id),
      selectedBookmark:
        state.selectedBookmark?.id === id ? null : state.selectedBookmark,
    }));
    get().refreshCounts();
  },

  toggleFavorite: async (id) => {
    await bookmarkRepository.toggleFavorite(id);
    await get().loadBookmarks();
  },

  moveToTrash: async (id) => {
    await bookmarkRepository.moveToTrash(id);
    await get().loadBookmarks();
  },

  restoreFromTrash: async (id) => {
    await bookmarkRepository.restoreFromTrash(id);
    await get().loadBookmarks();
  },

  emptyTrash: async () => {
    await bookmarkRepository.emptyTrash();
    if (get().currentNav.type === 'trash') {
      set({ bookmarks: [] });
    }
    get().refreshCounts();
  },

  reorderBookmarks: async (updates: Map<string, number>) => {
    await bookmarkRepository.bulkReorder(updates);
    // Optimistic: apply locally
    set((state) => {
      const next = state.bookmarks.map((b) => {
        const newOrder = updates.get(b.id);
        return newOrder !== undefined ? { ...b, sortOrder: newOrder } : b;
      });
      next.sort((a, b) => a.sortOrder - b.sortOrder);
      return { bookmarks: next };
    });
  },

  moveToCollection: async (ids: string[], collectionId: string | null) => {
    await bookmarkRepository.moveToCollection(ids, collectionId);
    await get().loadBookmarks();
    get().refreshCounts();
  },

  refreshCounts: async () => {
    const [all, unsorted, favorites, trashed] = await Promise.all([
      bookmarkRepository.getFiltered({ status: 'active' }),
      bookmarkRepository.getUnsorted(),
      bookmarkRepository.getFavorites(),
      bookmarkRepository.getTrashed(),
    ]);
    set({
      totalCount: all.length,
      unsortedCount: unsorted.length,
      favoritesCount: favorites.length,
      trashedCount: trashed.length,
    });
  },
}));
