// ═══════════════════════════════════════════════════════════════
// Aurora — Accessibility + Low-bandwidth mode (Block D)
// ═══════════════════════════════════════════════════════════════

import { useState } from 'react';
import {
  Accessibility,
  Type,
  Contrast,
  MonitorSmartphone,
  Wifi,
  WifiOff,
  Eye,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';

function ToggleRow({
  label,
  desc,
  value,
  onChange,
}: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <div>
        <p className="text-sm text-aurora-text">{label}</p>
        <p className="text-2xs text-aurora-text-muted">{desc}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`w-8 h-4 rounded-full transition-colors shrink-0 mt-0.5 ${
          value ? 'bg-aurora-primary' : 'bg-aurora-surface-hover'
        }`}
      >
        <div
          className={`w-3 h-3 rounded-full bg-white transition-transform ${
            value ? 'translate-x-4.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export function AccessibilitySection() {
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [screenReaderHints, setScreenReaderHints] = useState(true);

  // Apply changes via CSS custom properties
  const applyReduceMotion = (v: boolean) => {
    setReduceMotion(v);
    document.documentElement.style.setProperty(
      '--aurora-transition-speed',
      v ? '0ms' : '120ms',
    );
  };

  const applyHighContrast = (v: boolean) => {
    setHighContrast(v);
    document.documentElement.classList.toggle('aurora-high-contrast', v);
  };

  const applyLargeText = (v: boolean) => {
    setLargeText(v);
    document.documentElement.style.fontSize = v ? '18px' : '';
  };

  const applyLowBandwidth = (v: boolean) => {
    setLowBandwidth(v);
    document.documentElement.classList.toggle('aurora-low-bandwidth', v);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Accessibility size={14} className="text-aurora-primary" />
        <span className="text-sm font-medium text-aurora-text">Accessibility</span>
      </div>

      <div
        className="rounded-lg border p-3 space-y-1 divide-y"
        style={{
          backgroundColor: 'var(--aurora-surface)',
          borderColor: 'var(--aurora-border)',
          divideColor: 'var(--aurora-border)',
        }}
      >
        <ToggleRow
          label="Reduce motion"
          desc="Disable animations and transitions"
          value={reduceMotion}
          onChange={applyReduceMotion}
        />
        <ToggleRow
          label="High contrast"
          desc="Increase border and text contrast"
          value={highContrast}
          onChange={applyHighContrast}
        />
        <ToggleRow
          label="Large text"
          desc="Increase base font size to 18px"
          value={largeText}
          onChange={applyLargeText}
        />
        <ToggleRow
          label="Screen reader hints"
          desc="Add extra ARIA labels and live regions"
          value={screenReaderHints}
          onChange={setScreenReaderHints}
        />
      </div>

      {/* Low-bandwidth mode */}
      <div className="flex items-center gap-2 mt-4">
        {lowBandwidth ? (
          <WifiOff size={14} className="text-aurora-warning" />
        ) : (
          <Wifi size={14} className="text-aurora-primary" />
        )}
        <span className="text-sm font-medium text-aurora-text">Network</span>
      </div>

      <div
        className="rounded-lg border p-3"
        style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
      >
        <ToggleRow
          label="Low-bandwidth mode"
          desc="Disable cover image loading, reduce preview quality, defer non-critical requests"
          value={lowBandwidth}
          onChange={applyLowBandwidth}
        />
      </div>

      {/* Keyboard navigation info */}
      <div
        className="rounded-lg border p-3"
        style={{ backgroundColor: 'var(--aurora-bg)', borderColor: 'var(--aurora-border)' }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Eye size={14} className="text-aurora-text-muted" />
          <span className="text-xs font-medium text-aurora-text">Keyboard navigation</span>
        </div>
        <p className="text-2xs text-aurora-text-muted leading-relaxed">
          Aurora supports full keyboard navigation. Use <kbd className="px-1 py-0.5 rounded bg-aurora-surface text-2xs font-mono border border-aurora-border">j</kbd> / <kbd className="px-1 py-0.5 rounded bg-aurora-surface text-2xs font-mono border border-aurora-border">k</kbd> to move between bookmarks, <kbd className="px-1 py-0.5 rounded bg-aurora-surface text-2xs font-mono border border-aurora-border">/</kbd> to search, and <kbd className="px-1 py-0.5 rounded bg-aurora-surface text-2xs font-mono border border-aurora-border">?</kbd> to see all shortcuts. Configure shortcuts in Settings → Shortcuts.
        </p>
      </div>
    </div>
  );
}
