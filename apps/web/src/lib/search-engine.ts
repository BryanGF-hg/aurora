// ═══════════════════════════════════════════════════════════════
// Aurora — Lightweight Search Engine
// In-memory inverted index with fuzzy matching (zero deps)
// ═══════════════════════════════════════════════════════════════

import type { Bookmark, SearchResult } from '@/types';

// ── Tokenizer ──────────────────────────────────────────────
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to',
  'for', 'of', 'with', 'by', 'is', 'it', 'this', 'that', 'are',
  'was', 'be', 'has', 'had', 'do', 'does', 'not', 'from', 'as',
  'de', 'la', 'el', 'en', 'los', 'las', 'un', 'una', 'del', 'al',
  'y', 'o', 'que', 'es', 'por', 'con', 'para', 'se', 'no', 'su',
]);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')  // strip diacritics
    .replace(/[^a-z0-9\s]/g, ' ')     // keep alphanumeric + space
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

// Simple suffix stemmer (handles common English + Spanish suffixes)
function stem(word: string): string {
  if (word.length <= 4) return word;
  return word
    .replace(/(ing|tion|ness|ment|able|ible|ous|ive|ful|less|ando|iendo|cion|mente|idad|oso|osa)$/, '')
    .replace(/(ed|er|es|ly|al|ar|ir)$/, '')
    || word;
}

// ── Levenshtein distance (for fuzzy matching) ──────────────
function levenshtein(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = [];
  for (let i = 0; i <= a.length; i++) matrix[i] = [i];
  for (let j = 0; j <= b.length; j++) matrix[0]![j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i]![j] = Math.min(
        matrix[i - 1]![j]! + 1,       // deletion
        matrix[i]![j - 1]! + 1,       // insertion
        matrix[i - 1]![j - 1]! + cost, // substitution
      );
    }
  }

  return matrix[a.length]![b.length]!;
}

// ── Inverted Index ─────────────────────────────────────────
interface IndexEntry {
  docId: string;
  field: string;
  frequency: number;
}

export interface InvertedIndex {
  terms: Map<string, IndexEntry[]>;
  docCount: number;
  lastBuilt: number;
}

// Field weight multipliers for scoring
const FIELD_WEIGHTS: Record<string, number> = {
  title: 3.0,
  domain: 2.5,
  description: 1.5,
  note: 1.2,
  excerpt: 1.0,
  ocrText: 0.8,
  tags: 2.0,
  siteName: 1.5,
  author: 1.3,
  url: 1.0,
};

export function buildIndex(bookmarks: Bookmark[]): InvertedIndex {
  const terms = new Map<string, IndexEntry[]>();

  for (const bm of bookmarks) {
    const fields: [string, string][] = [
      ['title', bm.title],
      ['domain', bm.domain],
      ['description', bm.description],
      ['note', bm.note],
      ['excerpt', bm.excerpt],
      ['ocrText', bm.ocrText],
      ['siteName', bm.siteName],
      ['author', bm.author],
      ['url', bm.url],
    ];

    // Index tag names (passed as comma-joined string from tagIds)
    // We'll resolve them in the store layer instead
    for (const [field, text] of fields) {
      if (!text) continue;
      const tokens = tokenize(text);
      const freq = new Map<string, number>();

      for (const token of tokens) {
        const stemmed = stem(token);
        freq.set(stemmed, (freq.get(stemmed) ?? 0) + 1);
      }

      for (const [term, count] of freq) {
        if (!terms.has(term)) terms.set(term, []);
        terms.get(term)!.push({
          docId: bm.id,
          field,
          frequency: count,
        });
      }
    }
  }

  return { terms, docCount: bookmarks.length, lastBuilt: Date.now() };
}

// ── Search function ────────────────────────────────────────
export function search(
  query: string,
  index: InvertedIndex,
  maxResults = 50,
  fuzzyThreshold = 2,
): SearchResult[] {
  if (!query.trim()) return [];

  const queryTokens = tokenize(query).map(stem);
  if (queryTokens.length === 0) return [];

  // Score accumulator per document
  const scores = new Map<string, { score: number; fields: Set<string>; highlights: string[] }>();

  for (const qToken of queryTokens) {
    // Exact matches
    const exactEntries = index.terms.get(qToken) ?? [];

    // Fuzzy matches (only for tokens >= 4 chars to avoid noise)
    const fuzzyEntries: IndexEntry[] = [];
    if (qToken.length >= 4) {
      for (const [term, entries] of index.terms) {
        if (term === qToken) continue;
        if (Math.abs(term.length - qToken.length) > fuzzyThreshold) continue;
        if (levenshtein(qToken, term) <= fuzzyThreshold) {
          fuzzyEntries.push(
            ...entries.map((e) => ({ ...e, frequency: e.frequency * 0.6 })),
          );
        }
      }
    }

    // Prefix matches (autocomplete feel)
    for (const [term, entries] of index.terms) {
      if (term !== qToken && term.startsWith(qToken) && qToken.length >= 2) {
        fuzzyEntries.push(
          ...entries.map((e) => ({ ...e, frequency: e.frequency * 0.8 })),
        );
      }
    }

    const allEntries = [...exactEntries, ...fuzzyEntries];

    // IDF for this term
    const docsWithTerm = new Set(allEntries.map((e) => e.docId)).size;
    const idf = docsWithTerm > 0
      ? Math.log(1 + index.docCount / docsWithTerm)
      : 0;

    for (const entry of allEntries) {
      const tf = 1 + Math.log(entry.frequency); // log-normalized TF
      const fieldWeight = FIELD_WEIGHTS[entry.field] ?? 1.0;
      const tfidf = tf * idf * fieldWeight;

      if (!scores.has(entry.docId)) {
        scores.set(entry.docId, { score: 0, fields: new Set(), highlights: [] });
      }
      const doc = scores.get(entry.docId)!;
      doc.score += tfidf;
      doc.fields.add(entry.field);
    }
  }

  // Sort by score, descending
  const results: SearchResult[] = [...scores.entries()]
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, maxResults)
    .map(([bookmarkId, { score, fields }]) => ({
      bookmarkId,
      score,
      matchedFields: [...fields],
      highlights: [], // populated at the UI level
    }));

  return results;
}

// ── Highlight helper ───────────────────────────────────────
export function highlightMatches(text: string, query: string): string {
  if (!text || !query) return text;
  const tokens = tokenize(query);
  if (tokens.length === 0) return text;

  const pattern = tokens
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');

  return text.replace(
    new RegExp(`(${pattern})`, 'gi'),
    '**$1**',
  );
}
