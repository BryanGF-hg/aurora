// ═══════════════════════════════════════════════════════════════
// Aurora — Collection Repository
// Hierarchical collections with pinning
// ═══════════════════════════════════════════════════════════════

import { DexieRepository, type IRepository } from './base-repository';
import { db } from '../db';
import type { Collection, CreateInput } from '@/types';

export interface ICollectionRepository extends IRepository<Collection> {
  getRoots(): Promise<Collection[]>;
  getChildren(parentId: string): Promise<Collection[]>;
  getDescendantIds(id: string): Promise<string[]>;
  getTree(): Promise<CollectionTreeNode[]>;
  togglePin(id: string): Promise<Collection>;
  toggleExpand(id: string): Promise<Collection>;
  reorder(id: string, newSortOrder: number): Promise<void>;
  updateItemCount(id: string, delta: number): Promise<void>;
}

export interface CollectionTreeNode extends Collection {
  children: CollectionTreeNode[];
}

export class CollectionRepository
  extends DexieRepository<Collection>
  implements ICollectionRepository
{
  constructor() {
    super(db.collections);
  }

  async create(input: CreateInput<Collection>): Promise<Collection> {
    const defaults: Partial<Collection> = {
      description: '',
      icon: '📁',
      color: '#A8E6CF',
      parentId: null,
      sortOrder: Date.now(),
      isPinned: false,
      isExpanded: false,
      viewMode: null,
      itemCount: 0,
    };

    return super.create({ ...defaults, ...input } as CreateInput<Collection>);
  }

  async getRoots(): Promise<Collection[]> {
    return this.table
      .where('parentId')
      .equals('')  // Dexie treats null indexes as empty string
      .or('parentId')
      .equals(null as unknown as string)
      .sortBy('sortOrder')
      .then((results) =>
        // Fallback: also include items where parentId is literally null
        this.table
          .filter((c) => c.parentId === null || c.parentId === '')
          .sortBy('sortOrder'),
      );
  }

  async getChildren(parentId: string): Promise<Collection[]> {
    return this.table
      .where('parentId')
      .equals(parentId)
      .sortBy('sortOrder');
  }

  /**
   * Returns the collection id plus the ids of every nested descendant.
   * A parent collection (e.g. "Development") therefore surfaces bookmarks
   * stored in its child collections ("React", "TypeScript", "DevTools").
   */
  async getDescendantIds(id: string): Promise<string[]> {
    const all = await this.getAll();
    const childrenByParent = new Map<string, string[]>();
    for (const col of all) {
      if (col.parentId) {
        const list = childrenByParent.get(col.parentId) ?? [];
        list.push(col.id);
        childrenByParent.set(col.parentId, list);
      }
    }
    const result: string[] = [];
    const stack = [id];
    while (stack.length) {
      const current = stack.pop()!;
      result.push(current);
      const kids = childrenByParent.get(current);
      if (kids) stack.push(...kids);
    }
    return result;
  }

  async getTree(): Promise<CollectionTreeNode[]> {
    const all = await this.getAll();
    const map = new Map<string, CollectionTreeNode>();

    // Create nodes
    for (const col of all) {
      map.set(col.id, { ...col, children: [] });
    }

    // Build tree
    const roots: CollectionTreeNode[] = [];
    for (const node of map.values()) {
      if (node.parentId && map.has(node.parentId)) {
        map.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    // Sort each level
    const sortNodes = (nodes: CollectionTreeNode[]) => {
      nodes.sort((a, b) => a.sortOrder - b.sortOrder);
      nodes.forEach((n) => sortNodes(n.children));
    };
    sortNodes(roots);

    return roots;
  }

  async togglePin(id: string): Promise<Collection> {
    const col = await this.getById(id);
    if (!col) throw new Error(`Collection ${id} not found`);
    return this.update({ id, isPinned: !col.isPinned });
  }

  async toggleExpand(id: string): Promise<Collection> {
    const col = await this.getById(id);
    if (!col) throw new Error(`Collection ${id} not found`);
    return this.update({ id, isExpanded: !col.isExpanded });
  }

  async reorder(id: string, newSortOrder: number): Promise<void> {
    await this.update({ id, sortOrder: newSortOrder });
  }

  /** Batch-update sortOrder for multiple collections (used by DnD reorder). */
  async bulkReorder(updates: Map<string, number>): Promise<void> {
    await db.transaction('rw', this.table, async () => {
      for (const [id, sortOrder] of updates) {
        await this.table.update(id, { sortOrder, updatedAt: Date.now() });
      }
    });
  }

  /** Re-parent a collection (move it under a different parent). */
  async reparent(id: string, newParentId: string | null): Promise<void> {
    await this.update({ id, parentId: newParentId });
  }

  async updateItemCount(id: string, delta: number): Promise<void> {
    const col = await this.getById(id);
    if (!col) return;
    await this.update({ id, itemCount: Math.max(0, col.itemCount + delta) });
  }
}

export const collectionRepository = new CollectionRepository();
