// ═══════════════════════════════════════════════════════════════
// Aurora — Web Archive Repository
// Phase 5: Local web archiving
// ═══════════════════════════════════════════════════════════════

import { DexieRepository, type IRepository } from './base-repository';
import { db } from '../db';
import type { WebArchive } from '@/types';

export interface IArchiveRepository extends IRepository<WebArchive> {
  getByBookmarkId(bookmarkId: string): Promise<WebArchive | undefined>;
  deleteByBookmarkId(bookmarkId: string): Promise<void>;
}

class ArchiveRepository
  extends DexieRepository<WebArchive>
  implements IArchiveRepository
{
  constructor() {
    super(db.archives);
  }

  async getByBookmarkId(bookmarkId: string): Promise<WebArchive | undefined> {
    return this.table.where('bookmarkId').equals(bookmarkId).first();
  }

  async deleteByBookmarkId(bookmarkId: string): Promise<void> {
    await this.table.where('bookmarkId').equals(bookmarkId).delete();
  }
}

export const archiveRepository = new ArchiveRepository();
