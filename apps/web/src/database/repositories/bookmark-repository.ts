// ═══════════════════════════════════════════════════════════════
// Aurora — Bookmark Repository
// CRUD + filtered queries for bookmarks
// ═══════════════════════════════════════════════════════════════

import { DexieRepository, type IRepository } from './base-repository';
import { db } from '../db';
import type {
  Bookmark,
  BookmarkStatus,
  BookmarkType,
  CreateInput,
  SortField,
  SortDirection,
} from '@/types';

export interface BookmarkFilters {
  status?: BookmarkStatus;
  collectionId?: string | null;
  /** When set, matches a bookmark in ANY of these collections (parent + descendants). */
  collectionIds?: string[];
  folderId?: string | null;
  tagId?: string;
  type?: BookmarkType;
  isFavorite?: boolean;
  noTags?: boolean;
  search?: string;
  sortField?: SortField;
  sortDirection?: SortDirection;
}

export interface IBookmarkRepository extends IRepository<Bookmark> {
  getFiltered(filters: BookmarkFilters): Promise<Bookmark[]>;
  getByCollection(collectionId: string): Promise<Bookmark[]>;
  getByFolder(folderId: string): Promise<Bookmark[]>;
  getByTag(tagId: string): Promise<Bookmark[]>;
  getFavorites(): Promise<Bookmark[]>;
  getRecent(limit?: number): Promise<Bookmark[]>;
  getUnsorted(): Promise<Bookmark[]>;
  getTrashed(): Promise<Bookmark[]>;
  moveToTrash(id: string): Promise<void>;
  restoreFromTrash(id: string): Promise<void>;
  emptyTrash(): Promise<void>;
  toggleFavorite(id: string): Promise<Bookmark>;
}

export class BookmarkRepository
  extends DexieRepository<Bookmark>
  implements IBookmarkRepository
{
  constructor() {
    super(db.bookmarks);
  }

  async create(input: CreateInput<Bookmark>): Promise<Bookmark> {
    // If a domain is provided but no coverUrl, default to Google favicon
    const domainCover = (input as Partial<Bookmark>).domain
      ? `https://www.google.com/s2/favicons?domain=${(input as Partial<Bookmark>).domain}&sz=128`
      : '';
    const defaults: Partial<Bookmark> = {
      type: 'link',
      status: 'active',
      description: '',
      note: '',
      excerpt: '',
      collectionId: null,
      folderId: null,
      tagIds: [],
      isFavorite: false,
      sortOrder: Date.now(),
      coverUrl: domainCover,
      favicon: '🔗',
      siteName: '',
      author: '',
      publishedAt: null,
      lastVisitedAt: null,
      visitCount: 0,
      aiTags: [],
      ocrText: '',
      shareConfig: { mode: 'private' as const, trackOpens: false, expiresAt: null },
      trashedAt: null,
    };

    return super.create({ ...defaults, ...input } as CreateInput<Bookmark>);
  }

  async getFiltered(filters: BookmarkFilters): Promise<Bookmark[]> {
    let collection = this.table.toCollection();

    // Start with status filter (most common)
    if (filters.status) {
      collection = this.table.where('status').equals(filters.status);
    }

    let results = await collection.toArray();

    // Apply in-memory filters
    if (filters.collectionIds && filters.collectionIds.length > 0) {
      const set = new Set(filters.collectionIds);
      results = results.filter((b) => b.collectionId !== null && set.has(b.collectionId));
    } else if (filters.collectionId !== undefined) {
      results = results.filter((b) => b.collectionId === filters.collectionId);
    }
    if (filters.folderId !== undefined) {
      results = results.filter((b) => b.folderId === filters.folderId);
    }
    if (filters.tagId) {
      results = results.filter((b) => b.tagIds.includes(filters.tagId!));
    }
    if (filters.type) {
      results = results.filter((b) => b.type === filters.type);
    }
    if (filters.isFavorite !== undefined) {
      results = results.filter((b) => b.isFavorite === filters.isFavorite);
    }
    if (filters.noTags) {
      results = results.filter((b) => b.tagIds.length === 0);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      results = results.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.url.toLowerCase().includes(q) ||
          b.domain.toLowerCase().includes(q) ||
          b.note.toLowerCase().includes(q) ||
          b.tagIds.some((t) => t.toLowerCase().includes(q)),
      );
    }

    // Sort
    const field = filters.sortField ?? 'createdAt';
    const dir = filters.sortDirection ?? 'desc';
    results.sort((a, b) => {
      const aVal = a[field] ?? 0;
      const bVal = b[field] ?? 0;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return dir === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return dir === 'asc'
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });

    return results;
  }

  async getByCollection(collectionId: string): Promise<Bookmark[]> {
    const { collectionRepository } = await import('./collection-repository');
    const collectionIds = await collectionRepository.getDescendantIds(collectionId);
    return this.getFiltered({ status: 'active', collectionIds });
  }

  async getByFolder(folderId: string): Promise<Bookmark[]> {
    return this.getFiltered({ status: 'active', folderId });
  }

  async getByTag(tagId: string): Promise<Bookmark[]> {
    return this.getFiltered({ status: 'active', tagId });
  }

  async getFavorites(): Promise<Bookmark[]> {
    return this.getFiltered({ status: 'active', isFavorite: true });
  }

  async getRecent(limit = 20): Promise<Bookmark[]> {
    return this.table
      .where('status')
      .equals('active')
      .reverse()
      .sortBy('createdAt')
      .then((arr) => arr.slice(0, limit));
  }

  async getUnsorted(): Promise<Bookmark[]> {
    return this.getFiltered({
      status: 'active',
      collectionId: null,
      folderId: null,
    });
  }

  async getTrashed(): Promise<Bookmark[]> {
    return this.getFiltered({ status: 'trashed' });
  }

  async moveToTrash(id: string): Promise<void> {
    await this.update({
      id,
      status: 'trashed',
      trashedAt: Date.now(),
    });
  }

  async restoreFromTrash(id: string): Promise<void> {
    await this.update({
      id,
      status: 'active',
      trashedAt: null,
    });
  }

  async emptyTrash(): Promise<void> {
    const trashed = await this.getTrashed();
    await this.table.bulkDelete(trashed.map((b) => b.id));
  }

  async toggleFavorite(id: string): Promise<Bookmark> {
    const bookmark = await this.getById(id);
    if (!bookmark) throw new Error(`Bookmark ${id} not found`);
    return this.update({ id, isFavorite: !bookmark.isFavorite });
  }

  /**
   * Bulk-import bookmarks in a single Dexie transaction.
   * Much faster than individual create() calls for large datasets.
   * Returns the number of actually inserted bookmarks (skips duplicates).
   *
   * @param inputs  - Array of partial bookmark data
   * @param onProgress - Optional callback (inserted, total) for progress
   * @param chunkSize  - Rows per transaction (default 500)
   */
  async bulkImport(
    inputs: Array<Partial<Bookmark> & { url: string; title: string }>,
    onProgress?: (inserted: number, total: number) => void,
    chunkSize = 500,
  ): Promise<number> {
    // Dedup: grab all existing URLs via the indexed 'url' field
    const existingUrls = new Set<string>(
      (await this.table.orderBy('url').keys()).map(String),
    );

    const now = Date.now();
    let inserted = 0;

    for (let i = 0; i < inputs.length; i += chunkSize) {
      const chunk = inputs.slice(i, i + chunkSize);
      const entities: Bookmark[] = [];

      for (const input of chunk) {
        if (existingUrls.has(input.url)) continue;
        existingUrls.add(input.url);  // Avoid intra-batch dupes too

        const domainCover = input.domain
          ? `https://www.google.com/s2/favicons?domain=${input.domain}&sz=128`
          : '';

        entities.push({
          id: crypto.randomUUID(),
          createdAt: input.createdAt || now,
          updatedAt: input.updatedAt || now,
          title: input.title,
          url: input.url,
          domain: input.domain || '',
          type: input.type || 'link',
          status: input.status || 'active',
          description: input.description || '',
          note: input.note || '',
          excerpt: input.excerpt || '',
          collectionId: input.collectionId ?? null,
          folderId: input.folderId ?? null,
          tagIds: input.tagIds || [],
          isFavorite: input.isFavorite || false,
          sortOrder: input.sortOrder || now + i,
          coverUrl: input.coverUrl || domainCover,
          favicon: input.favicon || '🔗',
          siteName: input.siteName || '',
          author: input.author || '',
          publishedAt: input.publishedAt ?? null,
          lastVisitedAt: input.lastVisitedAt ?? null,
          visitCount: input.visitCount || 0,
          aiTags: input.aiTags || [],
          ocrText: input.ocrText || '',
          shareConfig: input.shareConfig || { mode: 'private' as const, trackOpens: false, expiresAt: null },
          trashedAt: input.trashedAt ?? null,
        } as Bookmark);
      }

      if (entities.length > 0) {
        await db.transaction('rw', this.table, async () => {
          await this.table.bulkAdd(entities);
        });
        inserted += entities.length;
      }

      onProgress?.(inserted, inputs.length);

      // Yield to main thread between chunks so UI stays responsive
      if (i + chunkSize < inputs.length) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    return inserted;
  }

  /** Batch-update sortOrder for multiple bookmarks (used by DnD reorder). */
  async bulkReorder(updates: Map<string, number>): Promise<void> {
    await db.transaction('rw', this.table, async () => {
      for (const [id, sortOrder] of updates) {
        await this.table.update(id, { sortOrder, updatedAt: Date.now() });
      }
    });
  }

  /** Move bookmark(s) to a different collection and persist. */
  async moveToCollection(ids: string[], collectionId: string | null): Promise<void> {
    await db.transaction('rw', this.table, async () => {
      for (const id of ids) {
        await this.table.update(id, {
          collectionId,
          updatedAt: Date.now(),
        });
      }
    });
  }

  /** Bulk-update aiTags on bookmarks (used by AI tagger). */
  async bulkUpdateAiTags(
    updates: Array<{ id: string; aiTags: string[] }>,
    onProgress?: (done: number, total: number) => void,
    chunkSize = 200,
  ): Promise<number> {
    let updated = 0;
    const now = Date.now();

    for (let i = 0; i < updates.length; i += chunkSize) {
      const chunk = updates.slice(i, i + chunkSize);

      await db.transaction('rw', this.table, async () => {
        for (const { id, aiTags } of chunk) {
          await this.table.update(id, { aiTags, updatedAt: now });
          updated++;
        }
      });

      onProgress?.(updated, updates.length);

      if (i + chunkSize < updates.length) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    return updated;
  }
}

// Singleton
export const bookmarkRepository = new BookmarkRepository();
