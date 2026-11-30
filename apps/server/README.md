# Aurora — Sync Server

Optional, self-hosted sync relay for Aurora. The web app is fully
functional without it; turn on **Settings → Sync**, point it at this
server, and your bookmarks/collections/tags/highlights/archives sync
across devices with **last-write-wins** (newest `updatedAt` wins).

## Stack
Fastify 4 · better-sqlite3 · Drizzle ORM · TypeScript (tsx).

## Design
The server is a **schema-agnostic relay**: one `records` table holds
every entity as `(entity, id, updated_at, deleted, data-json)`. It has
no knowledge of Aurora's domain model, so the client can evolve its
entities without server migrations.

## Run
```bash
pnpm install
cp .env.example .env     # optional
pnpm --filter @aurora/server dev    # http://localhost:4319
```

## API
| Method | Path          | Purpose |
|--------|---------------|---------|
| GET    | `/health`     | Liveness check |
| GET    | `/sync/pull?since=<ms>&entities=bookmarks,tags` | Records changed after `since` |
| POST   | `/sync/push`  | Apply `{ changes: { <entity>: [records] } }` with LWW |
| POST   | `/capture`    | Create a bookmark from `{ url, title?, note? }` (browser extension) |

### Sync protocol
1. Client sends `GET /sync/pull?since=<lastSyncedAt>`; server returns all
   records with `updatedAt > since` (including tombstones: `deleted: true`).
2. Client merges them into IndexedDB, keeping whichever side has the
   larger `updatedAt`.
3. Client sends `POST /sync/push` with records it changed since the last
   sync. Server upserts each one unless it already holds a newer copy.
4. Both store the returned `serverTime` as the next `since`.

Deletions propagate as tombstones (`deleted: true`) once the client
tracks them; create/update sync works today.

## Notes
- Single-user / trusted-LAN by default. Add auth (a bearer token check in
  a Fastify `preHandler`) before exposing it publicly.
- Data lives in `AURORA_DB_PATH` (default `./aurora-sync.db`, WAL mode).
