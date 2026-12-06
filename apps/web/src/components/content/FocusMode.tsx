// ═══════════════════════════════════════════════════════════════
// Aurora — Focus / Zen Mode
// Minimal distraction-free reading mode
// Esc key (or configurable shortcut) exits on desktop
// ═══════════════════════════════════════════════════════════════

import { useEffect } from 'react';
import { Moon, X } from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';

export function FocusModeToggle() {
  const focusMode = useSettingsStore((s) => s.settings.focusMode);
  const setSetting = useSettingsStore((s) => s.setSetting);

  return (
    <button
      onClick={() => setSetting('focusMode', !focusMode)}
      className={`p-1.5 rounded-lg transition-colors ${
        focusMode
          ? 'bg-aurora-primary/20 text-aurora-primary'
          : 'text-aurora-text-muted hover:text-aurora-text hover:bg-aurora-surface-hover'
      }`}
      title={focusMode ? 'Exit focus mode (Esc)' : 'Enter focus mode'}
    >
      <Moon size={16} />
    </button>
  );
}

export function FocusModeOverlay() {
  const focusMode = useSettingsStore((s) => s.settings.focusMode);
  const setSetting = useSettingsStore((s) => s.setSetting);

  // ── Keyboard shortcut: Esc exits focus mode ──
  useEffect(() => {
    if (!focusMode) return;

    function handleKeyDown(e: KeyboardEvent) {
      // Escape exits focus mode (don't interfere with modals/inputs)
      if (e.key === 'Escape') {
        const target = e.target as HTMLElement;
        const isInput =
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable;

        // If user is typing in an input, let the input handle Escape first
        if (isInput) return;

        e.preventDefault();
        e.stopPropagation();
        setSetting('focusMode', false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusMode, setSetting]);

  if (!focusMode) return null;

  return (
    <div className="fixed top-3 right-3 z-50">
      <button
        onClick={() => setSetting('focusMode', false)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-aurora-surface/80 backdrop-blur-sm border border-aurora-border text-xs text-aurora-text-muted hover:text-aurora-text transition-colors"
      >
        <Moon size={12} className="text-aurora-primary" />
        Focus mode
        <kbd className="hidden sm:inline text-2xs px-1 py-0.5 rounded bg-aurora-bg border border-aurora-border font-mono ml-1">
          Esc
        </kbd>
        <X size={12} />
      </button>
    </div>
  );
}
