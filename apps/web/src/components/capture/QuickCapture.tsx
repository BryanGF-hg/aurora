// ═══════════════════════════════════════════════════════════════
// Aurora — Quick Capture (Phase 6)
// Fast "save a link or note" modal. Opens via:
//   · Ctrl/Cmd + N
//   · the `aurora:open-capture` event (sidebar / command palette)
//   · PWA share target  (/?url=…&text=…&title=…)
//   · app shortcut       (/?action=capture)
// All local-first — writes straight to IndexedDB via the bookmark store.
// ═══════════════════════════════════════════════════════════════

import { useEffect, useRef, useState, useCallback } from 'react';
import { Link2, X, Loader2, Check, ClipboardPaste, ImagePlus } from 'lucide-react';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useCollectionStore } from '@/stores/collection-store';
import { useSettingsStore } from '@/stores/settings-store';
import { fetchMetadata } from '@/lib/sync-client';

/** Guaranteed preview image for a domain (favicon service). Real og:image
 *  is fetched from the sync server when one is configured. */
function faviconCover(domain: string): string | undefined {
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : undefined;
}

function deriveDomain(raw: string): string {
  try {
    return new URL(raw.includes('://') ? raw : `https://${raw}`).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function faviconFor(domain: string): string {
  return domain ? '🔗' : '📝';
}

export function QuickCapture() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [collectionId, setCollectionId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState('');

  const createBookmark = useBookmarkStore((s) => s.createBookmark);
  const collections = useCollectionStore((s) => s.collections);
  const urlRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setUrl(''); setTitle(''); setNote(''); setCollectionId('');
    setImageDataUrl(null); setImageFileName('');
    setSaving(false); setSaved(false); setError(null);
  }, []);

  const openWith = useCallback((prefill?: { url?: string; title?: string; text?: string }) => {
    reset();
    if (prefill?.url) setUrl(prefill.url);
    if (prefill?.title) setTitle(prefill.title);
    if (prefill?.text && !prefill.url) {
      // A shared "text" may itself be a URL (Android share sheet quirk)
      const maybeUrl = prefill.text.trim().split(/\s+/).find((t) => /^https?:\/\//i.test(t));
      if (maybeUrl) setUrl(maybeUrl);
      else setNote(prefill.text);
    } else if (prefill?.text) {
      setNote(prefill.text);
    }
    setOpen(true);
  }, [reset]);

  const readImage = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Images must be smaller than 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(typeof reader.result === 'string' ? reader.result : null);
      setImageFileName(file.name);
      setError(null);
    };
    reader.onerror = () => setError('Could not read that image.');
    reader.readAsDataURL(file);
  };

  // ── Triggers ───────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const editing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        if (editing) return;
        e.preventDefault();
        openWith();
      }
      if (e.key === 'Escape' && open) setOpen(false);
    };
    const onEvent = () => openWith();
    window.addEventListener('keydown', onKey);
    window.addEventListener('aurora:open-capture', onEvent);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('aurora:open-capture', onEvent);
    };
  }, [open, openWith]);

  // Share target + shortcut: read query params once on mount
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const shared = { url: p.get('url') || undefined, title: p.get('title') || undefined, text: p.get('text') || undefined };
    if (p.get('action') === 'capture' || shared.url || shared.text) {
      openWith(shared);
      // Clean the URL so a refresh doesn't re-open
      const clean = window.location.pathname;
      window.history.replaceState({}, '', clean);
    }
  }, [openWith]);

  // Focus the URL field when opened
  useEffect(() => {
    if (open) setTimeout(() => urlRef.current?.focus(), 30);
  }, [open]);

  const handleSave = async () => {
    const trimmedUrl = url.trim();
    const trimmedTitle = title.trim();
    if (!trimmedUrl && !note.trim() && !imageDataUrl) {
      setError('Add a URL, note, or image.');
      return;
    }
    setSaving(true); setError(null);
    try {
      const domain = deriveDomain(trimmedUrl);
      const finalUrl = trimmedUrl
        ? (trimmedUrl.includes('://') ? trimmedUrl : `https://${trimmedUrl}`)
        : '';

      // Preview-image metadata: a favicon always, and the page's real
      // og:image / title / description when a sync server is available
      // to fetch them (browsers can't scrape cross-origin pages directly).
      let coverUrl = faviconCover(domain);
      let metaTitle = '';
      let metaDescription = '';
      const { settings } = useSettingsStore.getState();
      if (finalUrl && settings.syncEnabled && settings.syncServerUrl) {
        try {
          const meta = await fetchMetadata(settings.syncServerUrl, finalUrl);
          if (meta.image) coverUrl = meta.image;
          metaTitle = meta.title ?? '';
          metaDescription = meta.description ?? '';
        } catch {
          /* best-effort — keep favicon cover */
        }
      }

      const isImage = Boolean(imageDataUrl);
      await createBookmark({
        type: isImage ? 'image' : note.trim() && !finalUrl ? 'note' : 'link',
        title: trimmedTitle || metaTitle || imageFileName || domain || 'Untitled note',
        url: finalUrl,
        domain,
        note: note.trim(),
        description: metaDescription || undefined,
        coverUrl: imageDataUrl ?? coverUrl,
        favicon: isImage ? '🖼️' : faviconFor(domain),
        collectionId: collectionId || null,
      } as Parameters<typeof createBookmark>[0]);
      setSaved(true);
      setTimeout(() => { setOpen(false); reset(); }, 650);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[var(--aurora-z-modal,100)] flex items-start justify-center pt-[12vh] px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={() => !saving && setOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden"
        style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center gap-2 px-4 h-12 border-b"
          style={{ borderColor: 'var(--aurora-border)' }}
        >
          <Link2 size={16} className="text-aurora-primary" />
          <span className="text-sm font-medium text-aurora-text flex-1">Quick capture</span>
          <button
            className="p-1 rounded hover:bg-aurora-surface-hover"
            onClick={() => setOpen(false)}
            aria-label="Close"
          >
            <X size={15} className="text-aurora-text-muted" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <input
              ref={urlRef}
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSave(); }}
              placeholder="Paste a URL…"
              className="flex-1 px-3 py-2 rounded-aurora text-sm bg-aurora-bg text-aurora-text placeholder:text-aurora-text-muted outline-none focus:ring-1 focus:ring-aurora-primary"
              style={{ border: '1px solid var(--aurora-border)' }}
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  const text = await navigator.clipboard.readText();
                  if (text) setUrl(text.trim());
                } catch {
                  setError('Clipboard unavailable — paste manually.');
                }
              }}
              className="shrink-0 flex items-center gap-1 px-2.5 py-2 rounded-aurora text-xs bg-aurora-surface-hover text-aurora-text-secondary hover:text-aurora-text"
              aria-label="Paste from clipboard"
              title="Paste from clipboard"
            >
              <ClipboardPaste size={14} />
              Paste
            </button>
          </div>
          <div
            className="relative flex min-h-24 items-center justify-center rounded-lg border border-dashed border-aurora-border bg-aurora-bg/40 text-xs text-aurora-text-muted hover:border-aurora-primary hover:text-aurora-text transition-colors"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files[0];
              if (file) readImage(file);
            }}
          >
            {imageDataUrl ? (
              <>
                <img src={imageDataUrl} alt="Selected upload" className="max-h-32 max-w-full rounded object-contain" />
                <button
                  type="button"
                  className="absolute right-2 top-2 rounded-full bg-aurora-bg/80 p-1 text-aurora-text-muted hover:text-aurora-text"
                  onClick={() => { setImageDataUrl(null); setImageFileName(''); }}
                  aria-label="Remove image"
                >
                  <X size={13} />
                </button>
              </>
            ) : (
              <button type="button" className="flex items-center gap-2 px-4 py-3" onClick={() => imageInputRef.current?.click()}>
                <ImagePlus size={17} /> Upload or drop an image
              </button>
            )}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) readImage(file);
                e.target.value = '';
              }}
            />
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional)"
            className="w-full px-3 py-2 rounded-aurora text-sm bg-aurora-bg text-aurora-text placeholder:text-aurora-text-muted outline-none focus:ring-1 focus:ring-aurora-primary"
            style={{ border: '1px solid var(--aurora-border)' }}
          />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            rows={2}
            className="w-full px-3 py-2 rounded-aurora text-sm bg-aurora-bg text-aurora-text placeholder:text-aurora-text-muted outline-none focus:ring-1 focus:ring-aurora-primary resize-none"
            style={{ border: '1px solid var(--aurora-border)' }}
          />
          {collections.length > 0 && (
            <select
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              className="w-full px-3 py-2 rounded-aurora text-sm bg-aurora-bg text-aurora-text outline-none focus:ring-1 focus:ring-aurora-primary"
              style={{ border: '1px solid var(--aurora-border)' }}
            >
              <option value="">Unsorted</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </select>
          )}
          {error && <p className="text-xs text-aurora-danger">{error}</p>}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-4 h-12 border-t"
          style={{ borderColor: 'var(--aurora-border)' }}
        >
          <span className="text-2xs text-aurora-text-muted">⌘/Ctrl + Enter to save</span>
          <button
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-aurora text-sm font-medium transition-colors ${
              saved
                ? 'bg-aurora-primary/20 text-aurora-primary'
                : 'bg-aurora-primary text-aurora-bg hover:opacity-90'
            } disabled:opacity-60`}
            onClick={handleSave}
            disabled={saving || saved}
          >
            {saved ? <><Check size={14} /> Saved</> : saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
