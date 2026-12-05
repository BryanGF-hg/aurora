// ═══════════════════════════════════════════════════════════════
// Aurora — Seed Data
// Sample data for first-run experience
// Completely separated from production logic
// ═══════════════════════════════════════════════════════════════

import { db } from './db';
import type { Bookmark, Collection, Tag, Highlight } from '@/types';

// ── Deterministic IDs for relationships ──────────────────────
const IDS = {
  // Collections
  COL_DEV: 'col-development',
  COL_DESIGN: 'col-design',
  COL_READING: 'col-reading',
  COL_MUSIC: 'col-music',
  COL_REACT: 'col-react',
  COL_TS: 'col-typescript',
  COL_TOOLS: 'col-devtools',

  // Tags
  TAG_REACT: 'tag-react',
  TAG_TS: 'tag-typescript',
  TAG_CSS: 'tag-css',
  TAG_DESIGN: 'tag-design',
  TAG_AI: 'tag-ai',
  TAG_TOOLS: 'tag-tools',
  TAG_DOCS: 'tag-docs',
  TAG_WEB: 'tag-web',
  TAG_STATE: 'tag-state',
  TAG_BUILD: 'tag-build',
  TAG_MUSIC: 'tag-music',
  TAG_READING: 'tag-reading',
};

const now = Date.now();
const day = 86_400_000;

// ── Tags ─────────────────────────────────────────────────────
const seedTags: Tag[] = [
  { id: IDS.TAG_REACT, name: 'react', color: '#61DAFB', groupId: null, usageCount: 5, createdAt: now - 30 * day, updatedAt: now - 30 * day },
  { id: IDS.TAG_TS, name: 'typescript', color: '#3178C6', groupId: null, usageCount: 4, createdAt: now - 30 * day, updatedAt: now - 30 * day },
  { id: IDS.TAG_CSS, name: 'css', color: '#1572B6', groupId: null, usageCount: 3, createdAt: now - 28 * day, updatedAt: now - 28 * day },
  { id: IDS.TAG_DESIGN, name: 'design', color: '#FF6B6B', groupId: null, usageCount: 2, createdAt: now - 28 * day, updatedAt: now - 28 * day },
  { id: IDS.TAG_AI, name: 'ai', color: '#A855F7', groupId: null, usageCount: 2, createdAt: now - 25 * day, updatedAt: now - 25 * day },
  { id: IDS.TAG_TOOLS, name: 'tools', color: '#F59E0B', groupId: null, usageCount: 3, createdAt: now - 25 * day, updatedAt: now - 25 * day },
  { id: IDS.TAG_DOCS, name: 'docs', color: '#10B981', groupId: null, usageCount: 6, createdAt: now - 25 * day, updatedAt: now - 25 * day },
  { id: IDS.TAG_WEB, name: 'web', color: '#6366F1', groupId: null, usageCount: 2, createdAt: now - 20 * day, updatedAt: now - 20 * day },
  { id: IDS.TAG_STATE, name: 'state', color: '#EC4899', groupId: null, usageCount: 1, createdAt: now - 20 * day, updatedAt: now - 20 * day },
  { id: IDS.TAG_BUILD, name: 'build', color: '#8B5CF6', groupId: null, usageCount: 1, createdAt: now - 18 * day, updatedAt: now - 18 * day },
  { id: IDS.TAG_MUSIC, name: 'music', color: '#EF4444', groupId: null, usageCount: 2, createdAt: now - 15 * day, updatedAt: now - 15 * day },
  { id: IDS.TAG_READING, name: 'reading', color: '#14B8A6', groupId: null, usageCount: 2, createdAt: now - 15 * day, updatedAt: now - 15 * day },
];

// ── Collections ──────────────────────────────────────────────
const seedCollections: Collection[] = [
  {
    id: IDS.COL_DEV, name: 'Development', description: 'Web development resources', icon: '💻', color: '#A8E6CF',
    parentId: null, sortOrder: 1000, isPinned: false, isExpanded: true, viewMode: null, itemCount: 6,
    createdAt: now - 30 * day, updatedAt: now - 20 * day,
  },
  {
    id: IDS.COL_REACT, name: 'React', description: 'React ecosystem', icon: '⚛️', color: '#61DAFB',
    parentId: IDS.COL_DEV, sortOrder: 1000, isPinned: false, isExpanded: false, viewMode: null, itemCount: 3,
    createdAt: now - 28 * day, updatedAt: now - 20 * day,
  },
  {
    id: IDS.COL_TS, name: 'TypeScript', description: 'TypeScript resources', icon: '📘', color: '#3178C6',
    parentId: IDS.COL_DEV, sortOrder: 2000, isPinned: false, isExpanded: false, viewMode: null, itemCount: 1,
    createdAt: now - 28 * day, updatedAt: now - 20 * day,
  },
  {
    id: IDS.COL_TOOLS, name: 'DevTools', description: 'Build tools and utilities', icon: '🔧', color: '#F59E0B',
    parentId: IDS.COL_DEV, sortOrder: 3000, isPinned: false, isExpanded: false, viewMode: null, itemCount: 2,
    createdAt: now - 25 * day, updatedAt: now - 20 * day,
  },
  {
    id: IDS.COL_DESIGN, name: 'Design', description: 'Design inspiration and tools', icon: '🎨', color: '#FF6B6B',
    parentId: null, sortOrder: 2000, isPinned: false, isExpanded: false, viewMode: null, itemCount: 3,
    createdAt: now - 25 * day, updatedAt: now - 15 * day,
  },
  {
    id: IDS.COL_READING, name: 'Reading List', description: 'Articles to read later', icon: '📖', color: '#14B8A6',
    parentId: null, sortOrder: 3000, isPinned: false, isExpanded: false, viewMode: null, itemCount: 2,
    createdAt: now - 20 * day, updatedAt: now - 10 * day,
  },
  {
    id: IDS.COL_MUSIC, name: 'Music', description: 'Music and audio resources', icon: '🎵', color: '#EF4444',
    parentId: null, sortOrder: 4000, isPinned: false, isExpanded: false, viewMode: null, itemCount: 2,
    createdAt: now - 15 * day, updatedAt: now - 5 * day,
  },
];

// ── Bookmarks ────────────────────────────────────────────────
/** Google favicon helper for seed covers. */
function seedCover(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

const baseBookmark: Omit<Bookmark, 'id' | 'title' | 'url' | 'domain' | 'description' | 'tagIds' | 'createdAt' | 'updatedAt' | 'favicon' | 'collectionId' | 'sortOrder' | 'coverUrl'> = {
  type: 'link',
  status: 'active',
  note: '',
  excerpt: '',
  folderId: null,
  isFavorite: false,
  siteName: '',
  author: '',
  publishedAt: null,
  lastVisitedAt: null,
  visitCount: 0,
  aiTags: [],
  ocrText: '',
  shareConfig: { mode: 'private', trackOpens: false, expiresAt: null },
  trashedAt: null,
};

const seedBookmarks: Bookmark[] = [
  {
    ...baseBookmark, id: 'bm-001', title: 'React Documentation', url: 'https://react.dev', domain: 'react.dev',
    description: 'The library for web and native user interfaces', favicon: '⚛️', coverUrl: seedCover('react.dev'),
    tagIds: [IDS.TAG_REACT, IDS.TAG_DOCS], collectionId: IDS.COL_REACT, isFavorite: true,
    sortOrder: 1000, createdAt: now - 20 * day, updatedAt: now - 20 * day, visitCount: 12,
  },
  {
    ...baseBookmark, id: 'bm-002', title: 'TypeScript Handbook', url: 'https://typescriptlang.org/docs', domain: 'typescriptlang.org',
    description: 'An open-source language which builds on JavaScript', favicon: '📘', coverUrl: seedCover('typescriptlang.org'),
    tagIds: [IDS.TAG_TS, IDS.TAG_DOCS], collectionId: IDS.COL_TS,
    sortOrder: 2000, createdAt: now - 18 * day, updatedAt: now - 18 * day, visitCount: 8,
  },
  {
    ...baseBookmark, id: 'bm-003', title: 'Tailwind CSS - Utility-First CSS Framework', url: 'https://tailwindcss.com', domain: 'tailwindcss.com',
    description: 'A utility-first CSS framework packed with classes', favicon: '🎨', coverUrl: seedCover('tailwindcss.com'),
    tagIds: [IDS.TAG_CSS, IDS.TAG_DESIGN], collectionId: IDS.COL_DESIGN,
    sortOrder: 3000, createdAt: now - 15 * day, updatedAt: now - 15 * day, visitCount: 15,
  },
  {
    ...baseBookmark, id: 'bm-004', title: 'Vite - Next Generation Frontend Tooling', url: 'https://vitejs.dev', domain: 'vitejs.dev',
    description: 'Get ready for blazingly fast development experience', favicon: '⚡', coverUrl: seedCover('vitejs.dev'),
    tagIds: [IDS.TAG_TOOLS, IDS.TAG_BUILD], collectionId: IDS.COL_TOOLS,
    sortOrder: 4000, createdAt: now - 12 * day, updatedAt: now - 12 * day, visitCount: 20,
  },
  {
    ...baseBookmark, id: 'bm-005', title: 'Zustand - Bear Necessities for State Management', url: 'https://zustand-demo.pmnd.rs', domain: 'pmnd.rs',
    description: 'A small, fast and scalable state-management solution', favicon: '🐻', coverUrl: seedCover('pmnd.rs'),
    tagIds: [IDS.TAG_REACT, IDS.TAG_STATE], collectionId: IDS.COL_REACT,
    sortOrder: 5000, createdAt: now - 10 * day, updatedAt: now - 10 * day, visitCount: 6,
  },
  {
    ...baseBookmark, id: 'bm-006', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', domain: 'developer.mozilla.org',
    description: 'Documenting web technologies since 2005', favicon: '🦊', coverUrl: seedCover('developer.mozilla.org'),
    tagIds: [IDS.TAG_DOCS, IDS.TAG_WEB], collectionId: null,
    sortOrder: 6000, createdAt: now - 8 * day, updatedAt: now - 8 * day, visitCount: 25, isFavorite: true,
  },
  {
    ...baseBookmark, id: 'bm-007', title: 'Can I Use - Browser compatibility tables', url: 'https://caniuse.com', domain: 'caniuse.com',
    description: 'Up-to-date browser support tables for front-end web technologies', favicon: '🔍', coverUrl: seedCover('caniuse.com'),
    tagIds: [IDS.TAG_WEB, IDS.TAG_TOOLS], collectionId: IDS.COL_TOOLS,
    sortOrder: 7000, createdAt: now - 7 * day, updatedAt: now - 7 * day, visitCount: 10,
  },
  {
    ...baseBookmark, id: 'bm-008', title: 'Figma - Design Tool', url: 'https://figma.com', domain: 'figma.com',
    description: 'The collaborative interface design tool', favicon: '🖌️', coverUrl: seedCover('figma.com'),
    tagIds: [IDS.TAG_DESIGN, IDS.TAG_TOOLS], collectionId: IDS.COL_DESIGN,
    sortOrder: 8000, createdAt: now - 6 * day, updatedAt: now - 6 * day, visitCount: 30,
  },
  {
    ...baseBookmark, id: 'bm-009', title: 'Hacker News', url: 'https://news.ycombinator.com', domain: 'news.ycombinator.com',
    description: 'Social news website focusing on computer science and entrepreneurship', favicon: '📰', coverUrl: seedCover('news.ycombinator.com'),
    tagIds: [IDS.TAG_READING], collectionId: IDS.COL_READING,
    sortOrder: 9000, createdAt: now - 5 * day, updatedAt: now - 5 * day, visitCount: 50,
  },
  {
    ...baseBookmark, id: 'bm-010', title: 'React Hook Form', url: 'https://react-hook-form.com', domain: 'react-hook-form.com',
    description: 'Performant, flexible and extensible forms with easy-to-use validation', favicon: '📋', coverUrl: seedCover('react-hook-form.com'),
    tagIds: [IDS.TAG_REACT, IDS.TAG_TOOLS], collectionId: IDS.COL_REACT,
    sortOrder: 10000, createdAt: now - 4 * day, updatedAt: now - 4 * day, visitCount: 4,
  },
  {
    ...baseBookmark, id: 'bm-011', title: 'Coolors - Color Palette Generator', url: 'https://coolors.co', domain: 'coolors.co',
    description: 'Generate or browse beautiful color combinations for your designs', favicon: '🌈', coverUrl: seedCover('coolors.co'),
    tagIds: [IDS.TAG_DESIGN], collectionId: IDS.COL_DESIGN,
    sortOrder: 11000, createdAt: now - 3 * day, updatedAt: now - 3 * day, visitCount: 7,
  },
  {
    ...baseBookmark, id: 'bm-012', title: 'The Pudding - Visual Essays', url: 'https://pudding.cool', domain: 'pudding.cool',
    description: 'A digital publication that explains ideas debated in culture with visual essays', favicon: '🍮', coverUrl: seedCover('pudding.cool'),
    tagIds: [IDS.TAG_READING, IDS.TAG_DESIGN], collectionId: IDS.COL_READING,
    sortOrder: 12000, createdAt: now - 2 * day, updatedAt: now - 2 * day, visitCount: 3,
  },
  {
    ...baseBookmark, id: 'bm-013', title: 'Lofi Girl - Beats to Relax/Study to', url: 'https://lofigirl.com', domain: 'lofigirl.com',
    description: 'Lofi hip hop music and chill beats', favicon: '🎧', coverUrl: seedCover('lofigirl.com'),
    tagIds: [IDS.TAG_MUSIC], collectionId: IDS.COL_MUSIC,
    sortOrder: 13000, createdAt: now - 1 * day, updatedAt: now - 1 * day, visitCount: 40,
  },
  {
    ...baseBookmark, id: 'bm-014', title: 'Bandcamp - Music discovery platform', url: 'https://bandcamp.com', domain: 'bandcamp.com',
    description: 'Discover amazing new music and directly support the artists who make it', favicon: '🎶', coverUrl: seedCover('bandcamp.com'),
    tagIds: [IDS.TAG_MUSIC], collectionId: IDS.COL_MUSIC,
    sortOrder: 14000, createdAt: now - 12 * 3600_000, updatedAt: now - 12 * 3600_000, visitCount: 15,
  },
  // Unsorted bookmarks (no collection)
  {
    ...baseBookmark, id: 'bm-015', title: 'Claude AI Assistant', url: 'https://claude.ai', domain: 'claude.ai',
    description: 'AI assistant by Anthropic for safe and helpful conversations', favicon: '🤖', coverUrl: seedCover('claude.ai'),
    tagIds: [IDS.TAG_AI, IDS.TAG_TOOLS], collectionId: null,
    sortOrder: 15000, createdAt: now - 6 * 3600_000, updatedAt: now - 6 * 3600_000, visitCount: 100,
  },
  {
    ...baseBookmark, id: 'bm-016', title: 'Hugging Face - AI Community', url: 'https://huggingface.co', domain: 'huggingface.co',
    description: 'The AI community building the future', favicon: '🤗', coverUrl: seedCover('huggingface.co'),
    tagIds: [IDS.TAG_AI], collectionId: null,
    sortOrder: 16000, createdAt: now - 3 * 3600_000, updatedAt: now - 3 * 3600_000, visitCount: 8,
  },
];

// ── Highlights ──────────────────────────────────────────────
const seedHighlights: Highlight[] = [
  {
    id: 'hl-001', bookmarkId: 'bm-001', text: 'React lets you build user interfaces out of individual pieces called components.',
    note: 'Core concept', color: 'yellow', selector: '', sortOrder: 1000,
    createdAt: now - 19 * day, updatedAt: now - 19 * day,
  },
  {
    id: 'hl-002', bookmarkId: 'bm-001', text: 'Hooks let you use different React features from your components.',
    note: '', color: 'green', selector: '', sortOrder: 2000,
    createdAt: now - 18 * day, updatedAt: now - 18 * day,
  },
  {
    id: 'hl-003', bookmarkId: 'bm-002', text: 'TypeScript adds additional syntax to JavaScript to support a tighter integration with your editor.',
    note: 'DX benefits', color: 'blue', selector: '', sortOrder: 1000,
    createdAt: now - 17 * day, updatedAt: now - 17 * day,
  },
  {
    id: 'hl-004', bookmarkId: 'bm-004', text: 'Vite serves source code over native ESM during development.',
    note: 'Why it is fast', color: 'purple', selector: '', sortOrder: 1000,
    createdAt: now - 11 * day, updatedAt: now - 11 * day,
  },
  {
    id: 'hl-005', bookmarkId: 'bm-005', text: 'A small, fast and scalable bear-necessities state-management solution using simplified flux principles.',
    note: 'Philosophy', color: 'pink', selector: '', sortOrder: 1000,
    createdAt: now - 9 * day, updatedAt: now - 9 * day,
  },
];

// ── Seed function ────────────────────────────────────────────
const SEED_FLAG = 'aurora-db-seeded-v2'; // Bumped from v1 → v2 to include highlights

export async function seedDatabase(): Promise<void> {
  // Skip if already seeded
  if (localStorage.getItem(SEED_FLAG)) return;

  // Check if DB already has data
  const existingCount = await db.bookmarks.count();
  if (existingCount > 0) {
    localStorage.setItem(SEED_FLAG, 'true');
    return;
  }

  console.log('[Aurora] Seeding database with sample data...');

  await db.transaction('rw', [db.bookmarks, db.collections, db.tags, db.highlights], async () => {
    await db.tags.bulkAdd(seedTags);
    await db.collections.bulkAdd(seedCollections);
    await db.bookmarks.bulkAdd(seedBookmarks);
    await db.highlights.bulkAdd(seedHighlights);
  });

  localStorage.setItem(SEED_FLAG, 'true');
  console.log('[Aurora] Seed complete:', {
    bookmarks: seedBookmarks.length,
    collections: seedCollections.length,
    tags: seedTags.length,
    highlights: seedHighlights.length,
  });
}
