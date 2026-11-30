import { X } from 'lucide-react';
import { useUIStore } from '@/stores/ui-store';
import { useEffect } from 'react';

export function MobileDrawer({ children }: { children: React.ReactNode }) {
  const { mobileMenuOpen, setMobileMenuOpen } = useUIStore();

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, setMobileMenuOpen]);

  // Prevent body scroll when open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  if (!mobileMenuOpen) return null;

  return (
    <div
      className="fixed inset-0 md:hidden"
      style={{ zIndex: 'var(--aurora-z-overlay)' }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 animate-fade-in"
        style={{ backgroundColor: 'var(--aurora-overlay)' }}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Drawer panel */}
      <div
        className="absolute top-0 left-0 bottom-0 w-[280px] flex flex-col animate-slide-right aurora-scrollable"
        style={{ backgroundColor: 'var(--aurora-sidebar)' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between h-[48px] px-3 border-b"
          style={{ borderColor: 'var(--aurora-border)' }}
        >
          <span
            className="text-sm font-semibold tracking-wide"
            style={{ color: 'var(--aurora-primary)' }}
          >
            Aurora
          </span>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 rounded-aurora hover:bg-aurora-surface-hover transition-colors duration-120"
            aria-label="Close menu"
          >
            <X size={18} className="text-aurora-text-secondary" />
          </button>
        </div>

        {/* Content (same as sidebar nav) */}
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
