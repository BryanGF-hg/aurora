// ═══════════════════════════════════════════════════════════════
// Aurora — Collection Store (Zustand)
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import type { Collection, CreateInput } from '@/types';
import { collectionRepository, type CollectionTreeNode } from '@/database';

interface CollectionState {
  collections: Collection[];
  tree: CollectionTreeNode[];
  isLoading: boolean;

  loadCollections: () => Promise<void>;
  createCollection: (input: CreateInput<Collection>) => Promise<Collection>;
  updateCollection: (id: string, changes: Partial<Collection>) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
  toggleExpand: (id: string) => Promise<void>;
  togglePin: (id: string) => Promise<void>;
}

export const useCollectionStore = create<CollectionState>((set, get) => ({
  collections: [],
  tree: [],
  isLoading: false,

  loadCollections: async () => {
    set({ isLoading: true });
    const [collections, tree] = await Promise.all([
      collectionRepository.getAll(),
      collectionRepository.getTree(),
    ]);
    set({ collections, tree, isLoading: false });
  },

  createCollection: async (input) => {
    const col = await collectionRepository.create(input);
    await get().loadCollections();
    return col;
  },

  updateCollection: async (id, changes) => {
    await collectionRepository.update({ id, ...changes });
    await get().loadCollections();
  },

  deleteCollection: async (id) => {
    await collectionRepository.delete(id);
    await get().loadCollections();
  },

  toggleExpand: async (id) => {
    await collectionRepository.toggleExpand(id);
    await get().loadCollections();
  },

  togglePin: async (id) => {
    await collectionRepository.togglePin(id);
    await get().loadCollections();
  },
}));
