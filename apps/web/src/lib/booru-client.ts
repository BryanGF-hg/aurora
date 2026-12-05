// ═══════════════════════════════════════════════════════════════
// Aurora — Booru client (talks to the sync server's /booru routes)
// Requires a configured sync server: the browser cannot call the
// rule34 API directly (CORS), so the server does the fetch.
// ═══════════════════════════════════════════════════════════════

export interface BooruPost {
  id: number;
  source: string;
  fileUrl: string;
  sampleUrl: string;
  previewUrl: string;
  tags: string[];
  rating: string;
  score: number;
  width: number;
  height: number;
}

function normalize(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

async function request<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' } });
  if (!res.ok) {
    throw new Error(`Booru ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  }
  return res.json() as Promise<T>;
}

/** Extract a rule34 post id from a post-page URL, or null. */
export function parseRule34Id(url: string): number | null {
  if (!/rule34\.xxx/i.test(url)) return null;
  const m = url.match(/[?&]id=(\d+)/);
  return m ? Number(m[1]) : null;
}

export function getPost(
  baseUrl: string,
  id: number,
  classify = true,
): Promise<{ post: BooruPost; tagTypes?: Record<string, string> }> {
  const qs = new URLSearchParams({ id: String(id), classify: classify ? '1' : '0' });
  return request(`${normalize(baseUrl)}/booru/post?${qs}`);
}

export function searchPosts(
  baseUrl: string,
  tags: string,
  limit = 20,
  pid = 0,
): Promise<{ posts: BooruPost[] }> {
  const qs = new URLSearchParams({ tags, limit: String(limit), pid: String(pid) });
  return request(`${normalize(baseUrl)}/booru/search?${qs}`);
}

export function getArtist(baseUrl: string, name: string): Promise<{ name: string; urls: string[] }> {
  const qs = new URLSearchParams({ name });
  return request(`${normalize(baseUrl)}/booru/artist?${qs}`);
}
