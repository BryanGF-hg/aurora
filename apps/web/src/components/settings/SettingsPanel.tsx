// ═══════════════════════════════════════════════════════════════
// Aurora — Settings Panel (Phase 4)
// Full-page settings with all AppSettings options
// ═══════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import {
  X,
  Palette,
  HardDrive,
  Cloud,
  Sparkles,
  RotateCcw,
  ChevronRight,
  Eye,
  EyeOff,
  Monitor,
  Moon,
  Sun,
  Keyboard,
  User,
  MousePointer,
  Download,
  BarChart3,
  Layout,
  Share2,
  Accessibility,
  PanelRightClose,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import { useSyncStore } from '@/stores/sync-store';
import { usePreviewStore } from '@/stores/preview-store';
import { RefreshCw, Check, AlertCircle, ImageOff } from 'lucide-react';
import { ActionButtonConfigurator } from './ActionButtonConfigurator';
import { ShortcutConfigurator } from './ShortcutConfigurator';
import { InspectorConfigurator } from './InspectorConfigurator';
import { AccountSection } from './AccountSection';
import { BackupSection } from './BackupSection';
import { StatsSection } from './StatsSection';
import { WorkspacesSection } from './WorkspacesSection';
import { SharingSection } from './SharingSection';
import { AccessibilitySection } from './AccessibilitySection';
import type {
  ThemeMode,
  DensityMode,
  ViewMode,
  CoverPosition,
  SortField,
  SortDirection,
  SidebarMode,
  CardVisibility,
  FontSize,
  BookmarkClickAction,
} from '@/types';
import { getAvailableLocales, setLocale } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n';
import clsx from 'clsx';

// ── Section config ─────────────────────────────────────────
type SectionId = 'appearance' | 'inspector' | 'actions' | 'shortcuts' | 'storage' | 'backups' | 'sharing' | 'account' | 'stats' | 'workspaces' | 'accessibility' | 'sync' | 'ai';

const sections: { id: SectionId; label: string; icon: typeof Palette; keywords: string }[] = [
  { id: 'appearance', label: 'Appearance', icon: Palette, keywords: 'theme dark light font size density default view cover position sidebar sort sorting direction tema fuente orden' },
  { id: 'inspector', label: 'Inspector', icon: PanelRightClose, keywords: 'inspector panel right sidebar sections reorder hide show delete drag secciones panel derecho personalizar' },
  { id: 'actions', label: 'Actions', icon: MousePointer, keywords: 'action buttons toolbar hover bookmark click drag configurar acciones botones' },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard, keywords: 'keyboard shortcuts keys bindings atajos teclado configurable custom' },
  { id: 'storage', label: 'Storage', icon: HardDrive, keywords: 'trash retention storage limit archive cache broken previews almacenamiento papelera' },
  { id: 'backups', label: 'Backups', icon: Download, keywords: 'backup export download html json csv respaldo exportar' },
  { id: 'sharing', label: 'Sharing', icon: Share2, keywords: 'share link public private compartir enlace público privado tracking' },
  { id: 'account', label: 'Account', icon: User, keywords: 'account profile name email avatar user cuenta perfil nombre' },
  { id: 'stats', label: 'Statistics', icon: BarChart3, keywords: 'stats statistics dashboard heatmap chart analytics estadísticas gráfico panel' },
  { id: 'workspaces', label: 'Workspaces', icon: Layout, keywords: 'workspace smart rules ifttt automation read later reminder espacio trabajo reglas automatización leer después' },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility, keywords: 'accessibility a11y contrast motion reduce font low bandwidth accesibilidad contraste movimiento ancho de banda' },
  { id: 'sync', label: 'Sync', icon: Cloud, keywords: 'sync server sincronizar servidor' },
  { id: 'ai', label: 'AI', icon: Sparkles, keywords: 'ai auto tag model ollama inteligencia' },
];

// ── Reusable sub-components ────────────────────────────────
function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm text-aurora-text">{label}</p>
        {description && (
          <p className="text-2xs text-aurora-text-muted mt-0.5">{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; icon?: typeof Sun }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-lg p-0.5 bg-aurora-surface border border-aurora-border">
      {options.map((opt) => {
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={clsx(
              'px-2.5 py-1 text-xs rounded-md transition-colors flex items-center gap-1.5',
              value === opt.value
                ? 'bg-aurora-primary/20 text-aurora-primary font-medium'
                : 'text-aurora-text-muted hover:text-aurora-text',
            )}
          >
            {Icon && <Icon size={12} />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative w-9 h-5 rounded-full transition-colors',
        checked ? 'bg-aurora-primary' : 'bg-aurora-surface-hover',
      )}
    >
      <span
        className={clsx(
          'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform',
          checked && 'translate-x-4',
        )}
      />
    </button>
  );
}

function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (!isNaN(n) && n >= min && n <= max) onChange(n);
        }}
        min={min}
        max={max}
        step={step}
        className="w-20 px-2 py-1 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text text-right outline-none focus:border-aurora-primary"
      />
      {suffix && (
        <span className="text-2xs text-aurora-text-muted">{suffix}</span>
      )}
    </div>
  );
}

// ── Visibility toggles ────────────────────────────────────
const visibilityKeys: { key: keyof CardVisibility; label: string }[] = [
  { key: 'cover', label: 'Cover image' },
  { key: 'title', label: 'Title' },
  { key: 'description', label: 'Description' },
  { key: 'note', label: 'Note' },
  { key: 'tags', label: 'Tags' },
  { key: 'highlights', label: 'Highlights' },
  { key: 'url', label: 'URL' },
  { key: 'date', label: 'Date' },
];

// ═══════════════════════════════════════════════════════════════
// Main component
// ═══════════════════════════════════════════════════════════════

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { settings, setSetting, setCardVisibility, resetSection } =
    useSettingsStore();
  const [activeSection, setActiveSection] = useState<SectionId>('appearance');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const visibleSections = q
    ? sections.filter((s) => (s.label + ' ' + s.keywords).toLowerCase().includes(q))
    : sections;

  // Listen for custom event from CommandPalette
  useEffect(() => {
    const handler = () => {
      /* panel is already open if we're here */
    };
    window.addEventListener('aurora:open-settings', handler);
    return () => window.removeEventListener('aurora:open-settings', handler);
  }, []);

  return (
    <div
      className="fixed inset-0 flex"
      style={{ zIndex: 'var(--aurora-z-modal, 50)' }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel — fullscreen on mobile, centered modal on desktop */}
      <div
        className="relative flex flex-col md:flex-row
          w-full h-full md:w-[90%] md:max-w-[720px] md:h-auto md:max-h-[80vh]
          md:mx-auto md:my-auto md:rounded-xl md:border overflow-hidden"
        style={{
          backgroundColor: 'var(--aurora-bg)',
          borderColor: 'var(--aurora-border)',
        }}
      >
        {/* Sidebar nav */}
        <nav
          className="w-full md:w-48 shrink-0 border-b md:border-b-0 md:border-r p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible"
          style={{ borderColor: 'var(--aurora-border)' }}
        >
          <div className="hidden md:flex items-center justify-between px-2 py-2 mb-1">
            <h2 className="text-sm font-semibold text-aurora-text">Settings</h2>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-aurora-surface-hover"
            >
              <X size={14} className="text-aurora-text-muted" />
            </button>
          </div>
          {/* Mobile close */}
          <button
            onClick={onClose}
            className="md:hidden p-1.5 rounded hover:bg-aurora-surface-hover shrink-0"
          >
            <X size={14} className="text-aurora-text-muted" />
          </button>

          {/* Settings search */}
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              const first = sections.find((s) =>
                (s.label + ' ' + s.keywords).toLowerCase().includes(e.target.value.trim().toLowerCase()),
              );
              if (first && e.target.value.trim()) setActiveSection(first.id);
            }}
            placeholder="Search settings…"
            className="hidden md:block w-full mb-1 px-2.5 py-1.5 text-xs rounded-md bg-aurora-surface border border-aurora-border text-aurora-text placeholder:text-aurora-text-muted outline-none focus:border-aurora-primary"
          />

          {visibleSections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={clsx(
                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors',
                activeSection === id
                  ? 'bg-aurora-primary/15 text-aurora-primary font-medium'
                  : 'text-aurora-text-secondary hover:bg-aurora-surface-hover',
              )}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </nav>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto aurora-scrollable p-4 md:p-6">
          {/* Section header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-aurora-text capitalize">
              {activeSection}
            </h3>
            {!['shortcuts', 'backups'].includes(activeSection) && (
              <button
                onClick={() => {
                  const resetMap: Record<string, Parameters<typeof resetSection>[0]> = {
                    appearance: 'appearance',
                    actions: 'shortcuts',   // actions + shortcuts share resetSection('shortcuts')
                    storage: 'storage',
                    account: 'account',
                    sync: 'sync',
                    ai: 'ai',
                  };
                  const key = resetMap[activeSection];
                  if (key) resetSection(key);
                }}
                className="flex items-center gap-1 text-2xs text-aurora-text-muted hover:text-aurora-accent transition-colors"
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--aurora-border)' }}>
            {/* ── Appearance ─────────────────────────── */}
            {activeSection === 'appearance' && (
              <>
                <SettingRow label="Theme" description="Color scheme">
                  <SegmentedControl<ThemeMode>
                    value={settings.theme}
                    onChange={(v) => setSetting('theme', v)}
                    options={[
                      { value: 'dark', label: 'Dark', icon: Moon },
                      { value: 'light', label: 'Light', icon: Sun },
                      { value: 'system', label: 'System', icon: Monitor },
                    ]}
                  />
                </SettingRow>

                <SettingRow label="Density" description="Content spacing">
                  <SegmentedControl<DensityMode>
                    value={settings.density}
                    onChange={(v) => setSetting('density', v)}
                    options={[
                      { value: 'compact', label: 'Compact' },
                      { value: 'normal', label: 'Normal' },
                      { value: 'comfortable', label: 'Comfy' },
                    ]}
                  />
                </SettingRow>

                <SettingRow label="Font size" description="Interface text scale">
                  <SegmentedControl<FontSize>
                    value={settings.fontSize}
                    onChange={(v) => setSetting('fontSize', v)}
                    options={[
                      { value: 'sm', label: 'Small' },
                      { value: 'md', label: 'Medium' },
                      { value: 'lg', label: 'Large' },
                    ]}
                  />
                </SettingRow>

                <SettingRow label="On bookmark click" description="What a single click does">
                  <SegmentedControl<BookmarkClickAction>
                    value={settings.bookmarkClickAction}
                    onChange={(v) => setSetting('bookmarkClickAction', v)}
                    options={[
                      { value: 'inspector', label: 'Inspector' },
                      { value: 'preview', label: 'Preview' },
                      { value: 'newtab', label: 'New tab' },
                    ]}
                  />
                </SettingRow>

                <SettingRow label="Default view" description="Preferred layout">
                  <SegmentedControl<ViewMode>
                    value={settings.defaultViewMode}
                    onChange={(v) => setSetting('defaultViewMode', v)}
                    options={[
                      { value: 'list', label: 'List' },
                      { value: 'cards', label: 'Cards' },
                      { value: 'headlines', label: 'Headlines' },
                      { value: 'moodboard', label: 'Mood' },
                      { value: 'eagle-eye', label: 'Eagle' },
                    ]}
                  />
                </SettingRow>

                <SettingRow label="Cover position" description="Image placement on cards">
                  <SegmentedControl<CoverPosition>
                    value={settings.coverPosition}
                    onChange={(v) => setSetting('coverPosition', v)}
                    options={[
                      { value: 'top', label: 'Top' },
                      { value: 'left', label: 'Left' },
                      { value: 'right', label: 'Right' },
                    ]}
                  />
                </SettingRow>

                <SettingRow label="Sidebar" description="Sidebar display mode">
                  <SegmentedControl<SidebarMode>
                    value={settings.sidebarMode}
                    onChange={(v) => setSetting('sidebarMode', v)}
                    options={[
                      { value: 'expanded', label: 'Full' },
                      { value: 'collapsed', label: 'Icons' },
                      { value: 'hidden', label: 'Hidden' },
                    ]}
                  />
                </SettingRow>

                <SettingRow
                  label="Thumbnail size"
                  description={`Eagle-eye zoom: ${settings.thumbnailSize}px`}
                >
                  <input
                    type="range"
                    min={40}
                    max={320}
                    step={8}
                    value={settings.thumbnailSize}
                    onChange={(e) =>
                      setSetting('thumbnailSize', Number(e.target.value))
                    }
                    className="w-28 accent-aurora-primary"
                  />
                </SettingRow>

                {/* Card visibility toggles */}
                <div className="py-3">
                  <p className="text-sm text-aurora-text mb-2">Card visibility</p>
                  <p className="text-2xs text-aurora-text-muted mb-3">
                    Toggle which fields appear on bookmark cards
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    {visibilityKeys.map(({ key, label }) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 cursor-pointer group"
                      >
                        <Toggle
                          checked={settings.cardVisibility[key]}
                          onChange={(v) => setCardVisibility(key, v)}
                        />
                        <span className="text-xs text-aurora-text-secondary group-hover:text-aurora-text transition-colors">
                          {label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Sorting (merged into Appearance) */}
                <SettingRow label="Sort by" description="Default field for ordering">
                  <select
                    value={settings.sortField}
                    onChange={(e) =>
                      setSetting('sortField', e.target.value as SortField)
                    }
                    className="px-2 py-1.5 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text outline-none focus:border-aurora-primary"
                  >
                    <option value="createdAt">Date added</option>
                    <option value="updatedAt">Last modified</option>
                    <option value="title">Title</option>
                    <option value="domain">Domain</option>
                    <option value="lastVisitedAt">Last visited</option>
                    <option value="sortOrder">Manual order</option>
                  </select>
                </SettingRow>

                <SettingRow label="Direction">
                  <SegmentedControl<SortDirection>
                    value={settings.sortDirection}
                    onChange={(v) => setSetting('sortDirection', v)}
                    options={[
                      { value: 'asc', label: 'A→Z / Old→New' },
                      { value: 'desc', label: 'Z→A / New→Old' },
                    ]}
                  />
                </SettingRow>

                <SettingRow label="Language" description="Interface language">
                  <select
                    value={settings.locale}
                    onChange={(e) => {
                      const loc = e.target.value as Locale;
                      setSetting('locale', loc);
                      setLocale(loc);
                    }}
                    className="px-2 py-1.5 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text outline-none focus:border-aurora-primary"
                  >
                    {getAvailableLocales().map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </SettingRow>
              </>
            )}

            {/* ── Storage ────────────────────────────── */}
            {activeSection === 'storage' && (
              <>
                <SettingRow
                  label="Trash retention"
                  description="Days before auto-deleting trashed items (0 = never)"
                >
                  <NumberInput
                    value={settings.trashRetentionDays}
                    onChange={(v) => setSetting('trashRetentionDays', v)}
                    min={0}
                    max={365}
                    suffix="days"
                  />
                </SettingRow>

                <SettingRow
                  label="Local storage limit"
                  description="Max IndexedDB usage for archives"
                >
                  <NumberInput
                    value={settings.maxLocalStorageMB}
                    onChange={(v) => setSetting('maxLocalStorageMB', v)}
                    min={50}
                    max={5000}
                    step={50}
                    suffix="MB"
                  />
                </SettingRow>

                <RegeneratePreviews />

                <div className="py-3">
                  <button
                    className="text-xs text-aurora-accent hover:text-aurora-accent/80 transition-colors"
                    onClick={() => {
                      if (confirm('Clear all archived page data?')) {
                        // Will be wired to archiveStore.clearAll()
                      }
                    }}
                  >
                    Clear web archive cache
                  </button>
                </div>
              </>
            )}

            {/* ── Sync ───────────────────────────────── */}
            {activeSection === 'sync' && (
              <>
                <SettingRow
                  label="Sync enabled"
                  description="Sync bookmarks with a remote server"
                >
                  <Toggle
                    checked={settings.syncEnabled}
                    onChange={(v) => setSetting('syncEnabled', v)}
                  />
                </SettingRow>

                <SettingRow label="Server URL" description="Your self-hosted sync server">
                  <input
                    type="text"
                    value={settings.syncServerUrl}
                    onChange={(e) => setSetting('syncServerUrl', e.target.value)}
                    placeholder="http://localhost:4319"
                    disabled={!settings.syncEnabled}
                    className={clsx(
                      'w-48 px-2 py-1.5 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text placeholder:text-aurora-text-muted outline-none focus:border-aurora-primary',
                      !settings.syncEnabled && 'opacity-50 cursor-not-allowed',
                    )}
                  />
                </SettingRow>

                <SyncControls enabled={settings.syncEnabled} />
              </>
            )}

            {/* ── AI ─────────────────────────────────── */}
            {activeSection === 'ai' && (
              <>
                <SettingRow
                  label="Auto-tag bookmarks"
                  description="Use AI to automatically suggest tags"
                >
                  <Toggle
                    checked={settings.aiAutoTag}
                    onChange={(v) => setSetting('aiAutoTag', v)}
                  />
                </SettingRow>

                <SettingRow label="AI model" description="Model used for tagging & summaries">
                  <input
                    type="text"
                    value={settings.aiModel}
                    onChange={(e) => setSetting('aiModel', e.target.value)}
                    placeholder="llama3.2"
                    disabled={!settings.aiAutoTag}
                    className={clsx(
                      'w-40 px-2 py-1.5 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text placeholder:text-aurora-text-muted outline-none focus:border-aurora-primary',
                      !settings.aiAutoTag && 'opacity-50 cursor-not-allowed',
                    )}
                  />
                </SettingRow>

                <div className="py-3 px-2 rounded-lg bg-aurora-surface/50 mt-2">
                  <p className="text-2xs text-aurora-text-muted italic">
                    🤖 AI features require a local Ollama server or remote API
                    endpoint. These will be enabled in a future phase.
                  </p>
                </div>
              </>
            )}

            {/* ── Inspector (right panel customization) ── */}
            {activeSection === 'inspector' && <InspectorConfigurator />}

            {/* ── Actions (configurable toolbar) ──── */}
            {activeSection === 'actions' && <ActionButtonConfigurator />}

            {/* ── Shortcuts (configurable bindings) ── */}
            {activeSection === 'shortcuts' && <ShortcutConfigurator />}

            {/* ── Backups ───────────────────────────── */}
            {activeSection === 'backups' && <BackupSection />}

            {/* ── Sharing ──────────────────────────── */}
            {activeSection === 'sharing' && <SharingSection />}

            {/* ── Account ───────────────────────────── */}
            {activeSection === 'account' && <AccountSection />}

            {/* ── Statistics ────────────────────────── */}
            {activeSection === 'stats' && <StatsSection />}

            {/* ── Workspaces + Smart Rules ─────────── */}
            {activeSection === 'workspaces' && <WorkspacesSection />}

            {/* ── Accessibility ─────────────────────── */}
            {activeSection === 'accessibility' && <AccessibilitySection />}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Kbd display (kept for SyncControls etc.) ──────────────────
function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="min-w-[22px] text-center px-1.5 py-0.5 rounded-md text-2xs font-mono bg-aurora-surface border border-aurora-border text-aurora-text-secondary">
      {children}
    </kbd>
  );
}

function RegeneratePreviews() {
  const { brokenIds, regenerating, scanning, scanProgress, lastResult, lastScanResult, regenerateBroken, scanMissingCovers } = usePreviewStore();
  const count = brokenIds.size;
  return (
    <div className="py-3 border-t space-y-3" style={{ borderColor: 'var(--aurora-border)' }}>
      {/* Broken previews */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-aurora-text">Broken image previews</p>
          <p className="text-2xs text-aurora-text-muted">
            {count > 0 ? `${count} preview${count === 1 ? '' : 's'} failed to load` : 'No broken previews detected'}
            {lastResult && ` · last run: ${lastResult.fixed} refetched, ${lastResult.fallback} placeholder`}
          </p>
        </div>
        <button
          onClick={() => regenerateBroken()}
          disabled={regenerating || count === 0}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-aurora-surface-hover text-aurora-text-secondary hover:text-aurora-text disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {regenerating ? <RefreshCw size={13} className="animate-spin" /> : <ImageOff size={13} />}
          {regenerating ? 'Regenerating…' : 'Regenerate'}
        </button>
      </div>

      {/* Scan missing covers */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-aurora-text">Fetch missing covers</p>
          <p className="text-2xs text-aurora-text-muted">
            {scanning && scanProgress
              ? `Scanning… ${scanProgress.done}/${scanProgress.total}`
              : lastScanResult
                ? `Last scan: ${lastScanResult.updated} updated, ${lastScanResult.failed} failed (${lastScanResult.total} checked)`
                : 'Populate cover images for bookmarks that are missing one'}
          </p>
        </div>
        <button
          onClick={() => scanMissingCovers()}
          disabled={scanning}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-aurora-surface-hover text-aurora-text-secondary hover:text-aurora-text disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {scanning ? <RefreshCw size={13} className="animate-spin" /> : <ImageOff size={13} />}
          {scanning ? 'Scanning…' : 'Fetch covers'}
        </button>
      </div>
    </div>
  );
}

function SyncControls({ enabled }: { enabled: boolean }) {
  const { status, lastSyncedAt, lastError, lastResult, syncNow } = useSyncStore();
  const busy = status === 'syncing';

  const lastSyncedLabel =
    lastSyncedAt > 0 ? new Date(lastSyncedAt).toLocaleString() : 'never';

  return (
    <div className="mt-2 space-y-3">
      <div className="flex items-center gap-3">
        <button
          onClick={() => syncNow()}
          disabled={!enabled || busy}
          className={clsx(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
            'bg-aurora-primary text-aurora-bg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed',
          )}
        >
          <RefreshCw size={14} className={busy ? 'animate-spin' : undefined} />
          {busy ? 'Syncing…' : 'Sync now'}
        </button>
        {status === 'ok' && (
          <span className="flex items-center gap-1 text-xs text-aurora-primary">
            <Check size={13} />
            {lastResult ? `↓${lastResult.pulled} ↑${lastResult.pushed}` : 'Synced'}
          </span>
        )}
        {status === 'error' && (
          <span className="flex items-center gap-1 text-xs text-aurora-danger">
            <AlertCircle size={13} />
            Failed
          </span>
        )}
      </div>

      {status === 'error' && lastError && (
        <p className="text-2xs text-aurora-danger">{lastError}</p>
      )}

      <p className="text-2xs text-aurora-text-muted">
        Last synced: {lastSyncedLabel}
      </p>

      <div className="py-3 px-2 rounded-lg bg-aurora-surface/50">
        <p className="text-2xs text-aurora-text-muted italic">
          Sync is optional and local-first. Run your own server
          (<span className="font-mono">apps/server</span>) and point the URL above at it.
          Records merge with last-write-wins.
        </p>
      </div>
    </div>
  );
}

