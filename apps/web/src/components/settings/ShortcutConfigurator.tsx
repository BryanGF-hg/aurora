// ═══════════════════════════════════════════════════════════════
// Aurora — Configurable Keyboard Shortcuts
// Capture key combos, Backspace to clear a binding
// ═══════════════════════════════════════════════════════════════

import { useState, useCallback, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import clsx from 'clsx';

// ── Default shortcut definitions ───────────────────────────
export interface ShortcutDef {
  id: string;
  label: string;
  defaultKeys: string[];
  category: string;
}

export const DEFAULT_SHORTCUTS: ShortcutDef[] = [
  // General
  { id: 'command-palette', label: 'Open command palette', defaultKeys: ['Ctrl+K'], category: 'General' },
  { id: 'quick-capture', label: 'Quick capture', defaultKeys: ['Ctrl+N'], category: 'General' },
  { id: 'focus-search', label: 'Focus search', defaultKeys: ['/'], category: 'General' },
  { id: 'close-panel', label: 'Close panel / clear', defaultKeys: ['Escape'], category: 'General' },

  // Navigation
  { id: 'move-down', label: 'Move down', defaultKeys: ['j'], category: 'Navigation' },
  { id: 'move-up', label: 'Move up', defaultKeys: ['k'], category: 'Navigation' },
  { id: 'jump-top', label: 'Jump to top', defaultKeys: ['g', 'g'], category: 'Navigation' },
  { id: 'jump-bottom', label: 'Jump to bottom', defaultKeys: ['G'], category: 'Navigation' },

  // Bookmark actions
  { id: 'open-inspector', label: 'Open inspector', defaultKeys: ['Enter'], category: 'Actions' },
  { id: 'toggle-select', label: 'Toggle selection', defaultKeys: ['Space'], category: 'Actions' },
  { id: 'toggle-favorite', label: 'Toggle favorite', defaultKeys: ['x'], category: 'Actions' },
  { id: 'open-url', label: 'Open URL in new tab', defaultKeys: ['o'], category: 'Actions' },
];

// ── Key capture helper ──────────────────────────────────────
function keysToDisplay(keys: string[]): string {
  return keys.join(' then ');
}

function eventToKey(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey && e.key !== 'Shift') parts.push('Shift');

  const key = e.key;
  if (['Control', 'Meta', 'Alt', 'Shift'].includes(key)) return '';
  if (key === ' ') parts.push('Space');
  else if (key.length === 1) parts.push(key);
  else parts.push(key); // Enter, Escape, ArrowUp, etc.

  return parts.join('+');
}

// ── Kbd display ─────────────────────────────────────────────
function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="min-w-[22px] text-center px-1.5 py-0.5 rounded-md text-2xs font-mono bg-aurora-surface border border-aurora-border text-aurora-text-secondary">
      {children}
    </kbd>
  );
}

// ── Single shortcut row ─────────────────────────────────────
function ShortcutRow({
  def,
  customKeys,
  onCapture,
  onClear,
  onReset,
  isCapturing,
  onStartCapture,
}: {
  def: ShortcutDef;
  customKeys: string[] | undefined;
  onCapture: (keys: string[]) => void;
  onClear: () => void;
  onReset: () => void;
  isCapturing: boolean;
  onStartCapture: () => void;
}) {
  const displayKeys = customKeys ?? def.defaultKeys;
  const isCustomized = !!customKeys;
  const captureRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isCapturing) return;

    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Backspace clears binding
      if (e.key === 'Backspace') {
        onClear();
        return;
      }

      const combo = eventToKey(e);
      if (!combo) return; // modifier-only press
      onCapture([combo]);
    };

    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [isCapturing, onCapture, onClear]);

  // Auto-focus when capturing
  useEffect(() => {
    if (isCapturing && captureRef.current) {
      captureRef.current.focus();
    }
  }, [isCapturing]);

  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-aurora-text-secondary">{def.label}</span>
      <div className="flex items-center gap-2">
        <button
          ref={captureRef}
          onClick={onStartCapture}
          className={clsx(
            'flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-all min-w-[80px] justify-center',
            isCapturing
              ? 'bg-aurora-primary/20 border border-aurora-primary text-aurora-primary animate-pulse'
              : 'bg-aurora-surface border border-aurora-border hover:border-aurora-border-strong',
          )}
        >
          {isCapturing ? (
            <span className="text-2xs">Press a key…</span>
          ) : displayKeys.length === 0 ? (
            <span className="text-aurora-text-muted">None</span>
          ) : (
            displayKeys.map((k, i) => <Kbd key={i}>{k}</Kbd>)
          )}
        </button>
        {isCustomized && (
          <button
            onClick={onReset}
            className="p-1 rounded hover:bg-aurora-surface-hover"
            title="Reset to default"
          >
            <RotateCcw size={12} className="text-aurora-text-muted" />
          </button>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Main component
// ═══════════════════════════════════════════════════════════════

export function ShortcutConfigurator() {
  const { settings, setSetting } = useSettingsStore();
  const customShortcuts = settings.customShortcuts;
  const [capturingId, setCapturingId] = useState<string | null>(null);

  const setCustomKey = useCallback(
    (id: string, keys: string[]) => {
      const next = { ...customShortcuts, [id]: keys };
      setSetting('customShortcuts', next);
      setCapturingId(null);
    },
    [customShortcuts, setSetting],
  );

  const clearKey = useCallback(
    (id: string) => {
      const next = { ...customShortcuts, [id]: [] };
      setSetting('customShortcuts', next);
      setCapturingId(null);
    },
    [customShortcuts, setSetting],
  );

  const resetKey = useCallback(
    (id: string) => {
      const next = { ...customShortcuts };
      delete next[id];
      setSetting('customShortcuts', next);
    },
    [customShortcuts, setSetting],
  );

  // Click elsewhere to cancel capture
  useEffect(() => {
    if (!capturingId) return;
    const handler = (e: MouseEvent) => {
      // If clicking outside capture button, cancel
      const target = e.target as HTMLElement;
      if (!target.closest('[data-shortcut-capture]')) {
        setCapturingId(null);
      }
    };
    // Delay to avoid immediate cancel from the click that started capture
    const timer = setTimeout(() => {
      window.addEventListener('click', handler);
    }, 100);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', handler);
    };
  }, [capturingId]);

  // Group shortcuts by category
  const categories = [...new Set(DEFAULT_SHORTCUTS.map((s) => s.category))];

  return (
    <div className="space-y-5 pt-1" data-shortcut-capture>
      {categories.map((cat) => (
        <div key={cat}>
          <p className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted mb-2">
            {cat}
          </p>
          <div className="space-y-0.5">
            {DEFAULT_SHORTCUTS.filter((s) => s.category === cat).map((def) => (
              <ShortcutRow
                key={def.id}
                def={def}
                customKeys={customShortcuts[def.id]}
                isCapturing={capturingId === def.id}
                onStartCapture={() => setCapturingId(def.id)}
                onCapture={(keys) => setCustomKey(def.id, keys)}
                onClear={() => clearKey(def.id)}
                onReset={() => resetKey(def.id)}
              />
            ))}
          </div>
        </div>
      ))}

      <div className="pt-2 space-y-1">
        <p className="text-2xs text-aurora-text-muted">
          Click a binding, then press a key combo to change it.
        </p>
        <p className="text-2xs text-aurora-text-muted">
          Press <Kbd>Backspace</Kbd> to clear a binding.
        </p>
      </div>
    </div>
  );
}
