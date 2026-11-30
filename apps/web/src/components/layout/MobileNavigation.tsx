import {
  Bookmark,
  FolderOpen,
  Plus,
  Search,
  Settings,
} from 'lucide-react';
import clsx from 'clsx';
import { useState } from 'react';
import { useUIStore } from '@/stores/ui-store';
import { useBookmarkStore } from '@/stores/bookmark-store';

const tabs = [
  { id: 'add', label: 'Capture', icon: Plus },
  { id: 'home', label: 'Home', icon: Bookmark },
  { id: 'collections', label: 'Collections', icon: FolderOpen },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

export function MobileNavigation() {
  const [activeTab, setActiveTab] = useState('home');
  const { setCommandPaletteOpen, setMobileMenuOpen } = useUIStore();
  const navigateTo = useBookmarkStore((s) => s.navigateTo);

  const handleTab = (id: string, isAction?: boolean) => {
    switch (id) {
      case 'home':
        setActiveTab('home');
        navigateTo({ type: 'all' });
        break;
      case 'collections':
        setActiveTab('collections');
        setMobileMenuOpen(true);
        break;
      case 'add':
        window.dispatchEvent(new CustomEvent('aurora:open-capture'));
        break;
      case 'search':
        setCommandPaletteOpen(true);
        break;
      case 'settings':
        window.dispatchEvent(new CustomEvent('aurora:open-settings'));
        break;
      default:
        if (!isAction) setActiveTab(id);
    }
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 md:hidden flex items-center justify-around border-t safe-area-bottom"
      style={{
        height: 'var(--aurora-mobile-nav-height)',
        backgroundColor: 'var(--aurora-bg)',
        borderColor: 'var(--aurora-border)',
        zIndex: 'var(--aurora-z-topbar)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {tabs.map(({ id, label, icon: Icon }) => {
        const isCapture = id === 'add';
        return (
          <button
            key={id}
            onClick={() => handleTab(id)}
            className={clsx(
              'flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg transition-colors duration-120',
              isCapture
                ? 'text-aurora-primary'
                : activeTab === id
                  ? 'text-aurora-primary'
                  : 'text-aurora-text-muted',
            )}
            aria-label={label}
          >
            <Icon size={20} />
            <span className="text-2xs">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
