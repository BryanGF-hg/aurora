// ═══════════════════════════════════════════════════════════════
// Aurora — Dexie.js Database Definition
// IndexedDB schema with versioning and migrations
// ═══════════════════════════════════════════════════════════════

import Dexie, { type EntityTable } from 'dexie';
import type {
  Bookmark,
  Collection,
  Folder,
  Tag,
  TagGroup,
  Highlight,
  WebArchive,
  MediaBlob,
} from '@/types';

export class AuroraDB extends Dexie {
  bookmarks!: EntityTable<Bookmark, 'id'>;
  collections!: EntityTable<Collection, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  tags!: EntityTable<Tag, 'id'>;
  tagGroups!: EntityTable<TagGroup, 'id'>;
  highlights!: EntityTable<Highlight, 'id'>;
  archives!: EntityTable<WebArchive, 'id'>;
  mediaBlobs!: EntityTable<MediaBlob, 'id'>;

  constructor() {
    super('AuroraDB');

    // Version 1 — Foundation schema
    this.version(1).stores({
      bookmarks: [
        'id',
        'url',
        'domain',
        'type',
        'status',
        'collectionId',
        'folderId',
        '*tagIds',          // MultiEntry index for array of tag IDs
        'isFavorite',
        'createdAt',
        'updatedAt',
        'sortOrder',
        'trashedAt',
        '[status+createdAt]',
        '[status+sortOrder]',
        '[collectionId+sortOrder]',
        '[folderId+sortOrder]',
      ].join(', '),

      collections: [
        'id',
        'parentId',
        'sortOrder',
        'isPinned',
        '[parentId+sortOrder]',
      ].join(', '),

      folders: [
        'id',
        'parentId',
        'sortOrder',
        '[parentId+sortOrder]',
      ].join(', '),

      tags: [
        'id',
        'name',
        'groupId',
        'usageCount',
      ].join(', '),

      tagGroups: [
        'id',
        'name',
      ].join(', '),

      highlights: [
        'id',
        'bookmarkId',
        'sortOrder',
        '[bookmarkId+sortOrder]',
      ].join(', '),
    });

    // Version 2 — Add web archives table
    this.version(2).stores({
      archives: [
        'id',
        'bookmarkId',
        'savedAt',
      ].join(', '),
    });

    // Version 3 — Add media blobs table (local file storage)
    this.version(3).stores({
      mediaBlobs: [
        'id',
        'bookmarkId',
        'mimeType',
        'createdAt',
      ].join(', '),
    });
  }
}

// Singleton database instance
export const db = new AuroraDB();
