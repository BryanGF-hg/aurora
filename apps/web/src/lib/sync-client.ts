// ═══════════════════════════════════════════════════════════════
// Aurora — Sync client (talks to the optional self-hosted server)
// ═══════════════════════════════════════════════════════════════

export const SYNC_ENTITIES = ['bookmarks', 'collections', 'tags', 'highlights', 'archives'] as const;
export type SyncEntity = (typeof SYNC_ENTITIES)[number];

export interface WireRecord {
  id: string;
  updatedAt: number;
  deleted?: boolean;
  [k: string]: unknown;
}
export type ChangeSet = Partial<Record<SyncEntity, WireRecord[]>>;

export interface PullResponse {
  serverTime: number;
  changes: ChangeSet;
}
export interface PushResponse {
  serverTime: number;
  applied: number;
  skipped: number;
}

function normalize(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    throw new Error(`Sync server ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  }
  return res.json() as Promise<T>;
}

export async function checkHealth(baseUrl: string): Promise<boolean> {
  try {
    const r = await request<{ ok: boolean }>(`${normalize(baseUrl)}/health`);
    return r.ok === true;
  } catch {
    return false;
  }
}

export function pull(baseUrl: string, since: number, entities = SYNC_ENTITIES): Promise<PullResponse> {
  const qs = new URLSearchParams({ since: String(since), entities: entities.join(',') });
  return request<PullResponse>(`${normalize(baseUrl)}/sync/pull?${qs}`);
}

export function push(baseUrl: string, changes: ChangeSet): Promise<PushResponse> {
  return request<PushResponse>(`${normalize(baseUrl)}/sync/push`, {
    method: 'POST',
    body: JSON.stringify({ changes }),
  });
}

export function capture(
  baseUrl: string,
  payload: { url?: string; title?: string; note?: string },
): Promise<{ bookmark: WireRecord }> {
  return request(`${normalize(baseUrl)}/capture`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface PageMetadata {
  title?: string;
  description?: string;
  image?: string;
  favicon?: string;
}

/** Fetch a page's preview metadata (og:image, title, description) via the
 *  server, which can read cross-origin pages the browser cannot. */
export function fetchMetadata(baseUrl: string, url: string): Promise<PageMetadata> {
  const qs = new URLSearchParams({ url });
  return request<PageMetadata>(`${normalize(baseUrl)}/metadata?${qs}`);
}
