// ═══════════════════════════════════════════════════════════════
// Aurora — Tag Store (Zustand)
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import type { Tag, CreateInput } from '@/types';
import { tagRepository } from '@/database';

interface TagState {
  tags: Tag[];
  isLoading: boolean;

  loadTags: () => Promise<void>;
  createTag: (input: CreateInput<Tag>) => Promise<Tag>;
  updateTag: (id: string, changes: Partial<Tag>) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
  getTagsByIds: (ids: string[]) => Tag[];
}

export const useTagStore = create<TagState>((set, get) => ({
  tags: [],
  isLoading: false,

  loadTags: async () => {
    set({ isLoading: true });
    const tags = await tagRepository.getAll();
    tags.sort((a, b) => b.usageCount - a.usageCount);
    set({ tags, isLoading: false });
  },

  createTag: async (input) => {
    const tag = await tagRepository.create(input);
    await get().loadTags();
    return tag;
  },

  updateTag: async (id, changes) => {
    await tagRepository.update({ id, ...changes });
    await get().loadTags();
  },

  deleteTag: async (id) => {
    await tagRepository.delete(id);
    await get().loadTags();
  },

  getTagsByIds: (ids) => {
    const { tags } = get();
    return ids.map((id) => tags.find((t) => t.id === id)).filter(Boolean) as Tag[];
  },
}));
