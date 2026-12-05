// ═══════════════════════════════════════════════════════════════
// Aurora — Preview resolution
// Local-first cover-image pipeline that works WITHOUT a server.
//
// Cascade (each step returns the first URL that works):
//   1) the stored coverUrl (tried live by the <img>)
//   2) server /metadata → og:image / twitter:image (when available)
//   3) Google high-res favicon (always returns an image)
//   4) a locally generated rich SVG thumbnail
//
// New in this version:
//   · resolveCoverLocal — works entirely without a sync server
//   · richThumb — produces a visually richer SVG with gradient,
//     domain text, and a subtle icon indicator
//   · probeImage — verifies a URL actually loads as an image
//   · fetchAllMissingCovers — batch operation for settings
// ═══════════════════════════════════════════════════════════════

// ── Favicon services ────────────────────────────────────────
/** Google's favicon service — almost always returns something. */
export function googleFavicon(domain: string, size = 128): string {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
}

/** DuckDuckGo icon service — alternative source, sometimes higher quality. */
export function duckduckgoIcon(domain: string): string {
  return `https://icons.duckduckgo.com/ip3/${domain}.ico`;
}

// ── SVG thumbnails ──────────────────────────────────────────

/** Hash a string to a number (for deterministic colors). */
function hashStr(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** Simple SVG thumbnail with domain initials (legacy compat). */
export function fallbackThumb(seed: string): string {
  const label = (seed || '?').replace(/^https?:\/\//, '').replace(/^www\./, '');
  const initials = (label.replace(/[^a-z0-9]/gi, '').slice(0, 2) || '?').toUpperCase();
  const hue = hashStr(label) % 360;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'>` +
    `<rect width='120' height='120' fill='hsl(${hue} 42% 22%)'/>` +
    `<text x='50%' y='54%' font-family='sans-serif' font-size='46' font-weight='600' ` +
    `fill='hsl(${hue} 70% 76%)' text-anchor='middle' dominant-baseline='middle'>${initials}</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** Rich SVG thumbnail with gradient background, initials, and domain label. */
export function richThumb(domain: string, title?: string): string {
  const clean = (domain || '?').replace(/^www\./, '');
  const seed = title || clean;
  const initials = (clean.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]/gi, '').slice(0, 2) || '?').toUpperCase();
  const h = hashStr(seed);
  const hue = h % 360;
  const hue2 = (hue + 40) % 360;

  // Truncated domain for display (max ~16 chars)
  const domainLabel = clean.length > 18 ? clean.slice(0, 16) + '…' : clean;

  const svg = [
    `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='160' viewBox='0 0 240 160'>`,
    `<defs>`,
    `<linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>`,
    `<stop offset='0%' stop-color='hsl(${hue} 50% 18%)'/>`,
    `<stop offset='100%' stop-color='hsl(${hue2} 45% 12%)'/>`,
    `</linearGradient>`,
    `</defs>`,
    `<rect width='240' height='160' rx='8' fill='url(#g)'/>`,
    // Subtle circle accent
    `<circle cx='200' cy='30' r='50' fill='hsl(${hue} 60% 25%)' opacity='0.3'/>`,
    // Large initials
    `<text x='120' y='72' font-family='system-ui,sans-serif' font-size='52' font-weight='700' `,
    `fill='hsl(${hue} 70% 78%)' text-anchor='middle' dominant-baseline='middle'>${initials}</text>`,
    // Domain label at bottom
    `<text x='120' y='130' font-family='system-ui,sans-serif' font-size='13' font-weight='400' `,
    `fill='hsl(${hue} 40% 55%)' text-anchor='middle' dominant-baseline='middle'>${domainLabel}</text>`,
    // Subtle top bar accent
    `<rect x='0' y='0' width='240' height='3' rx='1.5' fill='hsl(${hue} 65% 60%)' opacity='0.6'/>`,
    `</svg>`,
  ].join('');

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function isFallback(cover: string | undefined): boolean {
  return !!cover && cover.startsWith('data:image/svg');
}

export function isFaviconOnly(cover: string | undefined): boolean {
  return !!cover && (
    cover.includes('google.com/s2/favicons') ||
    cover.includes('icons.duckduckgo.com')
  );
}

/** Returns true if the cover is empty, a fallback SVG, or a bare favicon. */
export function needsBetterCover(cover: string | undefined): boolean {
  return !cover || cover === '' || isFallback(cover) || isFaviconOnly(cover);
}

// ── Image probing ───────────────────────────────────────────

/** Check if a URL actually loads as an image. Timeout in ms. */
export function probeImage(url: string, timeoutMs = 5000): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => { img.src = ''; resolve(false); }, timeoutMs);
    img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth > 1); };
    img.onerror = () => { clearTimeout(timer); resolve(false); };
    img.src = url;
  });
}

// ── Cover resolution ────────────────────────────────────────

/**
 * Resolve a cover image using all available sources.
 * Falls back gracefully: server → favicon → rich SVG.
 */
export async function resolveCover(opts: {
  url?: string;
  domain?: string;
  serverUrl?: string;
  title?: string;
}): Promise<string> {
  const { url, domain, serverUrl, title } = opts;

  // 1) Try server metadata (og:image) if available
  if (url && serverUrl) {
    try {
      const { fetchMetadata } = await import('./sync-client');
      const meta = await fetchMetadata(serverUrl, url);
      if (meta.image) return meta.image;
      if (meta.favicon) return meta.favicon;
    } catch {
      /* fall through */
    }
  }

  // 2) Google high-res favicon (always returns something for known domains)
  if (domain) {
    const favUrl = googleFavicon(domain, 128);
    // We trust Google's service to return at least a generic globe icon
    return favUrl;
  }

  // 3) Rich SVG thumbnail as terminal fallback
  return richThumb(domain || '', title || url || '?');
}

/**
 * Local-only cover resolution (no sync server needed).
 * Tries Google favicon first; if that's blocked, falls back to rich SVG.
 */
export async function resolveCoverLocal(opts: {
  url?: string;
  domain?: string;
  title?: string;
}): Promise<string> {
  const { domain, title, url } = opts;

  if (domain) {
    // Try Google favicon (almost always works)
    const favUrl = googleFavicon(domain, 128);
    const ok = await probeImage(favUrl, 3000);
    if (ok) return favUrl;

    // Try DuckDuckGo as backup
    const ddgUrl = duckduckgoIcon(domain);
    const ddgOk = await probeImage(ddgUrl, 3000);
    if (ddgOk) return ddgUrl;
  }

  // Terminal: rich SVG
  return richThumb(domain || '', title || url || '?');
}

// ── Batch operations ────────────────────────────────────────

export interface CoverScanResult {
  total: number;
  updated: number;
  failed: number;
}

/**
 * Scan all bookmarks and populate covers for those that are missing.
 * Works entirely locally (no server needed).
 * @param onProgress - called with (done, total) during the scan
 */
export async function fetchAllMissingCovers(
  onProgress?: (done: number, total: number) => void,
): Promise<CoverScanResult> {
  const { bookmarkRepository } = await import('@/database');
  const { useSettingsStore } = await import('@/stores/settings-store');
  const { settings } = useSettingsStore.getState();
  const serverUrl = settings.syncEnabled ? settings.syncServerUrl : undefined;

  const all = await bookmarkRepository.getAll();
  const missing = all.filter((b) => needsBetterCover(b.coverUrl));

  let updated = 0;
  let failed = 0;

  for (let i = 0; i < missing.length; i++) {
    const bm = missing[i];
    try {
      const cover = serverUrl
        ? await resolveCover({ url: bm.url, domain: bm.domain, serverUrl, title: bm.title })
        : await resolveCoverLocal({ url: bm.url, domain: bm.domain, title: bm.title });

      if (cover && cover !== bm.coverUrl) {
        await bookmarkRepository.update({ id: bm.id, coverUrl: cover });
        updated++;
      }
    } catch {
      failed++;
    }
    onProgress?.(i + 1, missing.length);
  }

  return { total: missing.length, updated, failed };
}
