// ═══════════════════════════════════════════════════════════════
// Aurora — Focus / Zen Mode
// Minimal distraction-free reading mode
// ═══════════════════════════════════════════════════════════════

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
      title={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
    >
      <Moon size={16} />
    </button>
  );
}

export function FocusModeOverlay() {
  const focusMode = useSettingsStore((s) => s.settings.focusMode);
  const setSetting = useSettingsStore((s) => s.setSetting);

  if (!focusMode) return null;

  return (
    <div className="fixed top-3 right-3 z-50">
      <button
        onClick={() => setSetting('focusMode', false)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-aurora-surface/80 backdrop-blur-sm border border-aurora-border text-xs text-aurora-text-muted hover:text-aurora-text transition-colors"
      >
        <Moon size={12} className="text-aurora-primary" />
        Focus mode
        <X size={12} />
      </button>
    </div>
  );
}
