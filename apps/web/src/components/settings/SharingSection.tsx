// ═══════════════════════════════════════════════════════════════
// Aurora — Sharing System (Block C)
// Private / Link / Public sharing + open-tracking
// ═══════════════════════════════════════════════════════════════

import { useState } from 'react';
import {
  Lock,
  Link2,
  Globe,
  Eye,
  Copy,
  Check,
  Shield,
  AlertTriangle,
  Share2,
} from 'lucide-react';
import type { ShareMode, ShareConfig } from '@/types';

// ── Share mode card ───────────────────────────────────────────
function ModeCard({
  mode,
  active,
  icon: Icon,
  title,
  desc,
  onSelect,
}: {
  mode: ShareMode;
  active: boolean;
  icon: typeof Lock;
  title: string;
  desc: string;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left rounded-lg border p-3 transition-all ${
        active
          ? 'border-aurora-primary bg-aurora-primary/5'
          : 'hover:border-aurora-border-strong'
      }`}
      style={{
        backgroundColor: active ? undefined : 'var(--aurora-surface)',
        borderColor: active ? undefined : 'var(--aurora-border)',
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <Icon size={14} className={active ? 'text-aurora-primary' : 'text-aurora-text-muted'} />
        <span className={`text-sm font-medium ${active ? 'text-aurora-primary' : 'text-aurora-text'}`}>
          {title}
        </span>
      </div>
      <p className="text-xs text-aurora-text-muted">{desc}</p>
    </button>
  );
}

// ── Main sharing section ─────────────────────────────────────
export function SharingSection() {
  const [config, setConfig] = useState<ShareConfig>({
    mode: 'private',
    trackOpens: false,
    allowedEmails: [],
  });
  const [copied, setCopied] = useState(false);
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);

  const shareUrl = config.mode !== 'private'
    ? `https://aurora.local/shared/${Math.random().toString(36).slice(2, 10)}`
    : null;

  const handleCopyLink = () => {
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const toggleTracking = () => {
    if (!config.trackOpens) {
      setShowPrivacyNotice(true);
    } else {
      setConfig((c) => ({ ...c, trackOpens: false }));
    }
  };

  const confirmTracking = () => {
    setConfig((c) => ({ ...c, trackOpens: true }));
    setShowPrivacyNotice(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Share2 size={14} className="text-aurora-primary" />
        <span className="text-sm font-medium text-aurora-text">Share Collection</span>
      </div>

      {/* Mode selector */}
      <div className="space-y-2">
        <ModeCard
          mode="private"
          active={config.mode === 'private'}
          icon={Lock}
          title="Private"
          desc="Only you can access this collection"
          onSelect={() => setConfig((c) => ({ ...c, mode: 'private' }))}
        />
        <ModeCard
          mode="link"
          active={config.mode === 'link'}
          icon={Link2}
          title="Anyone with link"
          desc="Share a read-only link with specific people"
          onSelect={() => setConfig((c) => ({ ...c, mode: 'link' }))}
        />
        <ModeCard
          mode="public"
          active={config.mode === 'public'}
          icon={Globe}
          title="Public"
          desc="Visible on your public Aurora profile"
          onSelect={() => setConfig((c) => ({ ...c, mode: 'public' }))}
        />
      </div>

      {/* Share link */}
      {shareUrl && (
        <div
          className="rounded-lg border p-3"
          style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
        >
          <p className="text-xs text-aurora-text-muted mb-2">Share link</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs text-aurora-text font-mono bg-aurora-bg px-2 py-1.5 rounded truncate">
              {shareUrl}
            </code>
            <button
              onClick={handleCopyLink}
              className="p-1.5 rounded hover:bg-aurora-surface-hover text-aurora-text-muted"
            >
              {copied ? <Check size={14} className="text-aurora-primary" /> : <Copy size={14} />}
            </button>
          </div>
        </div>
      )}

      {/* Open tracking */}
      {config.mode !== 'private' && (
        <div
          className="rounded-lg border p-3 space-y-2"
          style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye size={14} className="text-aurora-text-muted" />
              <span className="text-sm text-aurora-text">Track opens</span>
            </div>
            <button
              onClick={toggleTracking}
              className={`w-8 h-4 rounded-full transition-colors ${
                config.trackOpens ? 'bg-aurora-primary' : 'bg-aurora-surface-hover'
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full bg-white transition-transform ${
                  config.trackOpens ? 'translate-x-4.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
          <p className="text-2xs text-aurora-text-muted">
            See how many times your shared link has been opened. Rate-limited to prevent abuse.
          </p>
          {config.trackOpens && (
            <div className="flex items-start gap-1.5 text-2xs text-aurora-text-muted bg-aurora-bg rounded p-2">
              <Shield size={10} className="mt-0.5 shrink-0 text-aurora-primary" />
              <span>
                Tracking is anonymous — no personal data collected. Recipients can opt out via the shared page footer. Rate-limited to 1 count per IP per hour.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Privacy notice modal */}
      {showPrivacyNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div
            className="rounded-xl border p-5 max-w-sm mx-4 space-y-3"
            style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} className="text-aurora-warning" />
              <span className="text-sm font-medium text-aurora-text">Privacy notice</span>
            </div>
            <p className="text-xs text-aurora-text-muted leading-relaxed">
              Open tracking uses anonymous counters: no cookies, no personal data, no fingerprinting.
              Recipients see a notice in the shared page footer with an opt-out link.
              Counts are rate-limited (1 per IP per hour) to prevent abuse.
            </p>
            <div className="flex items-center gap-2 justify-end">
              <button
                onClick={() => setShowPrivacyNotice(false)}
                className="px-3 py-1.5 text-xs rounded-lg text-aurora-text-muted hover:bg-aurora-surface-hover"
              >
                Cancel
              </button>
              <button
                onClick={confirmTracking}
                className="px-3 py-1.5 text-xs rounded-lg bg-aurora-primary text-aurora-bg font-medium hover:opacity-90"
              >
                Enable tracking
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info box */}
      <div
        className="rounded-lg border p-3"
        style={{ backgroundColor: 'var(--aurora-bg)', borderColor: 'var(--aurora-border)' }}
      >
        <p className="text-2xs text-aurora-text-muted">
          🔒 Sharing is local-first. In offline mode, shared links work only when the server module is running. Full server sync coming soon.
        </p>
      </div>
    </div>
  );
}
