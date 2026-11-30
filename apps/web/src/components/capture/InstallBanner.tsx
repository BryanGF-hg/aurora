// ═══════════════════════════════════════════════════════════════
// Aurora — Install Banner (Phase 6)
// Appears only when the browser signals the app is installable and
// it isn't already running standalone. Dismissal is remembered.
// ═══════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { canInstall, promptInstall, isStandalone } from '@/lib/pwa';

const DISMISS_KEY = 'aurora-install-dismissed';

export function InstallBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandalone() || localStorage.getItem(DISMISS_KEY) === '1') return;
    const show = () => setVisible(canInstall());
    if (canInstall()) setVisible(true);
    window.addEventListener('aurora:installable', show);
    window.addEventListener('aurora:installed', () => setVisible(false));
    return () => window.removeEventListener('aurora:installable', show);
  }, []);

  if (!visible) return null;

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome !== 'unavailable') setVisible(false);
  };

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setVisible(false);
  };

  return (
    <div
      className="fixed bottom-[64px] md:bottom-4 left-1/2 -translate-x-1/2 z-[var(--aurora-z-toast,80)] flex items-center gap-3 px-4 py-2.5 rounded-xl border shadow-lg"
      style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
    >
      <Download size={16} className="text-aurora-primary shrink-0" />
      <span className="text-sm text-aurora-text">Install Aurora for offline access</span>
      <button
        className="px-3 py-1 rounded-aurora text-xs font-medium bg-aurora-primary text-aurora-bg hover:opacity-90"
        onClick={handleInstall}
      >
        Install
      </button>
      <button className="p-1 rounded hover:bg-aurora-surface-hover" onClick={dismiss} aria-label="Dismiss">
        <X size={14} className="text-aurora-text-muted" />
      </button>
    </div>
  );
}
