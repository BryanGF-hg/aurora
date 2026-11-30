// ═══════════════════════════════════════════════════════════════
// Aurora — Command Palette (Phase 4)
// ⌘K / Ctrl+K — fuzzy search + command registry
// ═══════════════════════════════════════════════════════════════

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search,
  X,
  Bookmark,
  Star,
  Clock,
  Archive,
  Trash2,
  Settings,
  Sun,
  Moon,
  List,
  LayoutGrid,
  Newspaper,
  Grid3X3,
  Maximize2,
  FolderOpen,
  ArrowRight,
  Hash,
  Plus,
  CornerDownLeft,
} from 'lucide-react';
import { useUIStore } from '@/stores/ui-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useSearchStore } from '@/stores/search-store';
import type { Command, CommandCategory } from '@/types';
import clsx from 'clsx';

// ── Icon resolver ──────────────────────────────────────────
const iconMap: Record<string, typeof Search> = {
  Bookmark, Star, Clock, Archive, Trash2, Settings, Sun, Moon,
  List, LayoutGrid, Newspaper, Grid3X3, Maximize2, FolderOpen, Hash, Plus,
};

function CommandIcon({ name, size = 16 }: { name?: string; size?: number }) {
  const Icon = name ? iconMap[name] : ArrowRight;
  return Icon ? <Icon size={size} className="shrink-0" /> : null;
}

// ── Category labels ────────────────────────────────────────
const categoryLabels: Record<CommandCategory, string> = {
  navigation: 'Navigation',
  action: 'Actions',
  view: 'View',
  theme: 'Appearance',
  search: 'Search',
};

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen, setViewMode, setTheme } = useUIStore();
  const { navigateTo, bookmarks, selectBookmark } = useBookmarkStore();
  const { performSearch, results, addRecentSearch, recentSearches, clearResults } = useSearchStore();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // ── Build command registry ───────────────────────────────
  const commands = useMemo<Command[]>(() => [
    // Navigation
    { id: 'nav-all', label: 'All Bookmarks', icon: 'Bookmark', category: 'navigation', action: () => navigateTo({ type: 'all' }) },
    { id: 'nav-favorites', label: 'Favorites', icon: 'Star', category: 'navigation', action: () => navigateTo({ type: 'favorites' }) },
    { id: 'nav-unsorted', label: 'Unsorted', icon: 'Clock', category: 'navigation', action: () => navigateTo({ type: 'unsorted' }) },
    { id: 'nav-archived', label: 'Archive', icon: 'Archive', category: 'navigation', action: () => navigateTo({ type: 'archived' }) },
    { id: 'nav-trash', label: 'Trash', icon: 'Trash2', category: 'navigation', action: () => navigateTo({ type: 'trash' }) },
    // Views
    { id: 'view-list', label: 'List View', icon: 'List', category: 'view', shortcut: 'Alt+1', action: () => setViewMode('list') },
    { id: 'view-cards', label: 'Cards View', icon: 'LayoutGrid', category: 'view', shortcut: 'Alt+2', action: () => setViewMode('cards') },
    { id: 'view-headlines', label: 'Headlines View', icon: 'Newspaper', category: 'view', shortcut: 'Alt+3', action: () => setViewMode('headlines') },
    { id: 'view-moodboard', label: 'Moodboard View', icon: 'Grid3X3', category: 'view', shortcut: 'Alt+4', action: () => setViewMode('moodboard') },
    { id: 'view-eagle', label: 'Eagle-eye View', icon: 'Maximize2', category: 'view', shortcut: 'Alt+5', action: () => setViewMode('eagle-eye') },
    // Theme
    { id: 'theme-dark', label: 'Dark Theme', icon: 'Moon', category: 'theme', action: () => setTheme('dark') },
    { id: 'theme-light', label: 'Light Theme', icon: 'Sun', category: 'theme', action: () => setTheme('light') },
    // Settings
    { id: 'quick-capture', label: 'Quick Capture', icon: 'Plus', category: 'action', shortcut: '⌘N', action: () => {
      window.dispatchEvent(new CustomEvent('aurora:open-capture'));
    } },
    { id: 'open-settings', label: 'Open Settings', icon: 'Settings', category: 'action', shortcut: '⌘,', action: () => {
      // Dispatch custom event to open settings panel
      window.dispatchEvent(new CustomEvent('aurora:open-settings'));
    }},
  ], [navigateTo, setViewMode, setTheme]);

  // ── Filtered items (commands + bookmark search results) ──
  const filteredItems = useMemo(() => {
    if (!query.trim()) {
      // Show recent searches + all commands
      return { commands, bookmarks: [] as typeof bookmarks };
    }

    const q = query.toLowerCase();

    // Filter commands
    const matchedCommands = commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) ||
        cmd.category.toLowerCase().includes(q),
    );

    // Search bookmarks via search engine
    performSearch(query);
    const matchedBookmarkIds = new Set(results.map((r) => r.bookmarkId));
    const matchedBookmarks = bookmarks.filter((bm) => matchedBookmarkIds.has(bm.id));

    // Also do simple title/domain match for instant results
    const simpleMatched = bookmarks.filter(
      (bm) =>
        !matchedBookmarkIds.has(bm.id) &&
        (bm.title.toLowerCase().includes(q) ||
         bm.domain.toLowerCase().includes(q) ||
         bm.url.toLowerCase().includes(q)),
    );

    return {
      commands: matchedCommands,
      bookmarks: [...matchedBookmarks, ...simpleMatched].slice(0, 10),
    };
  }, [query, commands, bookmarks, results, performSearch]);

  const totalItems = filteredItems.commands.length + filteredItems.bookmarks.length;

  // ── Keyboard navigation ──────────────────────────────────
  const close = useCallback(() => {
    setCommandPaletteOpen(false);
    setQuery('');
    clearResults();
    setActiveIndex(0);
  }, [setCommandPaletteOpen, clearResults]);

  const executeItem = useCallback((index: number) => {
    const { commands: cmds, bookmarks: bms } = filteredItems;
    if (index < cmds.length) {
      cmds[index]?.action();
    } else {
      const bm = bms[index - cmds.length];
      if (bm) selectBookmark(bm);
    }
    if (query.trim()) addRecentSearch(query);
    close();
  }, [filteredItems, query, addRecentSearch, close, selectBookmark]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'j':
        if (e.key === 'j' && !e.ctrlKey) break; // let j type normally unless Ctrl
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % Math.max(totalItems, 1));
        break;
      case 'ArrowUp':
      case 'k':
        if (e.key === 'k' && !e.ctrlKey) break;
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + Math.max(totalItems, 1)) % Math.max(totalItems, 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (totalItems > 0) executeItem(activeIndex);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
    }
  }, [totalItems, activeIndex, executeItem, close]);

  // ── Focus input on open ──────────────────────────────────
  useEffect(() => {
    if (commandPaletteOpen) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [commandPaletteOpen]);

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Scroll active item into view
  useEffect(() => {
    if (!listRef.current) return;
    const active = listRef.current.querySelector('[data-active="true"]');
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!commandPaletteOpen) return null;

  // ── Group commands by category ───────────────────────────
  const groupedCommands = new Map<CommandCategory, Command[]>();
  for (const cmd of filteredItems.commands) {
    if (!groupedCommands.has(cmd.category)) {
      groupedCommands.set(cmd.category, []);
    }
    groupedCommands.get(cmd.category)!.push(cmd);
  }

  let globalIndex = 0;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        style={{ zIndex: 'var(--aurora-z-modal, 50)' }}
        onClick={close}
      />

      {/* Palette */}
      <div
        className="fixed top-[15%] left-1/2 -translate-x-1/2 w-[90%] max-w-[560px] rounded-xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--aurora-bg)',
          borderColor: 'var(--aurora-border)',
          zIndex: 'var(--aurora-z-modal, 50)',
        }}
      >
        {/* Search input */}
        <div
          className="flex items-center gap-3 px-4 h-12 border-b"
          style={{ borderColor: 'var(--aurora-border)' }}
        >
          <Search size={16} className="text-aurora-text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search bookmarks, commands..."
            className="flex-1 bg-transparent text-sm text-aurora-text placeholder:text-aurora-text-muted outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded hover:bg-aurora-surface-hover"
            >
              <X size={14} className="text-aurora-text-muted" />
            </button>
          )}
          <kbd className="text-2xs px-1.5 py-0.5 rounded bg-aurora-surface border border-aurora-border font-mono text-aurora-text-muted">
            Esc
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[400px] overflow-y-auto aurora-scrollable py-1">
          {/* Recent searches (when no query) */}
          {!query.trim() && recentSearches.length > 0 && (
            <div className="px-2 py-1">
              <p className="px-2 py-1 text-2xs font-medium uppercase tracking-wider text-aurora-text-muted">
                Recent
              </p>
              {recentSearches.slice(0, 5).map((s) => (
                <button
                  key={s}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm text-aurora-text-secondary hover:bg-aurora-surface-hover transition-colors"
                  onClick={() => setQuery(s)}
                >
                  <Clock size={14} className="text-aurora-text-muted" />
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Commands grouped by category */}
          {[...groupedCommands.entries()].map(([category, cmds]) => (
            <div key={category} className="px-2 py-1">
              <p className="px-2 py-1 text-2xs font-medium uppercase tracking-wider text-aurora-text-muted">
                {categoryLabels[category]}
              </p>
              {cmds.map((cmd) => {
                const idx = globalIndex++;
                return (
                  <button
                    key={cmd.id}
                    data-active={idx === activeIndex}
                    className={clsx(
                      'w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors',
                      idx === activeIndex
                        ? 'bg-aurora-primary/15 text-aurora-primary'
                        : 'text-aurora-text-secondary hover:bg-aurora-surface-hover',
                    )}
                    onClick={() => executeItem(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                  >
                    <CommandIcon name={cmd.icon} size={16} />
                    <span className="flex-1 text-left">{cmd.label}</span>
                    {cmd.shortcut && (
                      <kbd className="text-2xs px-1.5 py-0.5 rounded bg-aurora-surface border border-aurora-border font-mono text-aurora-text-muted">
                        {cmd.shortcut}
                      </kbd>
                    )}
                    {idx === activeIndex && (
                      <CornerDownLeft size={12} className="text-aurora-text-muted" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Bookmark results */}
          {filteredItems.bookmarks.length > 0 && (
            <div className="px-2 py-1">
              <p className="px-2 py-1 text-2xs font-medium uppercase tracking-wider text-aurora-text-muted">
                Bookmarks
              </p>
              {filteredItems.bookmarks.map((bm) => {
                const idx = globalIndex++;
                return (
                  <button
                    key={bm.id}
                    data-active={idx === activeIndex}
                    className={clsx(
                      'w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors',
                      idx === activeIndex
                        ? 'bg-aurora-primary/15 text-aurora-primary'
                        : 'text-aurora-text-secondary hover:bg-aurora-surface-hover',
                    )}
                    onClick={() => executeItem(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                  >
                    <span className="text-base shrink-0">{bm.favicon}</span>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="aurora-truncate">{bm.title}</p>
                      <p className="text-2xs text-aurora-text-muted font-mono aurora-truncate">
                        {bm.domain}
                      </p>
                    </div>
                    {idx === activeIndex && (
                      <CornerDownLeft size={12} className="text-aurora-text-muted" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Empty state */}
          {query.trim() && totalItems === 0 && (
            <div className="flex flex-col items-center py-8">
              <Search size={24} className="text-aurora-text-muted mb-2" strokeWidth={1} />
              <p className="text-sm text-aurora-text-muted">
                No results for "{query}"
              </p>
            </div>
          )}
        </div>

        {/* Footer hints */}
        <div
          className="flex items-center gap-4 px-4 h-8 border-t text-2xs text-aurora-text-muted"
          style={{ borderColor: 'var(--aurora-border)' }}
        >
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 rounded bg-aurora-surface border border-aurora-border font-mono">↑↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 rounded bg-aurora-surface border border-aurora-border font-mono">↵</kbd>
            select
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 rounded bg-aurora-surface border border-aurora-border font-mono">esc</kbd>
            close
          </span>
        </div>
      </div>
    </>
  );
}
