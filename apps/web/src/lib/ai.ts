import type { Bookmark } from '@/types';

export interface AiMetadata {
  tags: string[];
  summary: string;
}

const OLLAMA_URL = import.meta.env.VITE_OLLAMA_URL ?? 'http://localhost:11434';

function localFallback(bookmark: Bookmark): AiMetadata {
  const words = `${bookmark.title} ${bookmark.domain} ${bookmark.description} ${bookmark.note}`
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúüñ]+/gi, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 4);
  return {
    tags: [...new Set(words)].slice(0, 4),
    summary: bookmark.description || bookmark.note || `${bookmark.title} · ${bookmark.domain}`,
  };
}

export async function generateAiMetadata(bookmark: Bookmark, model = 'llama3.2'): Promise<AiMetadata> {
  const fallback = localFallback(bookmark);
  try {
    const response = await fetch(`${OLLAMA_URL.replace(/\/$/, '')}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model, stream: false, format: 'json',
        prompt: [
          'Return only JSON: {"tags":["short tag"],"summary":"one concise sentence"}.',
          `Title: ${bookmark.title}`, `Domain: ${bookmark.domain}`,
          `Description: ${bookmark.description}`, `Note: ${bookmark.note}`,
          `Excerpt: ${bookmark.excerpt}`,
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
    const payload = await response.json() as { response?: string };
    const parsed = JSON.parse(payload.response ?? '{}') as Partial<AiMetadata>;
    return {
      tags: Array.isArray(parsed.tags) ? parsed.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 6) : fallback.tags,
      summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : fallback.summary,
    };
  } catch {
    return fallback;
  }
}
