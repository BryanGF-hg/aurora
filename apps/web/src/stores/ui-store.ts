import { create } from 'zustand';

export type SidebarState = 'expanded' | 'collapsed' | 'hidden';
export type Theme = 'dark' | 'light' | 'system';
export type Density = 'compact' | 'normal' | 'comfortable';
export type ViewMode = 'list' | 'cards' | 'headlines' | 'moodboard' | 'eagle-eye';

// ── Persisted view mode ──────────────────────────────────────
const VIEW_MODE_KEY = 'aurora-view-mode';
const VIEW_MODES: ViewMode[] = ['list', 'cards', 'headlines', 'moodboard', 'eagle-eye'];
const SIDEBAR_STATE_KEY = 'aurora-sidebar-state';
const SIDEBAR_STATES: SidebarState[] = ['expanded', 'collapsed', 'hidden'];

function loadViewMode(): ViewMode {
  try {
    const stored = localStorage.getItem(VIEW_MODE_KEY);
    if (stored && (VIEW_MODES as string[]).includes(stored)) return stored as ViewMode;
  } catch {
    /* localStorage unavailable */
  }
  return 'cards';
}

export function hasStoredViewMode(): boolean {
  try { return localStorage.getItem(VIEW_MODE_KEY) !== null; } catch { return false; }
}

function loadSidebarState(): SidebarState {
  try {
    const stored = localStorage.getItem(SIDEBAR_STATE_KEY);
    if (stored && SIDEBAR_STATES.includes(stored as SidebarState)) return stored as SidebarState;
  } catch {
    /* localStorage unavailable */
  }
  return 'expanded';
}

export function hasStoredSidebarState(): boolean {
  try { return localStorage.getItem(SIDEBAR_STATE_KEY) !== null; } catch { return false; }
}

interface UIState {
  // Sidebar
  sidebarState: SidebarState;
  setSidebarState: (state: SidebarState) => void;
  toggleSidebar: () => void;

  // Theme
  theme: Theme;
  setTheme: (theme: Theme) => void;

  // Density
  density: Density;
  setDensity: (density: Density) => void;

  // View mode
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;

  // Inspector
  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;

  // Mobile
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;

  // Command palette
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Filter bar (lives under the search bar, toggled from it)
  filterBarOpen: boolean;
  setFilterBarOpen: (open: boolean) => void;
  toggleFilterBar: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  // Sidebar
  sidebarState: loadSidebarState(),
  setSidebarState: (sidebarState) => {
    try { localStorage.setItem(SIDEBAR_STATE_KEY, sidebarState); } catch { /* ignore */ }
    set({ sidebarState });
  },
  toggleSidebar: () =>
    set((state) => {
      const sidebarState = state.sidebarState === 'expanded' ? 'collapsed' : 'expanded';
      try { localStorage.setItem(SIDEBAR_STATE_KEY, sidebarState); } catch { /* ignore */ }
      return { sidebarState };
    }),

  // Theme
  theme: 'dark',
  setTheme: (theme) => {
    const resolved =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme;
    document.documentElement.setAttribute('data-theme', resolved);
    set({ theme });
  },

  // Density
  density: 'normal',
  setDensity: (density) => set({ density }),

  // View mode (persisted across reloads)
  viewMode: loadViewMode(),
  setViewMode: (viewMode) => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {
      /* ignore */
    }
    set({ viewMode });
  },

  // Inspector
  inspectorOpen: false,
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  toggleInspector: () =>
    set((state) => ({ inspectorOpen: !state.inspectorOpen })),

  // Mobile
  mobileMenuOpen: false,
  setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),

  // Command palette
  commandPaletteOpen: false,
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),

  // Search
  searchQuery: '',
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  // Filter bar
  filterBarOpen: false,
  setFilterBarOpen: (filterBarOpen) => set({ filterBarOpen }),
  toggleFilterBar: () =>
    set((state) => ({ filterBarOpen: !state.filterBarOpen })),
}));
