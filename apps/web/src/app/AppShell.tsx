// ═══════════════════════════════════════════════════════════════
// Aurora — App Shell (Phase 3: advanced organization)
// ═══════════════════════════════════════════════════════════════

import { useEffect, useState, useCallback } from 'react';
import { Topbar } from '@/components/layout/Topbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileDrawer } from '@/components/layout/MobileDrawer';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { MobileCollectionsView } from '@/components/layout/MobileCollectionsView';
import { FocusModeOverlay } from '@/components/layout/FocusMode';
import { ContentArea } from '@/components/content/ContentArea';
import { CommandPalette } from '@/components/search/CommandPalette';
import { SettingsPanel } from '@/components/settings/SettingsPanel';
import { QuickCapture, InstallBanner } from '@/components/capture';
import { TagManager } from '@/components/tags';
import { Onboarding } from '@/components/onboarding';
import { useKeyboardNav } from '@/hooks/useKeyboardNav';
import { useUIStore } from '@/stores/ui-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useCollectionStore } from '@/stores/collection-store';
import { useTagStore } from '@/stores/tag-store';
import { useHighlightStore } from '@/stores/highlight-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useSearchStore } from '@/stores/search-store';
import { useSettingsStore } from '@/stores/settings-store';
import { seedDatabase } from '@/database';
import {
  ExternalLink,
  Star,
  Trash2,
  Calendar,
  Globe,
  Tag,
  X,
  Highlighter,
  Plus,
  Pencil,
  Trash,
  ScanText,
  Loader2,
  Settings,
} from 'lucide-react';
import type { HighlightColor } from '@/types';
import { extractText, canRunOcr, type OcrProgress } from '@/lib/ocr';
import clsx from 'clsx';

// ── Highlight colors ────────────────────────────────────────
const HIGHLIGHT_COLORS: { value: HighlightColor; bg: string; text: string }[] = [
  { value: 'yellow', bg: '#FDE68A', text: '#92400E' },
  { value: 'green', bg: '#A7F3D0', text: '#065F46' },
  { value: 'blue', bg: '#BFDBFE', text: '#1E40AF' },
  { value: 'pink', bg: '#FBCFE8', text: '#9D174D' },
  { value: 'purple', bg: '#DDD6FE', text: '#5B21B6' },
];

// ── Inspector panel ─────────────────────────────────────────
function Inspector() {
  const { selectedBookmark, toggleFavorite, moveToTrash, selectBookmark, updateBookmark } =
    useBookmarkStore();
  const getTagsByIds = useTagStore((s) => s.getTagsByIds);
  const {
    highlights,
    loadForBookmark,
    addHighlight,
    deleteHighlight,
    clear: clearHighlights,
  } = useHighlightStore();
  const deselectAll = useSelectionStore((s) => s.deselectAll);

  // OCR state (per selected bookmark)
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrError, setOcrError] = useState<string | null>(null);

  // Load highlights when selected bookmark changes
  useEffect(() => {
    if (selectedBookmark) {
      loadForBookmark(selectedBookmark.id);
      deselectAll();
    } else {
      clearHighlights();
    }
    // reset OCR UI on bookmark change
    setOcrRunning(false);
    setOcrProgress(0);
    setOcrError(null);
  }, [selectedBookmark?.id]);

  if (!selectedBookmark) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-aurora-text-muted">
          Select a bookmark to inspect
        </p>
      </div>
    );
  }

  const tags = getTagsByIds(selectedBookmark.tagIds);
  const created = new Date(selectedBookmark.createdAt).toLocaleDateString();

  const handleAddHighlight = async () => {
    const text = prompt('Highlight text:');
    if (!text) return;
    await addHighlight(selectedBookmark.id, text, 'yellow');
  };

  const ocrEligible = canRunOcr(selectedBookmark.coverUrl, selectedBookmark.type);

  const handleRunOcr = async () => {
    if (!selectedBookmark.coverUrl) return;
    setOcrRunning(true);
    setOcrError(null);
    setOcrProgress(0);
    try {
      const text = await extractText(selectedBookmark.coverUrl, {
        lang: 'eng+spa',
        onProgress: (p: OcrProgress) => {
          if (p.status === 'recognizing text') setOcrProgress(Math.round(p.progress * 100));
        },
      });
      if (!text) {
        setOcrError('No text could be extracted from this image.');
      } else {
        await updateBookmark(selectedBookmark.id, { ocrText: text });
        // keep the inspector in sync with the fresh value
        selectBookmark({ ...selectedBookmark, ocrText: text });
      }
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'OCR failed.');
    } finally {
      setOcrRunning(false);
    }
  };

  // ── Read inspector section config from settings ──
  const inspectorSections = useSettingsStore((s) => s.settings.inspectorSections);
  const visibleSections = [...inspectorSections]
    .filter((s) => s.visible)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const isSectionVisible = (id: string) => visibleSections.some((s) => s.id === id);

  // ── Section renderers ──
  const sectionRenderers: Record<string, () => React.ReactNode> = {
    header: () => (
      <div className="flex items-start gap-3">
        <span className="text-2xl">{selectedBookmark.favicon}</span>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-medium text-aurora-text leading-tight">
            {selectedBookmark.title}
          </h2>
          <a
            href={selectedBookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-aurora-primary hover:underline mt-0.5 inline-flex items-center gap-1"
          >
            {selectedBookmark.domain}
            <ExternalLink size={10} />
          </a>
        </div>
        <button
          className="p-1 rounded hover:bg-aurora-surface-hover"
          onClick={() => selectBookmark(null)}
          aria-label="Close inspector"
        >
          <X size={14} className="text-aurora-text-muted" />
        </button>
      </div>
    ),

    description: () =>
      selectedBookmark.description ? (
        <p className="text-xs text-aurora-text-secondary leading-relaxed">
          {selectedBookmark.description}
        </p>
      ) : null,

    tags: () =>
      tags.length > 0 ? (
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Tag size={12} className="text-aurora-text-muted" />
            <span className="text-xs font-medium text-aurora-text-muted uppercase tracking-wider">
              Tags
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="text-xs px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: tag.color + '22',
                  color: tag.color,
                }}
              >
                {tag.name}
              </span>
            ))}
          </div>
        </div>
      ) : null,

    highlights: () => (
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Highlighter size={12} className="text-aurora-text-muted" />
            <span className="text-xs font-medium text-aurora-text-muted uppercase tracking-wider">
              Highlights
            </span>
            {highlights.length > 0 && (
              <span className="text-2xs text-aurora-text-muted tabular-nums">
                ({highlights.length})
              </span>
            )}
          </div>
          <button
            className="p-0.5 rounded hover:bg-aurora-surface-hover transition-colors"
            onClick={handleAddHighlight}
            aria-label="Add highlight"
          >
            <Plus size={14} className="text-aurora-text-muted" />
          </button>
        </div>
        {highlights.length > 0 ? (
          <div className="space-y-2">
            {highlights.map((hl) => {
              const colorDef = HIGHLIGHT_COLORS.find((c) => c.value === hl.color) ?? HIGHLIGHT_COLORS[0];
              return (
                <div
                  key={hl.id}
                  className="group rounded-lg p-2 text-xs relative"
                  style={{
                    backgroundColor: colorDef.bg + '33',
                    borderLeft: `3px solid ${colorDef.bg}`,
                  }}
                >
                  <p className="text-aurora-text leading-relaxed">
                    "{hl.text}"
                  </p>
                  {hl.note && (
                    <p className="text-aurora-text-muted mt-1 italic">
                      {hl.note}
                    </p>
                  )}
                  <button
                    className="absolute top-1.5 right-1.5 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-aurora-surface-hover transition-opacity"
                    onClick={() => deleteHighlight(hl.id)}
                    aria-label="Delete highlight"
                  >
                    <Trash size={11} className="text-aurora-text-muted" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-aurora-text-muted">
            No highlights yet
          </p>
        )}
      </div>
    ),

    notes: () =>
      selectedBookmark.note ? (
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Pencil size={12} className="text-aurora-text-muted" />
            <span className="text-xs font-medium text-aurora-text-muted uppercase tracking-wider">
              Notes
            </span>
          </div>
          <p className="text-xs text-aurora-text-secondary leading-relaxed whitespace-pre-wrap">
            {selectedBookmark.note}
          </p>
        </div>
      ) : null,

    ocr: () =>
      ocrEligible ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <ScanText size={12} className="text-aurora-text-muted" />
              <span className="text-xs font-medium text-aurora-text-muted uppercase tracking-wider">
                Extracted text
              </span>
            </div>
            <button
              className="flex items-center gap-1 px-2 py-0.5 rounded-aurora text-2xs bg-aurora-surface-hover text-aurora-text-secondary hover:text-aurora-text transition-colors disabled:opacity-50"
              onClick={handleRunOcr}
              disabled={ocrRunning}
            >
              {ocrRunning ? (
                <>
                  <Loader2 size={11} className="animate-spin" />
                  {ocrProgress > 0 ? `${ocrProgress}%` : 'Loading…'}
                </>
              ) : (
                <>
                  <ScanText size={11} />
                  {selectedBookmark.ocrText ? 'Re-scan' : 'Extract'}
                </>
              )}
            </button>
          </div>
          {ocrError && (
            <p className="text-2xs text-aurora-danger mb-1">{ocrError}</p>
          )}
          {selectedBookmark.ocrText ? (
            <p className="text-xs text-aurora-text-secondary leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto aurora-scrollable">
              {selectedBookmark.ocrText}
            </p>
          ) : (
            !ocrRunning && (
              <p className="text-xs text-aurora-text-muted">
                Run OCR to make this image's text searchable.
              </p>
            )
          )}
        </div>
      ) : null,

    metadata: () => (
      <div
        className="space-y-2 pt-2 border-t"
        style={{ borderColor: 'var(--aurora-border)' }}
      >
        <div className="flex items-center gap-2 text-xs text-aurora-text-muted">
          <Calendar size={12} />
          <span>Added {created}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-aurora-text-muted">
          <Globe size={12} />
          <span>{selectedBookmark.visitCount} visits</span>
        </div>
      </div>
    ),
  };

  return (
    <div className="flex-1 aurora-scrollable p-4 space-y-4">
      {/* Render sections in configured order, skipping hidden ones */}
      {visibleSections.map((section) => {
        const renderer = sectionRenderers[section.id];
        if (!renderer) return null;
        const content = renderer();
        if (!content) return null;
        return <div key={section.id}>{content}</div>;
      })}

      {/* Actions — always visible at the bottom */}
      <div className="flex gap-2 pt-2">
        <button
          className={clsx(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-aurora text-xs transition-colors duration-120',
            selectedBookmark.isFavorite
              ? 'bg-aurora-warning/20 text-aurora-warning'
              : 'bg-aurora-surface-hover text-aurora-text-secondary hover:text-aurora-text',
          )}
          onClick={() => toggleFavorite(selectedBookmark.id)}
        >
          <Star
            size={12}
            className={selectedBookmark.isFavorite ? 'fill-current' : ''}
          />
          {selectedBookmark.isFavorite ? 'Favorited' : 'Favorite'}
        </button>
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-aurora text-xs bg-aurora-surface-hover text-aurora-text-secondary hover:text-aurora-danger transition-colors duration-120"
          onClick={() => moveToTrash(selectedBookmark.id)}
        >
          <Trash2 size={12} />
          Trash
        </button>
      </div>
    </div>
  );
}

// ── Preview lightbox (bookmark click-action = 'preview') ─────
function PreviewLightbox() {
  const [bm, setBm] = useState<import('@/types').Bookmark | null>(null);
  useEffect(() => {
    const open = (e: Event) => setBm((e as CustomEvent).detail);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setBm(null); };
    window.addEventListener('aurora:preview-bookmark', open);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('aurora:preview-bookmark', open);
      window.removeEventListener('keydown', key);
    };
  }, []);
  if (!bm) return null;
  const img = bm.coverUrl || '';
  return (
    <div
      className="fixed inset-0 z-[var(--aurora-z-modal,100)] flex flex-col items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
      onClick={() => setBm(null)}
    >
      {img ? (
        <img src={img} alt={bm.title} className="max-w-full max-h-[80vh] rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
      ) : (
        <div className="text-aurora-text-muted">No preview available</div>
      )}
      <div className="mt-3 flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
        <span className="text-sm text-aurora-text aurora-truncate max-w-[60vw]">{bm.title}</span>
        {bm.url && (
          <a href={bm.url} target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1.5 rounded-md bg-aurora-primary text-aurora-bg hover:opacity-90">
            Open link
          </a>
        )}
      </div>
    </div>
  );
}

// ── Mobile inspector (bottom sheet, < lg) ───────────────────
function MobileInspector() {
  const selectedBookmark = useBookmarkStore((s) => s.selectedBookmark);
  const selectBookmark = useBookmarkStore((s) => s.selectBookmark);
  if (!selectedBookmark) return null;
  return (
    <div
      className="lg:hidden fixed inset-0 z-[var(--aurora-z-modal,60)] flex items-end"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={() => selectBookmark(null)}
    >
      <div
        className="w-full max-h-[85vh] rounded-t-2xl border-t flex flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--aurora-sidebar)',
          borderColor: 'var(--aurora-border)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center pt-2 pb-1">
          <div className="w-10 h-1 rounded-full bg-aurora-border" />
        </div>
        <Inspector />
      </div>
    </div>
  );
}

// ── Mobile sidebar content ──────────────────────────────────
function MobileSidebarContent() {
  const { navigateTo, totalCount, favoritesCount, unsortedCount, trashedCount, currentNav } =
    useBookmarkStore();
  const collections = useCollectionStore((s) => s.collections);
  const tags = useTagStore((s) => s.tags);
  const setMobileMenuOpen = useUIStore((s) => s.setMobileMenuOpen);

  const go = (target: Parameters<typeof navigateTo>[0]) => {
    navigateTo(target);
    setMobileMenuOpen(false);
  };

  const links: { label: string; icon: typeof Bookmark; target: Parameters<typeof navigateTo>[0]; count?: number }[] = [
    { label: 'All bookmarks', icon: Bookmark, target: { type: 'all' }, count: totalCount },
    { label: 'Unsorted', icon: Calendar, target: { type: 'unsorted' }, count: unsortedCount },
    { label: 'Favorites', icon: Star, target: { type: 'favorites' }, count: favoritesCount },
    { label: 'Trash', icon: Trash2, target: { type: 'trash' }, count: trashedCount },
  ];

  const isActive = (t: Parameters<typeof navigateTo>[0]) =>
    currentNav.type === t.type && (!('id' in t) || currentNav.type === t.type);

  return (
    <nav className="py-2 px-1.5 space-y-0.5">
      {links.map(({ label, icon: Icon, target, count }) => (
        <button
          key={label}
          onClick={() => go(target)}
          className={clsx(
            'w-full flex items-center gap-2 px-3 py-2 rounded-aurora text-sm transition-colors',
            isActive(target)
              ? 'text-aurora-primary bg-aurora-surface-hover'
              : 'text-aurora-text-secondary hover:text-aurora-text hover:bg-aurora-surface-hover',
          )}
        >
          <Icon size={16} className="shrink-0" />
          <span className="flex-1 text-left">{label}</span>
          {count !== undefined && count > 0 && (
            <span className="text-xs text-aurora-text-muted tabular-nums">{count}</span>
          )}
        </button>
      ))}

      {collections.length > 0 && (
        <div className="pt-3">
          <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-aurora-text-muted">
            Collections
          </p>
          {collections.filter((c) => !c.parentId).map((c) => (
            <div key={c.id}>
              <button
                onClick={() => go({ type: 'collection', id: c.id })}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-aurora text-sm text-aurora-text-secondary hover:text-aurora-text hover:bg-aurora-surface-hover transition-colors"
              >
                <span className="text-base shrink-0">{c.icon}</span>
                <span className="flex-1 text-left aurora-truncate">{c.name}</span>
              </button>
              {/* Nested children */}
              {collections
                .filter((child) => child.parentId === c.id)
                .map((child) => (
                  <button
                    key={child.id}
                    onClick={() => go({ type: 'collection', id: child.id })}
                    className="w-full flex items-center gap-2 pl-8 pr-3 py-1.5 rounded-aurora text-sm text-aurora-text-muted hover:text-aurora-text hover:bg-aurora-surface-hover transition-colors"
                  >
                    <span className="text-sm shrink-0">{child.icon}</span>
                    <span className="flex-1 text-left aurora-truncate">{child.name}</span>
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}

      {tags.length > 0 && (
        <div className="pt-3">
          <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-aurora-text-muted">
            Tags
          </p>
          <div className="flex flex-wrap gap-1 px-3">
            {tags.slice(0, 16).map((tag) => (
              <button
                key={tag.id}
                onClick={() => go({ type: 'tag', id: tag.id })}
                className="text-xs px-2 py-1 rounded-full"
                style={{ backgroundColor: tag.color + '22', color: tag.color }}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Settings link */}
      <div className="pt-3 mt-1 border-t" style={{ borderColor: 'var(--aurora-border)' }}>
        <button
          onClick={() => {
            setMobileMenuOpen(false);
            window.dispatchEvent(new CustomEvent('aurora:open-settings'));
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-aurora text-sm text-aurora-text-secondary hover:text-aurora-text hover:bg-aurora-surface-hover transition-colors"
        >
          <Settings size={16} className="shrink-0" />
          <span className="flex-1 text-left">Settings</span>
        </button>
      </div>
    </nav>
  );
}

// ── App shell ───────────────────────────────────────────────
export function AppShell() {
  const { sidebarState, inspectorOpen, commandPaletteOpen, setCommandPaletteOpen, mobileView, setMobileView } = useUIStore();
  const setTheme = useUIStore((s) => s.setTheme);
  const { bookmarks } = useBookmarkStore();
  const theme = useSettingsStore((s) => s.settings.theme);
  const density = useSettingsStore((s) => s.settings.density);
  const fontSize = useSettingsStore((s) => s.settings.fontSize);
  const focusMode = useSettingsStore((s) => s.settings.focusMode);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Apply appearance settings to the document (persisted across reloads)
  useEffect(() => {
    setTheme(theme);
    document.documentElement.setAttribute('data-density', density);
    document.documentElement.setAttribute('data-font-size', fontSize);
  }, [theme, density, fontSize, setTheme]);

  // Initialize database and load data on mount
  useEffect(() => {
    const init = async () => {
      await seedDatabase();
      await Promise.all([
        useBookmarkStore.getState().loadBookmarks(),
        useCollectionStore.getState().loadCollections(),
        useTagStore.getState().loadTags(),
      ]);

      // Build search index after data loads
      const bms = useBookmarkStore.getState().bookmarks;
      useSearchStore.getState().buildSearchIndex(bms);
    };
    init();
  }, []);

  // Rebuild search index when bookmarks change
  useEffect(() => {
    if (bookmarks.length > 0) {
      useSearchStore.getState().buildSearchIndex(bookmarks);
    }
  }, [bookmarks]);

  // Global ⌘K / Ctrl+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  // Listen for settings open event (from Sidebar + CommandPalette)
  useEffect(() => {
    const handler = () => setSettingsOpen(true);
    window.addEventListener('aurora:open-settings', handler);
    return () => window.removeEventListener('aurora:open-settings', handler);
  }, []);

  // Vim-style keyboard navigation
  useKeyboardNav({
    visibleBookmarks: bookmarks,
    enabled: !commandPaletteOpen && !settingsOpen,
  });

  return (
    <div className="h-dvh flex flex-col overflow-hidden">
      {!focusMode && <Topbar />}
      {!focusMode && (
        <MobileDrawer>
          <MobileSidebarContent />
        </MobileDrawer>
      )}

      <div className={clsx('flex flex-1 min-h-0', !focusMode && 'pt-[48px]')}>
        {!focusMode && <Sidebar />}

        <main
          className={clsx(
            'flex-1 flex flex-col min-h-0 overflow-hidden transition-all duration-180',
            !focusMode && 'pb-[56px] md:pb-0',
            !focusMode && sidebarState === 'expanded'
              ? 'md:ml-[260px]'
              : !focusMode ? 'md:ml-[56px]' : '',
            !focusMode && inspectorOpen && 'lg:mr-[320px]',
          )}
        >
          <ContentArea />
        </main>

        {!focusMode && inspectorOpen && (
          <aside
            className="hidden lg:flex fixed top-[48px] right-0 bottom-0 w-[320px] border-l flex-col"
            style={{
              backgroundColor: 'var(--aurora-sidebar)',
              borderColor: 'var(--aurora-border)',
            }}
          >
            <div
              className="flex items-center px-4 h-10 border-b"
              style={{ borderColor: 'var(--aurora-border)' }}
            >
              <span className="text-sm font-medium text-aurora-text">
                Inspector
              </span>
            </div>
            <Inspector />
          </aside>
        )}
      </div>

      {/* Mobile / tablet inspector — bottom sheet when a bookmark is selected */}
      {!focusMode && <MobileInspector />}

      {!focusMode && <MobileNavigation />}

      {/* Mobile fullscreen collections view */}
      {mobileView === 'collections' && <MobileCollectionsView />}

      {/* Focus mode exit overlay */}
      <FocusModeOverlay />

      {/* Modals */}
      <CommandPalette />
      <QuickCapture />
      <TagManager />
      <Onboarding />
      <PreviewLightbox />
      <InstallBanner />
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
