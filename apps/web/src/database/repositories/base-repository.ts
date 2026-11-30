// ═══════════════════════════════════════════════════════════════
// Aurora — Base Repository Interface & Implementation
// Abstraction layer: swap IndexedDB for server sync later
// ═══════════════════════════════════════════════════════════════

import type { EntityTable } from 'dexie';
import type { BaseEntity, CreateInput, UpdateInput } from '@/types';

// ── Generic repository interface ─────────────────────────────
export interface IRepository<T extends BaseEntity> {
  getById(id: string): Promise<T | undefined>;
  getAll(): Promise<T[]>;
  create(input: CreateInput<T>): Promise<T>;
  update(input: UpdateInput<T>): Promise<T>;
  delete(id: string): Promise<void>;
  count(): Promise<number>;
}

// ── Dexie-backed implementation ──────────────────────────────
export class DexieRepository<T extends BaseEntity> implements IRepository<T> {
  constructor(protected table: EntityTable<T, 'id'>) {}

  async getById(id: string): Promise<T | undefined> {
    return this.table.get(id as never);
  }

  async getAll(): Promise<T[]> {
    return this.table.toArray();
  }

  async create(input: CreateInput<T>): Promise<T> {
    const now = Date.now();
    const entity = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    } as T;

    await this.table.add(entity);
    return entity;
  }

  async update(input: UpdateInput<T>): Promise<T> {
    const existing = await this.table.get(input.id as never);
    if (!existing) throw new Error(`Entity ${input.id} not found`);

    const updated = {
      ...existing,
      ...input,
      updatedAt: Date.now(),
    } as T;

    await this.table.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.table.delete(id as never);
  }

  async count(): Promise<number> {
    return this.table.count();
  }
}
