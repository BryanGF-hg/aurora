// ═══════════════════════════════════════════════════════════════
// Aurora — Highlight Repository
// CRUD for text highlights linked to bookmarks
// ═══════════════════════════════════════════════════════════════

import type { Highlight } from '@/types';
import { DexieRepository } from './base-repository';
import { db } from '../db';

export class HighlightRepository extends DexieRepository<Highlight> {
  constructor() {
    super(db.highlights);
  }

  /** Get all highlights for a specific bookmark, sorted by order */
  async getByBookmark(bookmarkId: string): Promise<Highlight[]> {
    return db.highlights
      .where('[bookmarkId+sortOrder]')
      .between([bookmarkId, -Infinity], [bookmarkId, Infinity])
      .toArray();
  }

  /** Count highlights for a bookmark */
  async countByBookmark(bookmarkId: string): Promise<number> {
    return db.highlights
      .where('bookmarkId')
      .equals(bookmarkId)
      .count();
  }

  /** Delete all highlights for a bookmark (cascade) */
  async deleteByBookmark(bookmarkId: string): Promise<void> {
    await db.highlights
      .where('bookmarkId')
      .equals(bookmarkId)
      .delete();
  }

  /** Search highlights by text content */
  async search(query: string): Promise<Highlight[]> {
    const lower = query.toLowerCase();
    return db.highlights
      .filter((h) => h.text.toLowerCase().includes(lower) || h.note.toLowerCase().includes(lower))
      .toArray();
  }

  /** Export highlights as Markdown */
  exportMarkdown(highlights: Highlight[], bookmarkTitle: string): string {
    const lines: string[] = [`# Highlights — ${bookmarkTitle}`, ''];
    for (const h of highlights) {
      lines.push(`> ${h.text}`);
      if (h.note) lines.push(`> _${h.note}_`);
      lines.push('');
    }
    return lines.join('\n');
  }
}

export const highlightRepository = new HighlightRepository();
