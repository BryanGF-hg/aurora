// ═══════════════════════════════════════════════════════════════
// Aurora sync server — database client (better-sqlite3 + Drizzle)
// ═══════════════════════════════════════════════════════════════

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { records } from './schema';

const DB_PATH = process.env.AURORA_DB_PATH ?? './aurora-sync.db';

const sqlite = new Database(DB_PATH);
sqlite.pragma('journal_mode = WAL');

// The schema is tiny, so we create the table on boot instead of shipping
// a migration step. drizzle-kit push is still available for schema changes.
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS records (
    entity     TEXT NOT NULL,
    id         TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted    INTEGER NOT NULL DEFAULT 0,
    data       TEXT NOT NULL,
    PRIMARY KEY (entity, id)
  );
  CREATE INDEX IF NOT EXISTS idx_records_entity_updated ON records (entity, updated_at);
`);

export const db = drizzle(sqlite, { schema: { records } });
export { records };
