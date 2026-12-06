// ═══════════════════════════════════════════════════════════════
// Aurora — Core Data Models
// Phase 2: Persistent local data layer
// ═══════════════════════════════════════════════════════════════

// ── Base entity ──────────────────────────────────────────────
export interface BaseEntity {
  id: string;
  createdAt: number;   // Unix timestamp ms
  updatedAt: number;
}

// ── Bookmark ─────────────────────────────────────────────────
export type BookmarkType = 'link' | 'note' | 'image' | 'video' | 'pdf' | 'file';
export type BookmarkStatus = 'active' | 'archived' | 'trashed';

export interface Bookmark extends BaseEntity {
  // Core
  title: string;
  url: string;
  domain: string;
  type: BookmarkType;
  status: BookmarkStatus;

  // Content
  description: string;
  note: string;             // User notes (markdown)
  excerpt: string;          // Auto-extracted page excerpt

  // Organization
  collectionId: string | null;
  folderId: string | null;
  tagIds: string[];
  isFavorite: boolean;
  sortOrder: number;

  // Media
  coverUrl: string;         // Thumbnail / cover image URL
  favicon: string;          // Emoji or URL to favicon

  // Metadata
  siteName: string;         // og:site_name
  author: string;
  publishedAt: number | null;
  lastVisitedAt: number | null;
  visitCount: number;

  // AI & enrichment (future)
  aiTags: string[];
  ocrText: string;

  // Sharing
  shareConfig: ShareConfig;

  // Trash
  trashedAt: number | null;
}

// ── Collection ───────────────────────────────────────────────
export interface Collection extends BaseEntity {
  name: string;
  description: string;
  icon: string;             // Emoji or Lucide icon name
  color: string;            // Hex color
  parentId: string | null;  // For nested collections
  sortOrder: number;
  isPinned: boolean;
  isExpanded: boolean;
  viewMode: ViewMode | null; // Per-collection view override
  itemCount: number;        // Denormalized count
}

// ── Folder ───────────────────────────────────────────────────
export interface Folder extends BaseEntity {
  name: string;
  icon: string;
  parentId: string | null;
  sortOrder: number;
  isExpanded: boolean;
  isProtected: boolean;      // Safe folder
  itemCount: number;
}

// ── Tag ──────────────────────────────────────────────────────
export interface Tag extends BaseEntity {
  name: string;
  color: string;
  groupId: string | null;    // Tag group
  usageCount: number;        // Denormalized
}

// ── Tag Group ────────────────────────────────────────────────
export interface TagGroup extends BaseEntity {
  name: string;
  tagIds: string[];
}

// ── Highlight ────────────────────────────────────────────────
export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'purple';

export interface Highlight extends BaseEntity {
  bookmarkId: string;
  text: string;
  note: string;
  color: HighlightColor;
  selector: string;          // CSS selector or range for re-anchoring
  sortOrder: number;
}

// ── Settings ─────────────────────────────────────────────────
export type ViewMode = 'list' | 'cards' | 'headlines' | 'moodboard' | 'eagle-eye';
export type ThemeMode = 'dark' | 'light' | 'system';
export type DensityMode = 'compact' | 'normal' | 'comfortable';
export type SortField = 'title' | 'createdAt' | 'updatedAt' | 'domain' | 'lastVisitedAt' | 'sortOrder';
export type SortDirection = 'asc' | 'desc';
export type CoverPosition = 'left' | 'right' | 'top';
export type SidebarMode = 'expanded' | 'collapsed' | 'hidden';
export type FontSize = 'sm' | 'md' | 'lg';
export type BookmarkClickAction = 'inspector' | 'newtab' | 'preview';

export interface CardVisibility {
  cover: boolean;
  title: boolean;
  description: boolean;
  note: boolean;
  tags: boolean;
  highlights: boolean;
  url: boolean;
  date: boolean;
}

export interface AppSettings {
  // Appearance
  theme: ThemeMode;
  density: DensityMode;
  fontSize: FontSize;
  defaultViewMode: ViewMode;
  coverPosition: CoverPosition;
  bookmarkClickAction: BookmarkClickAction;
  cardVisibility: CardVisibility;

  // Sidebar
  sidebarMode: SidebarMode;

  // Sorting
  sortField: SortField;
  sortDirection: SortDirection;

  // Eagle-eye
  thumbnailSize: number;         // 24–320px

  // Recycle bin
  trashRetentionDays: number;    // 0 = never auto-delete

  // Storage
  maxLocalStorageMB: number;

  // Sync (future)
  syncEnabled: boolean;
  syncServerUrl: string;

  // AI (future)
  aiAutoTag: boolean;
  aiModel: string;

  // Action buttons (configurable toolbar on hover)
  actionButtons: BookmarkAction[];

  // Keyboard shortcuts (custom bindings)
  customShortcuts: Record<string, string[]>;  // shortcutId → keys

  // Account (optional)
  account: UserAccount | null;

  // Focus mode
  focusMode: boolean;

  // Language
  locale: string;  // e.g. 'en', 'es'

  // Inspector panel customization
  inspectorSections: InspectorSectionConfig[];
}

// ── Action buttons (configurable toolbar) ──────────────────
export type BookmarkAction =
  | 'select'
  | 'open-new-tab'
  | 'preview'
  | 'inspector'
  | 'copy-link'
  | 'ask-ai'
  | 'favorite'
  | 'tags'
  | 'edit'
  | 'delete';

export const ALL_BOOKMARK_ACTIONS: { id: BookmarkAction; label: string; icon: string }[] = [
  { id: 'select', label: 'Select', icon: 'CheckSquare' },
  { id: 'open-new-tab', label: 'Open in new tab', icon: 'ExternalLink' },
  { id: 'preview', label: 'Preview', icon: 'Eye' },
  { id: 'inspector', label: 'Inspector', icon: 'PanelRight' },
  { id: 'copy-link', label: 'Copy link', icon: 'Copy' },
  { id: 'ask-ai', label: 'Ask AI', icon: 'Sparkles' },
  { id: 'favorite', label: 'Favorite', icon: 'Star' },
  { id: 'tags', label: 'Tags', icon: 'Tags' },
  { id: 'edit', label: 'Edit', icon: 'Pencil' },
  { id: 'delete', label: 'Delete', icon: 'Trash2' },
];

// ── Inspector panel sections (right panel customization) ───
export type InspectorSectionId =
  | 'header'
  | 'description'
  | 'tags'
  | 'highlights'
  | 'notes'
  | 'ocr'
  | 'metadata';

export interface InspectorSectionConfig {
  id: InspectorSectionId;
  label: string;
  visible: boolean;
  sortOrder: number;
}

export const DEFAULT_INSPECTOR_SECTIONS: InspectorSectionConfig[] = [
  { id: 'header', label: 'Header', visible: true, sortOrder: 0 },
  { id: 'description', label: 'Description', visible: true, sortOrder: 1 },
  { id: 'tags', label: 'Tags', visible: true, sortOrder: 2 },
  { id: 'highlights', label: 'Highlights', visible: true, sortOrder: 3 },
  { id: 'notes', label: 'Notes', visible: true, sortOrder: 4 },
  { id: 'ocr', label: 'OCR Text', visible: true, sortOrder: 5 },
  { id: 'metadata', label: 'Metadata', visible: true, sortOrder: 6 },
];

// ── Keyboard shortcut binding ──────────────────────────────
export interface ShortcutBinding {
  id: string;        // e.g. 'move-down', 'toggle-favorite'
  label: string;
  keys: string[];    // e.g. ['j'] or ['Ctrl','K']
  category: string;
}

// ── Account (optional) ──────────────────────────────────────
export interface UserAccount {
  name: string;
  email: string;
  avatarUrl: string;  // data-uri or URL
  createdAt: number;
}

// ── Media Blob (local file storage) ─────────────────────────
export interface MediaBlob {
  id: string;
  bookmarkId: string;
  filename: string;
  mimeType: string;
  size: number;              // bytes
  data: ArrayBuffer;         // actual file blob
  thumbnailData: ArrayBuffer | null;  // generated thumbnail
  createdAt: number;
}

// ── AI Tagging ──────────────────────────────────────────────
export type AiTagStatus = 'pending' | 'processing' | 'done' | 'failed' | 'verified' | 'rejected';

export interface AiTagResult {
  bookmarkId: string;
  suggestedTags: string[];
  confidence: number;        // 0-1
  status: AiTagStatus;
  reviewedAt: number | null;
}

export interface AiTaggingProgress {
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  isRunning: boolean;
  currentBookmarkTitle: string;
}

// ── Sharing ─────────────────────────────────────────────────
export type ShareMode = 'private' | 'link' | 'public';

export interface ShareConfig {
  mode: ShareMode;
  trackOpens: boolean;
  expiresAt: number | null;  // Unix ms, null = never
}

// ── Workspace ───────────────────────────────────────────────
export interface Workspace extends BaseEntity {
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
}

// ── Smart Rule ──────────────────────────────────────────────
export type SmartRuleCondition =
  | { field: 'domain'; op: 'equals' | 'contains'; value: string }
  | { field: 'type'; op: 'equals'; value: BookmarkType }
  | { field: 'tags'; op: 'includes' | 'excludes'; value: string }
  | { field: 'title'; op: 'contains'; value: string };

export type SmartRuleAction =
  | { type: 'add-tag'; tagId: string }
  | { type: 'move-collection'; collectionId: string }
  | { type: 'set-favorite'; value: boolean }
  | { type: 'mark-read-later' };

export interface SmartRule extends BaseEntity {
  name: string;
  enabled: boolean;
  conditions: SmartRuleCondition[];
  actions: SmartRuleAction[];
  matchAll: boolean;  // AND vs OR
}

// ── Read Later ──────────────────────────────────────────────
export interface ReadLaterItem {
  bookmarkId: string;
  addedAt: number;
  remindAt: number | null;
  isRead: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  density: 'normal',
  fontSize: 'md',
  defaultViewMode: 'cards',
  coverPosition: 'top',
  bookmarkClickAction: 'inspector',
  cardVisibility: {
    cover: true,
    title: true,
    description: true,
    note: false,
    tags: true,
    highlights: false,
    url: true,
    date: true,
  },
  sidebarMode: 'expanded',
  sortField: 'createdAt',
  sortDirection: 'desc',
  thumbnailSize: 160,
  trashRetentionDays: 30,
  maxLocalStorageMB: 500,
  syncEnabled: false,
  syncServerUrl: '',
  aiAutoTag: false,
  aiModel: '',
  actionButtons: ['select', 'open-new-tab', 'favorite', 'copy-link', 'edit', 'delete'],
  customShortcuts: {},
  account: null,
  focusMode: false,
  locale: 'en',
  inspectorSections: DEFAULT_INSPECTOR_SECTIONS,
};

// ── Navigation context ───────────────────────────────────────
export type NavigationTarget =
  | { type: 'all' }
  | { type: 'unsorted' }
  | { type: 'favorites' }
  | { type: 'recent' }
  | { type: 'archived' }
  | { type: 'trash' }
  | { type: 'collection'; id: string }
  | { type: 'folder'; id: string }
  | { type: 'tag'; id: string }
  | { type: 'bookmarkType'; bookmarkType: BookmarkType }
  | { type: 'noTags' };

// ── Web Archive ─────────────────────────────────────────────
export interface WebArchive extends BaseEntity {
  bookmarkId: string;
  html: string;              // Full page HTML snapshot
  textContent: string;       // Extracted plaintext
  screenshotUrl: string;     // Data URL or blob URL of screenshot
  byteSize: number;          // Size in bytes for storage tracking
  savedAt: number;           // When the archive was captured
}

// ── Search types ────────────────────────────────────────────
export interface SearchResult {
  bookmarkId: string;
  score: number;             // TF-IDF relevance score
  matchedFields: string[];   // Which fields matched (title, description, etc.)
  highlights: string[];      // Snippets with match context
}

export interface SearchIndex {
  terms: Map<string, Map<string, number>>;   // term → { docId → frequency }
  docCount: number;
  lastBuilt: number;
}

// ── Command palette ─────────────────────────────────────────
export type CommandCategory = 'navigation' | 'action' | 'view' | 'theme' | 'search';

export interface Command {
  id: string;
  label: string;
  description?: string;
  icon?: string;              // Lucide icon name
  category: CommandCategory;
  shortcut?: string;          // e.g. "⌘K", "g g"
  action: () => void;
}

// ── Utility types ────────────────────────────────────────────
export type CreateInput<T extends BaseEntity> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateInput<T extends BaseEntity> = Partial<Omit<T, 'id' | 'createdAt'>> & { id: string };
