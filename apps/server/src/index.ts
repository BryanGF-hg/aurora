// ═══════════════════════════════════════════════════════════════
// Aurora sync server — Fastify bootstrap + routes
// Optional, self-hosted. The web app works fully without it; when the
// user turns Sync on and points at this server, it relays records
// between their devices with last-write-wins.
// ═══════════════════════════════════════════════════════════════

import Fastify from 'fastify';
import cors from '@fastify/cors';
import {
  ENTITIES,
  isEntity,
  pullChanges,
  pushChanges,
  type ChangeSet,
  type Entity,
  type WireRecord,
} from './lib/sync-engine';
import { db, records } from './db/client';
import { fetchPost, searchPosts, classifyTags, fetchArtistLinks } from './lib/booru';

const PORT = Number(process.env.PORT ?? 4319);
const HOST = process.env.HOST ?? '0.0.0.0';

const app = Fastify({ logger: true });

// Local-first clients run on arbitrary origins (file://, localhost:5173,
// a LAN IP). Allow all by default; lock this down with AURORA_ORIGIN.
await app.register(cors, {
  origin: process.env.AURORA_ORIGIN ?? true,
});

app.get('/health', async () => ({ ok: true, service: 'aurora-sync', time: Date.now() }));

// ── Metadata: fetch a page's preview image/title (no browser CORS) ──
app.get<{ Querystring: { url?: string } }>('/metadata', async (req, reply) => {
  const target = req.query.url;
  if (!target || !/^https?:\/\//i.test(target)) {
    return reply.code(400).send({ error: 'Valid http(s) url required' });
  }
  try {
    const res = await fetch(target, {
      headers: { 'User-Agent': 'AuroraBot/0.1 (+bookmark preview)' },
      signal: AbortSignal.timeout(8000),
    });
    const html = await res.text();
    const pick = (re: RegExp) => html.match(re)?.[1]?.trim();
    const meta = (prop: string) =>
      pick(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i')) ||
      pick(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i'));

    const origin = new URL(target).origin;
    const resolve = (u?: string) => (u ? new URL(u, origin).href : undefined);

    return {
      title: meta('og:title') || pick(/<title[^>]*>([^<]+)<\/title>/i),
      description: meta('og:description') || meta('description'),
      image: resolve(meta('og:image') || meta('twitter:image')),
      favicon: resolve('/favicon.ico'),
    };
  } catch (err) {
    return reply.code(502).send({ error: err instanceof Error ? err.message : 'Fetch failed' });
  }
});

// ── Pull: everything changed since `since` ───────────────────
app.get<{ Querystring: { since?: string; entities?: string } }>('/sync/pull', async (req) => {
  const since = Number(req.query.since ?? 0) || 0;
  const requested = (req.query.entities?.split(',').filter(Boolean) ?? ENTITIES).filter(isEntity);
  const entities = (requested.length ? requested : ENTITIES) as Entity[];
  const changes = pullChanges(since, entities);
  return { serverTime: Date.now(), changes };
});

// ── Push: apply a client changeset (last-write-wins) ─────────
app.post<{ Body: { changes?: ChangeSet } }>('/sync/push', async (req, reply) => {
  const changes = req.body?.changes;
  if (!changes || typeof changes !== 'object') {
    return reply.code(400).send({ error: 'Body must be { changes: { <entity>: [...] } }' });
  }
  const result = pushChanges(changes);
  return { serverTime: Date.now(), ...result };
});

// ── Booru import (rule34 via server; avoids browser CORS) ────
app.get<{ Querystring: { id?: string; classify?: string } }>('/booru/post', async (req, reply) => {
  const id = Number(req.query.id);
  if (!Number.isFinite(id)) return reply.code(400).send({ error: 'numeric id required' });
  try {
    const post = await fetchPost(id);
    if (!post) return reply.code(404).send({ error: 'post not found' });
    const tagTypes = req.query.classify === '0' ? undefined : await classifyTags(post.tags);
    return { post, tagTypes };
  } catch (err) {
    return reply.code(502).send({ error: err instanceof Error ? err.message : 'booru fetch failed' });
  }
});

app.get<{ Querystring: { tags?: string; limit?: string; pid?: string } }>('/booru/search', async (req, reply) => {
  const tags = req.query.tags?.trim();
  if (!tags) return reply.code(400).send({ error: 'tags required' });
  try {
    const posts = await searchPosts(tags, Number(req.query.limit ?? 20), Number(req.query.pid ?? 0));
    return { posts };
  } catch (err) {
    return reply.code(502).send({ error: err instanceof Error ? err.message : 'booru search failed' });
  }
});

app.get<{ Querystring: { name?: string } }>('/booru/artist', async (req, reply) => {
  const name = req.query.name?.trim();
  if (!name) return reply.code(400).send({ error: 'name required' });
  return fetchArtistLinks(name);
});

// ── Capture: create a bookmark server-side (browser extension) ─
app.post<{ Body: { url?: string; title?: string; note?: string } }>('/capture', async (req, reply) => {
  const { url, title, note } = req.body ?? {};
  if (!url && !note) return reply.code(400).send({ error: 'url or note required' });

  let domain = '';
  try {
    domain = url ? new URL(url).hostname.replace(/^www\./, '') : '';
  } catch {
    /* leave domain empty for non-URL captures */
  }

  const now = Date.now();
  const bookmark: WireRecord = {
    id: crypto.randomUUID(),
    type: note && !url ? 'note' : 'link',
    title: title || domain || 'Untitled',
    url: url ?? '',
    domain,
    note: note ?? '',
    status: 'active',
    collectionId: null,
    tagIds: [],
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
    deleted: false,
  };

  db.insert(records)
    .values({ entity: 'bookmarks', id: bookmark.id, updatedAt: now, deleted: 0, data: JSON.stringify(bookmark) })
    .run();

  return reply.code(201).send({ bookmark });
});

app
  .listen({ port: PORT, host: HOST })
  .then(() => app.log.info(`Aurora sync server on http://${HOST}:${PORT}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
