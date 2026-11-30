// ═══════════════════════════════════════════════════════════════
// Aurora — First-run onboarding (non-mandatory)
// Lets a first-time visitor pick sensible defaults (theme, how they
// navigate, default view) or skip entirely. Shown once; re-openable
// via the `aurora:open-onboarding` event.
// ═══════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { Moon, Sun, Mouse, Keyboard, Smartphone, List, LayoutGrid, Newspaper, Grid3X3, Maximize2 } from 'lucide-react';
import { useUIStore, type ViewMode, type Theme } from '@/stores/ui-store';
import { useSettingsStore } from '@/stores/settings-store';

const ONBOARDED_KEY = 'aurora-onboarded';
const USER_TYPE_KEY = 'aurora-user-type';

type UserType = 'mouse' | 'keyboard' | 'touch';

function Choice<T extends string>({
  value, current, onClick, icon: Icon, label,
}: { value: T; current: T; onClick: (v: T) => void; icon: typeof Mouse; label: string }) {
  const active = value === current;
  return (
    <button
      onClick={() => onClick(value)}
      className={`flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border text-xs transition-colors ${
        active
          ? 'border-aurora-primary bg-aurora-primary/10 text-aurora-primary'
          : 'border-aurora-border text-aurora-text-muted hover:text-aurora-text hover:border-aurora-border-strong'
      }`}
    >
      <Icon size={20} />
      {label}
    </button>
  );
}

export function Onboarding() {
  const [open, setOpen] = useState(false);
  const [theme, setThemeChoice] = useState<Theme>('dark');
  const [userType, setUserType] = useState<UserType>('mouse');
  const [view, setView] = useState<ViewMode>('cards');

  const setTheme = useUIStore((s) => s.setTheme);
  const setViewMode = useUIStore((s) => s.setViewMode);
  const setSetting = useSettingsStore((s) => s.setSetting);

  useEffect(() => {
    try {
      if (localStorage.getItem(ONBOARDED_KEY) !== '1') setOpen(true);
    } catch {
      /* ignore */
    }
    const reopen = () => setOpen(true);
    window.addEventListener('aurora:open-onboarding', reopen);
    return () => window.removeEventListener('aurora:open-onboarding', reopen);
  }, []);

  const finish = (apply: boolean) => {
    if (apply) {
      setTheme(theme);
      setSetting('theme', theme);
      setViewMode(view);
      setSetting('defaultViewMode', view);
      // Keyboard-first users get the sidebar out of the way; touch users keep it.
      if (userType === 'keyboard') setSetting('sidebarMode', 'collapsed');
      try {
        localStorage.setItem(USER_TYPE_KEY, userType);
      } catch {
        /* ignore */
      }
    }
    try {
      localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[var(--aurora-z-modal,100)] flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl border shadow-2xl p-6"
        style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
      >
        <h2 className="text-lg font-semibold text-aurora-text">Welcome to Aurora</h2>
        <p className="text-sm text-aurora-text-muted mt-1 mb-5">
          A couple of quick choices — you can change all of these later in Settings.
        </p>

        {/* Theme */}
        <p className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted mb-2">Appearance</p>
        <div className="grid grid-cols-2 gap-2 mb-5">
          <Choice value="dark" current={theme} onClick={setThemeChoice} icon={Moon} label="Dark" />
          <Choice value="light" current={theme} onClick={setThemeChoice} icon={Sun} label="Light" />
        </div>

        {/* User type */}
        <p className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted mb-2">How do you mostly navigate?</p>
        <div className="grid grid-cols-3 gap-2 mb-5">
          <Choice value="mouse" current={userType} onClick={setUserType} icon={Mouse} label="Mouse" />
          <Choice value="keyboard" current={userType} onClick={setUserType} icon={Keyboard} label="Keyboard" />
          <Choice value="touch" current={userType} onClick={setUserType} icon={Smartphone} label="Touch" />
        </div>

        {/* Default view */}
        <p className="text-2xs font-medium uppercase tracking-wider text-aurora-text-muted mb-2">Default view</p>
        <div className="grid grid-cols-5 gap-2 mb-6">
          <Choice value="list" current={view} onClick={setView} icon={List} label="List" />
          <Choice value="cards" current={view} onClick={setView} icon={LayoutGrid} label="Cards" />
          <Choice value="headlines" current={view} onClick={setView} icon={Newspaper} label="News" />
          <Choice value="moodboard" current={view} onClick={setView} icon={Grid3X3} label="Mood" />
          <Choice value="eagle-eye" current={view} onClick={setView} icon={Maximize2} label="Eagle" />
        </div>

        <div className="flex items-center justify-between">
          <button className="text-sm text-aurora-text-muted hover:text-aurora-text" onClick={() => finish(false)}>
            Skip
          </button>
          <button
            className="px-4 py-2 rounded-lg text-sm font-medium bg-aurora-primary text-aurora-bg hover:opacity-90"
            onClick={() => finish(true)}
          >
            Get started
          </button>
        </div>
      </div>
    </div>
  );
}
