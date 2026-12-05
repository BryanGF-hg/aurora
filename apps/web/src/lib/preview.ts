// ═══════════════════════════════════════════════════════════════
// Aurora — Preview resolution (reverse-engineered from raindrop's
// server-render approach). Browsers can't screenshot cross-origin
// pages, so the fallback cascade is:
//   1) the stored coverUrl (tried live by the <img>)
//   2) server /metadata → og:image / twitter:image / favicon
//   3) favicon service (always an image)
//   4) a locally generated SVG thumbnail (domain initials)
// Step 4 is terminal so a blocked origin never loops.
// ═══════════════════════════════════════════════════════════════

/** Deterministic SVG data-URI thumbnail from a seed (domain or title). */
export function fallbackThumb(seed: string): string {
  const label = (seed || '?').replace(/^https?:\/\//, '').replace(/^www\./, '');
  const initials = (label.replace(/[^a-z0-9]/gi, '').slice(0, 2) || '?').toUpperCase();
  let h = 0;
  for (const ch of label) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'>` +
    `<rect width='120' height='120' fill='hsl(${hue} 42% 22%)'/>` +
    `<text x='50%' y='54%' font-family='sans-serif' font-size='46' font-weight='600' ` +
    `fill='hsl(${hue} 70% 76%)' text-anchor='middle' dominant-baseline='middle'>${initials}</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function isFallback(cover: string | undefined): boolean {
  return !!cover && cover.startsWith('data:image/svg');
}

/** Resolve a fresh cover via the cascade (steps 2–4). Never throws. */
export async function resolveCover(opts: {
  url?: string;
  domain?: string;
  serverUrl?: string;
}): Promise<string> {
  const { url, domain, serverUrl } = opts;

  if (url && serverUrl) {
    try {
      const { fetchMetadata } = await import('./sync-client');
      const meta = await fetchMetadata(serverUrl, url);
      if (meta.image) return meta.image;
      if (meta.favicon) return meta.favicon;
    } catch {
      /* fall through to favicon / svg */
    }
  }
  if (domain) return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  return fallbackThumb(domain || url || '?');
}
