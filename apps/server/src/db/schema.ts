// ═══════════════════════════════════════════════════════════════
// Aurora sync server — Drizzle schema
// A single schema-agnostic relay table. The server never needs to
// understand Aurora's entity shapes: each row is one record of some
// entity, stored as a JSON blob plus the columns the sync protocol
// needs (updatedAt for last-write-wins, deleted for tombstones).
// ═══════════════════════════════════════════════════════════════

import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core';

export const records = sqliteTable(
  'records',
  {
    /** Entity bucket: 'bookmarks' | 'collections' | 'tags' | 'highlights' | 'archives' */
    entity: text('entity').notNull(),
    /** The record's own id (matches the client's Dexie id) */
    id: text('id').notNull(),
    /** Last-write-wins clock, Unix ms */
    updatedAt: integer('updated_at').notNull(),
    /** Soft-delete tombstone (0 = live, 1 = deleted) */
    deleted: integer('deleted').notNull().default(0),
    /** Full record payload as JSON */
    data: text('data').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.entity, t.id] }),
    byUpdated: index('idx_records_entity_updated').on(t.entity, t.updatedAt),
  }),
);

export type RecordRow = typeof records.$inferSelect;
