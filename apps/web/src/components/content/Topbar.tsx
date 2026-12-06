import {
  Menu,
  Search,
  Plus,
  LayoutGrid,
  List,
  Newspaper,
  Grid3X3,
  Maximize2,
  SidebarOpen,
  SidebarClose,
  PanelRightOpen,
  PanelRightClose,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { useUIStore, type ViewMode } from '@/stores/ui-store';
import { useFilterStore } from '@/stores/filter-store';
import { useSettingsStore } from '@/stores/settings-store';
import { FilterBar, isFiltering } from '@/components/content/FilterBar';
import { FocusModeToggle } from './FocusMode';
import clsx from 'clsx';

const viewModes: { mode: ViewMode; icon: typeof List; label: string }[] = [
  { mode: 'list', icon: List, label: 'List' },
  { mode: 'cards', icon: LayoutGrid, label: 'Cards' },
  { mode: 'headlines', icon: Newspaper, label: 'Headlines' },
  { mode: 'moodboard', icon: Grid3X3, label: 'Moodboard' },
  { mode: 'eagle-eye', icon: Maximize2, label: 'Eagle-eye' },
];

export function Topbar() {
  const {
    sidebarState,
    toggleSidebar,
    viewMode,
    setViewMode,
    inspectorOpen,
    toggleInspector,
    searchQuery,
    setSearchQuery,
    setMobileMenuOpen,
    setCommandPaletteOpen,
    filterBarOpen,
    toggleFilterBar,
    setFilterBarOpen,
  } = useUIStore();
  const { filters, setFilters } = useFilterStore();
  const filtersActive = isFiltering(filters);

  return (
    <header
      className="fixed top-0 left-0 right-0 h-[48px] flex items-center gap-2 px-3 border-b select-none"
      style={{
        backgroundColor: 'var(--aurora-bg)',
        borderColor: 'var(--aurora-border)',
        zIndex: 'var(--aurora-z-topbar)',
      }}
    >
      {/* Mobile menu toggle */}
      <button
        onClick={() => setMobileMenuOpen(true)}
        className="md:hidden p-2 rounded-aurora hover:bg-aurora-surface-hover transition-colors duration-120"
        aria-label="Open menu"
      >
        <Menu size={20} className="text-aurora-text-secondary" />
      </button>

      {/* Desktop sidebar toggle */}
      <button
        onClick={toggleSidebar}
        className="hidden md:flex p-2 rounded-aurora hover:bg-aurora-surface-hover transition-colors duration-120"
        aria-label={sidebarState === 'expanded' ? 'Collapse sidebar' : 'Expand sidebar'}
      >
        {sidebarState === 'expanded' ? (
          <SidebarClose size={18} className="text-aurora-text-secondary" />
        ) : (
          <SidebarOpen size={18} className="text-aurora-text-secondary" />
        )}
      </button>

      {/* Logo + Quick add + Media upload — grouped together */}
      <div className="hidden md:flex items-center gap-1.5 mr-2">
        {sidebarState === 'expanded' && (
          <span
            className="text-sm font-semibold tracking-wide mr-1"
            style={{ color: 'var(--aurora-primary)' }}
          >
            Aurora
          </span>
        )}
        {/* Quick add bookmark */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('aurora:open-capture'))}
          className="p-1.5 rounded-lg transition-colors duration-120"
          style={{
            backgroundColor: 'var(--aurora-primary)',
            color: 'var(--aurora-bg)',
          }}
          aria-label="Quick add bookmark"
          title="Add bookmark (Ctrl+N)"
        >
          <Plus size={15} />
        </button>
        {/* Media upload trigger */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('aurora:open-media-upload'))}
          className="p-1.5 rounded-lg text-aurora-text-muted hover:text-aurora-text hover:bg-aurora-surface-hover transition-colors duration-120"
          aria-label="Upload media"
          title="Upload image / video"
        >
          <Upload size={15} />
        </button>
      </div>

      {/* Search bar — with inline filter toggle */}
      <div className="flex-1 max-w-xl flex items-center gap-1.5">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="flex-1 flex items-center gap-2 h-8 px-3 rounded-lg text-sm transition-colors duration-120"
          style={{
            backgroundColor: 'var(--aurora-surface)',
            border: '1px solid var(--aurora-border)',
            color: 'var(--aurora-text-muted)',
          }}
        >
          <Search size={14} />
          <span className="flex-1 text-left aurora-truncate">
            {searchQuery || 'Search bookmarks...'}
          </span>
          <kbd className="hidden sm:inline text-2xs px-1.5 py-0.5 rounded bg-aurora-bg border border-aurora-border font-mono">
            ⌘K
          </kbd>
        </button>
        <div className="relative shrink-0">
          <button
            onClick={toggleFilterBar}
            className={clsx(
              'relative flex items-center justify-center h-8 w-8 rounded-lg transition-colors duration-120',
              filterBarOpen
                ? 'bg-aurora-primary text-aurora-bg'
                : 'text-aurora-text-muted hover:text-aurora-text',
            )}
            style={
              filterBarOpen
                ? undefined
                : { backgroundColor: 'var(--aurora-surface)', border: '1px solid var(--aurora-border)' }
            }
            aria-label="Toggle filters"
            aria-pressed={filterBarOpen}
            title="Filters"
          >
            <SlidersHorizontal size={14} />
            {filtersActive && !filterBarOpen && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-aurora-primary ring-2 ring-aurora-bg" />
            )}
          </button>

          {/* Filter dropdown — lives in the navbar */}
          {filterBarOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setFilterBarOpen(false)} />
              <div
                className="absolute right-0 top-full mt-2 w-[320px] max-w-[90vw] p-3 rounded-xl border shadow-xl z-20"
                style={{
                  backgroundColor: 'var(--aurora-surface)',
                  borderColor: 'var(--aurora-border)',
                }}
              >
                <FilterBar filters={filters} onChange={setFilters} />
              </div>
            </>
          )}
        </div>
      </div>

      {/* View mode toggle (desktop) */}
      <div
        className="hidden lg:flex items-center rounded-lg p-0.5"
        style={{
          backgroundColor: 'var(--aurora-surface)',
          border: '1px solid var(--aurora-border)',
        }}
      >
        {viewModes.map(({ mode, icon: Icon, label }) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={clsx(
              'p-1.5 rounded-md transition-colors duration-120',
              viewMode === mode
                ? 'bg-aurora-primary text-aurora-bg'
                : 'text-aurora-text-muted hover:text-aurora-text'
            )}
            aria-label={label}
            title={label}
          >
            <Icon size={14} />
          </button>
        ))}
      </div>

      {/* Focus mode toggle */}
      <FocusModeToggle />

      {/* Mobile-only quick add (desktop version is next to logo) */}
      <button
        onClick={() => window.dispatchEvent(new CustomEvent('aurora:open-capture'))}
        className="md:hidden p-2 rounded-aurora transition-colors duration-120"
        style={{
          backgroundColor: 'var(--aurora-primary)',
          color: 'var(--aurora-bg)',
        }}
        aria-label="Quick add bookmark"
      >
        <Plus size={16} />
      </button>

      {/* Inspector toggle (desktop) */}
      <button
        onClick={toggleInspector}
        className="hidden lg:flex p-2 rounded-aurora hover:bg-aurora-surface-hover transition-colors duration-120"
        aria-label={inspectorOpen ? 'Close inspector' : 'Open inspector'}
      >
        {inspectorOpen ? (
          <PanelRightClose size={16} className="text-aurora-text-secondary" />
        ) : (
          <PanelRightOpen size={16} className="text-aurora-text-secondary" />
        )}
      </button>
    </header>
  );
}
