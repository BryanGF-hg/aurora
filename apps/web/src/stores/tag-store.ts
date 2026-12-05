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
  /** Resolve tag names to ids, creating any that don't exist (typed by booru). */
  ensureTags: (names: string[], typeMap?: Record<string, string>) => Promise<string[]>;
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

  ensureTags: async (names, typeMap) => {
    const TAG_COLORS: Record<string, string> = {
      artist: '#FF8A3D', character: '#A8E6CF', copyright: '#C89BFF', metadata: '#6EC7FF', general: '#9C9A92',
    };
    const byName = new Map(get().tags.map((t) => [t.name.toLowerCase(), t]));
    const ids: string[] = [];
    let created = false;
    for (const name of names) {
      const existing = byName.get(name.toLowerCase());
      if (existing) { ids.push(existing.id); continue; }
      const type = typeMap?.[name] ?? 'general';
      const tag = await tagRepository.create({
        name,
        color: TAG_COLORS[type] ?? TAG_COLORS.general,
      } as CreateInput<Tag>);
      byName.set(name.toLowerCase(), tag);
      ids.push(tag.id);
      created = true;
    }
    if (created) await get().loadTags();
    return ids;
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
