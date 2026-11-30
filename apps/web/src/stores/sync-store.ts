// ═══════════════════════════════════════════════════════════════
// Aurora — Sync Store (Zustand)
// Orchestrates pull → merge → push against the optional self-hosted
// server. Merge is last-write-wins by `updatedAt`. Sync is opt-in and
// never required: the app is fully usable offline.
// ═══════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { db } from '@/database';
import {
  pull,
  push,
  checkHealth,
  SYNC_ENTITIES,
  type SyncEntity,
  type ChangeSet,
  type WireRecord,
} from '@/lib/sync-client';
import { useSettingsStore } from './settings-store';
import { useBookmarkStore } from './bookmark-store';
import { useCollectionStore } from './collection-store';
import { useTagStore } from './tag-store';

const LAST_SYNCED_KEY = 'aurora-last-synced';

function loadLastSynced(): number {
  try {
    return Number(localStorage.getItem(LAST_SYNCED_KEY)) || 0;
  } catch {
    return 0;
  }
}
function saveLastSynced(ts: number): void {
  try {
    localStorage.setItem(LAST_SYNCED_KEY, String(ts));
  } catch {
    /* ignore */
  }
}

type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error';

interface SyncState {
  status: SyncStatus;
  lastSyncedAt: number;
  lastError: string | null;
  lastResult: { pulled: number; pushed: number } | null;
  syncNow: () => Promise<void>;
}

/** Merge pulled records into Dexie with last-write-wins. */
async function mergeIntoDb(changes: ChangeSet): Promise<number> {
  let pulled = 0;
  for (const entity of Object.keys(changes) as SyncEntity[]) {
    const table = db.table(entity);
    for (const incoming of changes[entity] ?? []) {
      const { deleted, ...rec } = incoming as WireRecord;
      const local = await table.get(rec.id);
      if (deleted) {
        if (local) {
          await table.delete(rec.id);
          pulled++;
        }
        continue;
      }
      if (!local || incoming.updatedAt >= (local as { updatedAt: number }).updatedAt) {
        await table.put(rec);
        pulled++;
      }
    }
  }
  return pulled;
}

/** Collect local records changed strictly after `since`. */
async function collectLocalChanges(since: number): Promise<{ changes: ChangeSet; count: number }> {
  const changes: ChangeSet = {};
  let count = 0;
  for (const entity of SYNC_ENTITIES) {
    const rows = (await db
      .table(entity)
      .filter((r: { updatedAt?: number }) => (r.updatedAt ?? 0) > since)
      .toArray()) as WireRecord[];
    if (rows.length) {
      changes[entity] = rows;
      count += rows.length;
    }
  }
  return { changes, count };
}

export const useSyncStore = create<SyncState>((set, get) => ({
  status: 'idle',
  lastSyncedAt: loadLastSynced(),
  lastError: null,
  lastResult: null,

  syncNow: async () => {
    const { settings } = useSettingsStore.getState();
    const baseUrl = settings.syncServerUrl?.trim();
    if (!settings.syncEnabled || !baseUrl) {
      set({ status: 'error', lastError: 'Sync is disabled or no server URL is set.' });
      return;
    }
    if (get().status === 'syncing') return;

    set({ status: 'syncing', lastError: null });
    try {
      if (!(await checkHealth(baseUrl))) {
        throw new Error('Server unreachable. Check the URL and that it is running.');
      }

      const since = get().lastSyncedAt;

      // 1) Pull remote changes and merge (LWW)
      const pullRes = await pull(baseUrl, since);
      const pulled = await mergeIntoDb(pullRes.changes);

      // 2) Push local changes since last sync
      const { changes, count } = await collectLocalChanges(since);
      let pushed = 0;
      let serverTime = pullRes.serverTime;
      if (count > 0) {
        const pushRes = await push(baseUrl, changes);
        pushed = pushRes.applied;
        serverTime = pushRes.serverTime;
      }

      // 3) Advance the watermark and refresh the UI stores
      saveLastSynced(serverTime);
      await Promise.all([
        useBookmarkStore.getState().loadBookmarks(),
        useCollectionStore.getState().loadCollections(),
        useTagStore.getState().loadTags(),
      ]);

      set({
        status: 'ok',
        lastSyncedAt: serverTime,
        lastResult: { pulled, pushed },
        lastError: null,
      });
    } catch (err) {
      set({
        status: 'error',
        lastError: err instanceof Error ? err.message : 'Sync failed.',
      });
    }
  },
}));
