// ═══════════════════════════════════════════════════════════════
// Aurora sync server — last-write-wins merge engine
// ═══════════════════════════════════════════════════════════════

import { and, eq, gt, inArray } from 'drizzle-orm';
import { db, records } from '../db/client';

export const ENTITIES = ['bookmarks', 'collections', 'tags', 'highlights', 'archives'] as const;
export type Entity = (typeof ENTITIES)[number];

export function isEntity(x: string): x is Entity {
  return (ENTITIES as readonly string[]).includes(x);
}

/** A record as it travels over the wire: the full client object, which
 *  always carries at least { id, updatedAt } and may carry { deleted }. */
export interface WireRecord {
  id: string;
  updatedAt: number;
  deleted?: boolean;
  [k: string]: unknown;
}

export type ChangeSet = Partial<Record<Entity, WireRecord[]>>;

/** Pull every record of the requested entities changed strictly after `since`. */
export function pullChanges(since: number, entities: Entity[]): ChangeSet {
  const out: ChangeSet = {};
  for (const entity of entities) {
    const rows = db
      .select()
      .from(records)
      .where(and(eq(records.entity, entity), gt(records.updatedAt, since)))
      .all();
    out[entity] = rows.map((r) => ({
      ...(JSON.parse(r.data) as Record<string, unknown>),
      id: r.id,
      updatedAt: r.updatedAt,
      deleted: r.deleted === 1,
    })) as WireRecord[];
  }
  return out;
}

export interface PushResult {
  applied: number;
  skipped: number;
}

/** Apply a changeset with last-write-wins (by updatedAt). */
export function pushChanges(changes: ChangeSet): PushResult {
  let applied = 0;
  let skipped = 0;

  for (const entity of Object.keys(changes) as Entity[]) {
    if (!isEntity(entity)) continue;
    const incoming = changes[entity] ?? [];
    if (incoming.length === 0) continue;

    const ids = incoming.map((r) => r.id);
    const existing = db
      .select({ id: records.id, updatedAt: records.updatedAt })
      .from(records)
      .where(and(eq(records.entity, entity), inArray(records.id, ids)))
      .all();
    const existingClock = new Map(existing.map((e) => [e.id, e.updatedAt]));

    const tx = db.transaction((rows: WireRecord[]) => {
      for (const rec of rows) {
        const prev = existingClock.get(rec.id);
        if (prev != null && prev > rec.updatedAt) {
          skipped++;
          continue;
        }
        db.insert(records)
          .values({
            entity,
            id: rec.id,
            updatedAt: rec.updatedAt,
            deleted: rec.deleted ? 1 : 0,
            data: JSON.stringify(rec),
          })
          .onConflictDoUpdate({
            target: [records.entity, records.id],
            set: {
              updatedAt: rec.updatedAt,
              deleted: rec.deleted ? 1 : 0,
              data: JSON.stringify(rec),
            },
          })
          .run();
        applied++;
      }
    });
    tx(incoming);
  }

  return { applied, skipped };
}
