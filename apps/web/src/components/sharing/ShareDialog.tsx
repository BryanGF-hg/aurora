import { useState, useEffect, useCallback } from 'react';
import {
  X, Lock, Link2, Globe, Eye, Copy, Check,
  Calendar, ExternalLink,
} from 'lucide-react';
import type { Bookmark, ShareMode, ShareConfig } from '../../types';
import { useBookmarkStore } from '../../stores/bookmark-store';

interface ShareDialogProps {
  bookmark: Bookmark;
  onClose: () => void;
}

export function ShareDialog({ bookmark, onClose }: ShareDialogProps) {
  const updateBookmark = useBookmarkStore((s) => s.updateBookmark);

  const [mode, setMode] = useState<ShareMode>(bookmark.shareConfig?.mode ?? 'private');
  const [trackOpens, setTrackOpens] = useState(bookmark.shareConfig?.trackOpens ?? false);
  const [expiresAt, setExpiresAt] = useState<number | null>(bookmark.shareConfig?.expiresAt ?? null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  // Generate a shareable URL (placeholder until server is connected)
  const shareUrl = mode !== 'private'
    ? `${window.location.origin}/shared/${bookmark.id}`
    : null;

  const handleSave = useCallback(async () => {
    setSaving(true);
    const config: ShareConfig = { mode, trackOpens, expiresAt };
    await updateBookmark(bookmark.id, { shareConfig: config });
    setSaving(false);
  }, [mode, trackOpens, expiresAt, bookmark.id, updateBookmark]);

  // Auto-save on changes
  useEffect(() => {
    const timer = setTimeout(() => { handleSave(); }, 300);
    return () => clearTimeout(timer);
  }, [mode, trackOpens, expiresAt, handleSave]);

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const modes: { value: ShareMode; label: string; desc: string; icon: typeof Lock }[] = [
    { value: 'private', label: 'Private', desc: 'Only you can see this', icon: Lock },
    { value: 'link', label: 'Anyone with link', desc: 'Share via link — not indexed', icon: Link2 },
    { value: 'public', label: 'Public', desc: 'Visible to everyone — indexed by search engines', icon: Globe },
  ];

  const expiryPresets = [
    { label: 'Never', value: null },
    { label: '1 hour', value: 60 * 60 * 1000 },
    { label: '24 hours', value: 24 * 60 * 60 * 1000 },
    { label: '7 days', value: 7 * 24 * 60 * 60 * 1000 },
    { label: '30 days', value: 30 * 24 * 60 * 60 * 1000 },
  ];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Dialog */}
      <div
        className="relative w-full max-w-md rounded-xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--aurora-bg)',
          borderColor: 'var(--aurora-border)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--aurora-border)' }}>
          <h2 className="text-base font-semibold text-aurora-text">Share bookmark</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-aurora-surface-hover transition-colors"
          >
            <X size={16} className="text-aurora-text-muted" />
          </button>
        </div>

        {/* Bookmark preview */}
        <div className="px-4 py-3 border-b flex items-center gap-3" style={{ borderColor: 'var(--aurora-border)' }}>
          <span className="text-lg">{bookmark.favicon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-aurora-text truncate">{bookmark.title}</p>
            <p className="text-xs text-aurora-text-muted font-mono truncate">{bookmark.domain}</p>
          </div>
        </div>

        {/* Share modes */}
        <div className="p-4 space-y-2">
          {modes.map((m) => {
            const Icon = m.icon;
            const active = mode === m.value;
            return (
              <button
                key={m.value}
                onClick={() => setMode(m.value)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left ${
                  active
                    ? 'border-aurora-primary/50 bg-aurora-primary/10'
                    : 'border-transparent hover:bg-aurora-surface-hover'
                }`}
              >
                <div className={`p-2 rounded-lg ${active ? 'bg-aurora-primary/20' : 'bg-aurora-surface-hover'}`}>
                  <Icon size={16} className={active ? 'text-aurora-primary' : 'text-aurora-text-muted'} />
                </div>
                <div>
                  <p className={`text-sm font-medium ${active ? 'text-aurora-primary' : 'text-aurora-text'}`}>
                    {m.label}
                  </p>
                  <p className="text-xs text-aurora-text-muted">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Options (only when not private) */}
        {mode !== 'private' && (
          <div className="px-4 pb-4 space-y-3">
            {/* Copy link */}
            <div className="flex items-center gap-2">
              <div
                className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono text-aurora-text-muted truncate"
                style={{ backgroundColor: 'var(--aurora-surface-hover)' }}
              >
                <Link2 size={12} className="shrink-0" />
                <span className="truncate">{shareUrl}</span>
              </div>
              <button
                onClick={handleCopy}
                className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors"
                style={{
                  backgroundColor: copied ? 'var(--aurora-success)' : 'var(--aurora-primary)',
                  color: 'var(--aurora-bg)',
                }}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            {/* Track opens */}
            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <Eye size={14} className="text-aurora-text-muted" />
                <span className="text-sm text-aurora-text">Track opens</span>
              </div>
              <div
                className={`relative w-9 h-5 rounded-full transition-colors ${
                  trackOpens ? 'bg-aurora-primary' : 'bg-aurora-surface-hover'
                }`}
                onClick={() => setTrackOpens(!trackOpens)}
              >
                <div
                  className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform"
                  style={{ left: trackOpens ? '18px' : '2px' }}
                />
              </div>
            </label>

            {/* Expiry */}
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-aurora-text-muted shrink-0" />
              <span className="text-sm text-aurora-text shrink-0">Expires:</span>
              <select
                value={expiresAt === null ? 'never' : String(expiresAt - Date.now())}
                onChange={(e) => {
                  if (e.target.value === 'never') {
                    setExpiresAt(null);
                  } else {
                    setExpiresAt(Date.now() + Number(e.target.value));
                  }
                }}
                className="flex-1 text-sm rounded-lg px-2 py-1.5 border bg-transparent text-aurora-text"
                style={{ borderColor: 'var(--aurora-border)' }}
              >
                {expiryPresets.map((p) => (
                  <option key={p.label} value={p.value === null ? 'never' : String(p.value)}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Open in new tab (preview) */}
            <button
              onClick={() => window.open(shareUrl!, '_blank')}
              className="flex items-center gap-2 text-sm text-aurora-primary hover:underline"
            >
              <ExternalLink size={14} />
              Preview shared page
            </button>

            {/* Server notice */}
            <p className="text-2xs text-aurora-text-muted text-center pt-1">
              Sharing requires the sync server to be connected.
              Links will work once the server is running.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
