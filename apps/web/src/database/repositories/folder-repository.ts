// ═══════════════════════════════════════════════════════════════
// Aurora — Folder Repository
// Nested folders with tree building
// ═══════════════════════════════════════════════════════════════

import { DexieRepository, type IRepository } from './base-repository';
import { db } from '../db';
import type { Folder, CreateInput } from '@/types';

export interface FolderTreeNode extends Folder {
  children: FolderTreeNode[];
}

export interface IFolderRepository extends IRepository<Folder> {
  getRoots(): Promise<Folder[]>;
  getChildren(parentId: string): Promise<Folder[]>;
  getTree(): Promise<FolderTreeNode[]>;
  toggleExpand(id: string): Promise<Folder>;
}

export class FolderRepository
  extends DexieRepository<Folder>
  implements IFolderRepository
{
  constructor() {
    super(db.folders);
  }

  async create(input: CreateInput<Folder>): Promise<Folder> {
    const defaults: Partial<Folder> = {
      icon: '📂',
      parentId: null,
      sortOrder: Date.now(),
      isExpanded: false,
      isProtected: false,
      itemCount: 0,
    };
    return super.create({ ...defaults, ...input } as CreateInput<Folder>);
  }

  async getRoots(): Promise<Folder[]> {
    return this.table
      .filter((f) => f.parentId === null || f.parentId === '')
      .sortBy('sortOrder');
  }

  async getChildren(parentId: string): Promise<Folder[]> {
    return this.table
      .where('parentId')
      .equals(parentId)
      .sortBy('sortOrder');
  }

  async getTree(): Promise<FolderTreeNode[]> {
    const all = await this.getAll();
    const map = new Map<string, FolderTreeNode>();

    for (const folder of all) {
      map.set(folder.id, { ...folder, children: [] });
    }

    const roots: FolderTreeNode[] = [];
    for (const node of map.values()) {
      if (node.parentId && map.has(node.parentId)) {
        map.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    const sortNodes = (nodes: FolderTreeNode[]) => {
      nodes.sort((a, b) => a.sortOrder - b.sortOrder);
      nodes.forEach((n) => sortNodes(n.children));
    };
    sortNodes(roots);

    return roots;
  }

  async toggleExpand(id: string): Promise<Folder> {
    const folder = await this.getById(id);
    if (!folder) throw new Error(`Folder ${id} not found`);
    return this.update({ id, isExpanded: !folder.isExpanded });
  }
}

export const folderRepository = new FolderRepository();
