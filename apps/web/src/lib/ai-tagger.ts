// ═══════════════════════════════════════════════════════════════
// Aurora — AI Tagger Engine
// Bulk auto-tag bookmarks using local Ollama or keyword fallback
// ═══════════════════════════════════════════════════════════════

import type { Bookmark, AiTagResult, AiTaggingProgress } from '@/types';

// ── Keyword-based fallback tagger ──────────────────────────────
// Runs entirely offline — extracts tags from title + domain + URL

const DOMAIN_TAG_MAP: Record<string, string[]> = {
  'github.com': ['development', 'code', 'open-source'],
  'stackoverflow.com': ['development', 'programming', 'q&a'],
  'youtube.com': ['video', 'media'],
  'twitter.com': ['social-media'],
  'x.com': ['social-media'],
  'reddit.com': ['community', 'forum'],
  'medium.com': ['article', 'blog'],
  'dev.to': ['development', 'blog'],
  'arxiv.org': ['research', 'academic', 'paper'],
  'wikipedia.org': ['reference', 'wiki'],
  'figma.com': ['design', 'ui'],
  'dribbble.com': ['design', 'inspiration'],
  'behance.net': ['design', 'portfolio'],
  'codepen.io': ['development', 'frontend', 'demo'],
  'npmjs.com': ['development', 'javascript', 'package'],
  'pypi.org': ['development', 'python', 'package'],
  'docs.google.com': ['document', 'google'],
  'notion.so': ['notes', 'productivity'],
  'pixiv.net': ['art', 'illustration'],
  'artstation.com': ['art', '3d'],
  'twitch.tv': ['streaming', 'gaming'],
  'steam': ['gaming'],
  'itch.io': ['gaming', 'indie'],
  'unsplash.com': ['photography', 'stock-images'],
  'pexels.com': ['photography', 'stock-images'],
};

const KEYWORD_TAG_MAP: Record<string, string[]> = {
  // Tech
  react: ['react', 'frontend'],
  vue: ['vue', 'frontend'],
  angular: ['angular', 'frontend'],
  svelte: ['svelte', 'frontend'],
  nextjs: ['nextjs', 'react', 'fullstack'],
  'next.js': ['nextjs', 'react', 'fullstack'],
  typescript: ['typescript', 'development'],
  javascript: ['javascript', 'development'],
  python: ['python', 'development'],
  rust: ['rust', 'development'],
  golang: ['go', 'development'],
  docker: ['docker', 'devops'],
  kubernetes: ['kubernetes', 'devops'],
  api: ['api', 'development'],
  css: ['css', 'frontend'],
  tailwind: ['tailwind', 'css', 'frontend'],
  database: ['database', 'backend'],
  machine: ['machine-learning', 'ai'],
  'deep learning': ['deep-learning', 'ai'],
  neural: ['neural-network', 'ai'],
  tutorial: ['tutorial', 'learning'],
  documentation: ['documentation', 'reference'],
  // Design
  figma: ['figma', 'design'],
  'ui design': ['ui-design', 'design'],
  'ux design': ['ux-design', 'design'],
  typography: ['typography', 'design'],
  color: ['color-theory', 'design'],
  // Art & media
  anime: ['anime'],
  manga: ['manga'],
  illustration: ['illustration', 'art'],
  vocaloid: ['vocaloid', 'music'],
  miku: ['vocaloid', 'hatsune-miku'],
  music: ['music'],
  photography: ['photography'],
  // Generic
  news: ['news'],
  recipe: ['recipe', 'food'],
  travel: ['travel'],
  finance: ['finance'],
  health: ['health'],
  science: ['science'],
  gaming: ['gaming'],
  tool: ['tool', 'utility'],
};

/** Extract tags from bookmark content using keyword matching. */
function keywordTag(bookmark: Bookmark): string[] {
  const tags = new Set<string>();
  const text = `${bookmark.title} ${bookmark.url} ${bookmark.description} ${bookmark.excerpt}`.toLowerCase();

  // Domain-based tags
  for (const [domain, domainTags] of Object.entries(DOMAIN_TAG_MAP)) {
    if (bookmark.domain.includes(domain) || bookmark.url.includes(domain)) {
      domainTags.forEach((t) => tags.add(t));
    }
  }

  // Keyword-based tags
  for (const [keyword, kwTags] of Object.entries(KEYWORD_TAG_MAP)) {
    if (text.includes(keyword.toLowerCase())) {
      kwTags.forEach((t) => tags.add(t));
    }
  }

  // If type is image/video, add type tag
  if (bookmark.type === 'image') tags.add('image');
  if (bookmark.type === 'video') tags.add('video');
  if (bookmark.type === 'pdf') tags.add('document');
  if (bookmark.type === 'note') tags.add('note');

  return Array.from(tags).slice(0, 8); // Cap at 8 tags per bookmark
}

// ── Ollama integration ─────────────────────────────────────────

interface OllamaResponse {
  response: string;
}

async function ollamaTag(
  bookmark: Bookmark,
  model: string,
  serverUrl = 'http://localhost:11434',
): Promise<string[]> {
  const prompt = `You are a bookmark tagger. Given a bookmark, suggest 3-6 short, lowercase, hyphenated tags.

Title: ${bookmark.title}
URL: ${bookmark.url}
Domain: ${bookmark.domain}
Description: ${bookmark.description || '(none)'}
Type: ${bookmark.type}

Respond ONLY with a JSON array of tag strings, e.g. ["web-dev", "react", "tutorial"]. No explanations.`;

  const res = await fetch(`${serverUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
      options: { temperature: 0.3, num_predict: 100 },
    }),
  });

  if (!res.ok) throw new Error(`Ollama error: ${res.status}`);

  const data = (await res.json()) as OllamaResponse;
  // Parse the JSON array from response text
  const match = data.response.match(/\[[\s\S]*?\]/);
  if (!match) return keywordTag(bookmark); // Fallback

  try {
    const parsed = JSON.parse(match[0]) as string[];
    return parsed
      .filter((t): t is string => typeof t === 'string')
      .map((t) => t.toLowerCase().trim().replace(/\s+/g, '-'))
      .slice(0, 8);
  } catch {
    return keywordTag(bookmark); // Fallback on parse error
  }
}

/** Check if Ollama server is reachable. */
export async function checkOllamaConnection(serverUrl = 'http://localhost:11434'): Promise<boolean> {
  try {
    const res = await fetch(`${serverUrl}/api/tags`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

/** List available Ollama models. */
export async function listOllamaModels(serverUrl = 'http://localhost:11434'): Promise<string[]> {
  try {
    const res = await fetch(`${serverUrl}/api/tags`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = (await res.json()) as { models: Array<{ name: string }> };
    return data.models?.map((m) => m.name) ?? [];
  } catch {
    return [];
  }
}

// ── Bulk tagger ─────────────────────────────────────────────────

export type TagMode = 'ollama' | 'keyword';

export interface BulkTagOptions {
  mode: TagMode;
  model?: string;
  serverUrl?: string;
  chunkSize?: number;
  onProgress?: (progress: AiTaggingProgress) => void;
  signal?: AbortSignal;
}

/**
 * Tag an array of bookmarks in bulk.
 * Returns an AiTagResult[] — one per bookmark.
 * Uses chunked processing with yield-to-UI between chunks.
 */
export async function bulkTagBookmarks(
  bookmarks: Bookmark[],
  opts: BulkTagOptions,
): Promise<AiTagResult[]> {
  const {
    mode,
    model = 'llama3.2',
    serverUrl = 'http://localhost:11434',
    chunkSize = 20,
    onProgress,
    signal,
  } = opts;

  const results: AiTagResult[] = [];
  const total = bookmarks.length;
  let processed = 0;
  let succeeded = 0;
  let failed = 0;

  for (let i = 0; i < total; i += chunkSize) {
    if (signal?.aborted) break;

    const chunk = bookmarks.slice(i, i + chunkSize);

    for (const bm of chunk) {
      if (signal?.aborted) break;

      try {
        onProgress?.({
          total,
          processed,
          succeeded,
          failed,
          isRunning: true,
          currentBookmarkTitle: bm.title.slice(0, 60),
        });

        let suggestedTags: string[];
        if (mode === 'ollama') {
          suggestedTags = await ollamaTag(bm, model, serverUrl);
        } else {
          suggestedTags = keywordTag(bm);
        }

        results.push({
          bookmarkId: bm.id,
          suggestedTags,
          confidence: mode === 'ollama' ? 0.8 : 0.5,
          status: 'done',
          reviewedAt: null,
        });
        succeeded++;
      } catch {
        results.push({
          bookmarkId: bm.id,
          suggestedTags: keywordTag(bm), // Fallback
          confidence: 0.3,
          status: 'failed',
          reviewedAt: null,
        });
        failed++;
      }

      processed++;
    }

    // Yield to UI between chunks
    await new Promise((r) => setTimeout(r, 0));
  }

  onProgress?.({
    total,
    processed,
    succeeded,
    failed,
    isRunning: false,
    currentBookmarkTitle: '',
  });

  return results;
}
