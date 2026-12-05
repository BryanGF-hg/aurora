// ═══════════════════════════════════════════════════════════════
// Aurora sync server — booru importer (rule34.xxx, Gelbooru-style API)
// Runs server-side so the browser's CORS restrictions don't apply.
// Content filtering (by rating / tags) is the caller's responsibility.
// ═══════════════════════════════════════════════════════════════

const RULE34_API = 'https://api.rule34.xxx/index.php';
const DANBOORU_API = 'https://danbooru.donmai.us';
const UA = 'AuroraBot/0.1 (+personal bookmark manager)';

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export interface BooruPost {
  id: number;
  source: string;        // human post page
  fileUrl: string;       // full-res media
  sampleUrl: string;     // medium preview
  previewUrl: string;    // thumbnail
  tags: string[];
  rating: string;        // safe | questionable | explicit
  score: number;
  width: number;
  height: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function normalize(p: any): BooruPost {
  return {
    id: Number(p.id),
    source: `https://rule34.xxx/index.php?page=post&s=view&id=${p.id}`,
    fileUrl: p.file_url ?? '',
    sampleUrl: p.sample_url || p.file_url || '',
    previewUrl: p.preview_url ?? '',
    tags: String(p.tags ?? '').split(/\s+/).filter(Boolean),
    rating: p.rating ?? 'explicit',
    score: Number(p.score ?? 0),
    width: Number(p.width ?? 0),
    height: Number(p.height ?? 0),
  };
}

export async function fetchPost(id: number): Promise<BooruPost | null> {
  const data = await getJson<any[]>(`${RULE34_API}?page=dapi&s=post&q=index&json=1&id=${id}`);
  return Array.isArray(data) && data[0] ? normalize(data[0]) : null;
}

export async function searchPosts(tags: string, limit = 20, pid = 0): Promise<BooruPost[]> {
  const qs = new URLSearchParams({
    page: 'dapi', s: 'post', q: 'index', json: '1',
    tags, limit: String(Math.min(limit, 100)), pid: String(pid),
  });
  const data = await getJson<any[]>(`${RULE34_API}?${qs}`);
  return Array.isArray(data) ? data.map(normalize) : [];
}

// rule34 tag "type": 0 general, 1 artist, 3 copyright, 4 character, 5 metadata
const TAG_TYPE: Record<number, string> = {
  0: 'general', 1: 'artist', 3: 'copyright', 4: 'character', 5: 'metadata', 6: 'deprecated',
};

/** Classify a post's tags (artist / character / copyright / general).
 *  Capped + concurrency-limited because rule34 types one tag per request. */
export async function classifyTags(tags: string[], cap = 50): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const slice = tags.slice(0, cap);
  const CONCURRENCY = 6;
  for (let i = 0; i < slice.length; i += CONCURRENCY) {
    const batch = slice.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (name) => {
        try {
          const d = await getJson<any[]>(`${RULE34_API}?page=dapi&s=tag&q=index&json=1&name=${encodeURIComponent(name)}`);
          out[name] = TAG_TYPE[Number(d?.[0]?.type)] ?? 'general';
        } catch {
          out[name] = 'general';
        }
      }),
    );
  }
  return out;
}

export interface ArtistInfo {
  name: string;
  urls: string[];
}

/** Artist social/profile links. rule34 does NOT expose these, so we resolve
 *  the artist tag against Danbooru, which keeps an artist-URL database. */
export async function fetchArtistLinks(name: string): Promise<ArtistInfo> {
  try {
    const d = await getJson<any[]>(`${DANBOORU_API}/artists.json?search[name]=${encodeURIComponent(name)}&only=name,urls`);
    const artist = d?.[0];
    const raw = Array.isArray(artist?.urls) ? artist.urls : [];
    const urls = raw
      .map((u: any) => (typeof u === 'string' ? u : u?.url))
      .filter((u: unknown): u is string => typeof u === 'string' && u.length > 0);
    return { name, urls };
  } catch {
    return { name, urls: [] };
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
