// ═══════════════════════════════════════════════════════════════
// Aurora — Tag Repository
// Tags with groups and usage tracking
// ═══════════════════════════════════════════════════════════════

import { DexieRepository, type IRepository } from './base-repository';
import { db } from '../db';
import type { Tag, TagGroup, CreateInput } from '@/types';

export interface ITagRepository extends IRepository<Tag> {
  getByName(name: string): Promise<Tag | undefined>;
  getByGroup(groupId: string): Promise<Tag[]>;
  getMostUsed(limit?: number): Promise<Tag[]>;
  findOrCreate(name: string): Promise<Tag>;
  incrementUsage(id: string): Promise<void>;
  decrementUsage(id: string): Promise<void>;
}

export class TagRepository
  extends DexieRepository<Tag>
  implements ITagRepository
{
  constructor() {
    super(db.tags);
  }

  async create(input: CreateInput<Tag>): Promise<Tag> {
    const defaults: Partial<Tag> = {
      color: '#A8E6CF',
      groupId: null,
      usageCount: 0,
    };
    return super.create({ ...defaults, ...input } as CreateInput<Tag>);
  }

  async getByName(name: string): Promise<Tag | undefined> {
    return this.table.where('name').equalsIgnoreCase(name).first();
  }

  async getByGroup(groupId: string): Promise<Tag[]> {
    return this.table.where('groupId').equals(groupId).toArray();
  }

  async getMostUsed(limit = 20): Promise<Tag[]> {
    return this.table
      .orderBy('usageCount')
      .reverse()
      .limit(limit)
      .toArray();
  }

  async findOrCreate(name: string): Promise<Tag> {
    const existing = await this.getByName(name);
    if (existing) return existing;
    return this.create({ name } as CreateInput<Tag>);
  }

  async incrementUsage(id: string): Promise<void> {
    const tag = await this.getById(id);
    if (!tag) return;
    await this.update({ id, usageCount: tag.usageCount + 1 });
  }

  async decrementUsage(id: string): Promise<void> {
    const tag = await this.getById(id);
    if (!tag) return;
    await this.update({ id, usageCount: Math.max(0, tag.usageCount - 1) });
  }
}

// ── Tag Group Repository ─────────────────────────────────────
export class TagGroupRepository extends DexieRepository<TagGroup> {
  constructor() {
    super(db.tagGroups);
  }
}

export const tagRepository = new TagRepository();
export const tagGroupRepository = new TagGroupRepository();
