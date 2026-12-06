// ═══════════════════════════════════════════════════════════════
// Aurora — Backup Section (Settings)
// Export bookmarks as timestamped HTML/CSS bundle
// ═══════════════════════════════════════════════════════════════

import { useState, useCallback, useRef } from 'react';
import { Download, FileText, Clock, Loader2, Upload, AlertTriangle } from 'lucide-react';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useTagStore } from '@/stores/tag-store';

function formatDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}h${pad(d.getMinutes())}m`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BackupSection() {
  const bookmarks = useBookmarkStore((s) => s.bookmarks);
  const tags = useTagStore((s) => s.tags);
  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const activeBookmarks = bookmarks.filter((b) => b.status === 'active');

  const exportHTML = useCallback(() => {
    setExporting(true);
    try {
      const now = new Date();
      const stamp = formatDate(now);
      const tagMap = new Map(tags.map((t) => [t.id, t]));

      const rows = activeBookmarks
        .map((bm) => {
          const bmTags = (bm.tagIds ?? [])
            .map((id) => tagMap.get(id)?.name ?? '')
            .filter(Boolean)
            .join(', ');
          const safeUrl = esc(bm.url ?? '');
          const safeTitle = esc(bm.title || bm.url || 'Untitled');
          return `
      <tr>
        <td><a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeTitle}</a></td>
        <td>${esc(bm.domain)}</td>
        <td>${esc(bmTags)}</td>
        <td>${esc(bm.type)}</td>
        <td>${bm.createdAt ? new Date(bm.createdAt).toLocaleDateString() : ''}</td>
        <td>${esc(bm.description)}</td>
      </tr>`;
        })
        .join('\n');

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Aurora Backup — ${stamp}</title>
  <style>
    :root { --bg: #171B19; --surface: #1E2422; --border: #2D3330; --text: #E0E8E4; --muted: #7A8A82; --primary: #A8E6CF; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); padding: 2rem; }
    h1 { font-size: 1.5rem; margin-bottom: 0.25rem; color: var(--primary); }
    .meta { font-size: 0.75rem; color: var(--muted); margin-bottom: 1.5rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    th { text-align: left; padding: 0.5rem; background: var(--surface); color: var(--muted); font-weight: 600; border-bottom: 2px solid var(--border); }
    td { padding: 0.5rem; border-bottom: 1px solid var(--border); }
    a { color: var(--primary); text-decoration: none; }
    a:hover { text-decoration: underline; }
    tr:hover { background: var(--surface); }
  </style>
</head>
<body>
  <h1>🌌 Aurora Backup</h1>
  <p class="meta">${activeBookmarks.length} bookmarks · exported ${now.toLocaleString()}</p>
  <table>
    <thead>
      <tr><th>Title</th><th>Domain</th><th>Tags</th><th>Type</th><th>Added</th><th>Description</th></tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;

      downloadBlob(new Blob([html], { type: 'text/html' }), `aurora-backup-${stamp}.html`);
      setLastExport(stamp);
    } finally {
      setExporting(false);
    }
  }, [activeBookmarks, tags]);

  const exportJSON = useCallback(() => {
    setExporting(true);
    try {
      const stamp = formatDate(new Date());
      const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        bookmarks: activeBookmarks,
        tags,
      };
      downloadBlob(
        new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
        `aurora-backup-${stamp}.json`,
      );
      setLastExport(stamp);
    } finally {
      setExporting(false);
    }
  }, [activeBookmarks, tags]);

  const exportCSV = useCallback(() => {
    setExporting(true);
    try {
      const stamp = formatDate(new Date());
      const tagMap = new Map(tags.map((t) => [t.id, t]));
      const header = 'Title,URL,Domain,Type,Tags,Description,Created\n';
      const rows = activeBookmarks
        .map((bm) => {
          const bmTags = (bm.tagIds ?? [])
            .map((id) => tagMap.get(id)?.name ?? '')
            .filter(Boolean)
            .join(';');
          return [
            bm.title ?? '',
            bm.url ?? '',
            bm.domain ?? '',
            bm.type ?? '',
            bmTags,
            bm.description ?? '',
            bm.createdAt ? new Date(bm.createdAt).toISOString() : '',
          ]
            .map((v) => `"${String(v).replace(/"/g, '""')}"`)
            .join(',');
        })
        .join('\n');
      downloadBlob(new Blob([header + rows], { type: 'text/csv' }), `aurora-backup-${stamp}.csv`);
      setLastExport(stamp);
    } finally {
      setExporting(false);
    }
  }, [activeBookmarks, tags]);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-aurora-text mb-1">Export bookmarks</p>
        <p className="text-2xs text-aurora-text-muted mb-4">
          Download a copy of all {activeBookmarks.length} active bookmarks
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <ExportButton
          label="HTML"
          description="Styled page you can open in any browser"
          icon={FileText}
          onClick={exportHTML}
          disabled={exporting || activeBookmarks.length === 0}
        />
        <ExportButton
          label="JSON"
          description="Full data with tags for re-import"
          icon={Download}
          onClick={exportJSON}
          disabled={exporting || activeBookmarks.length === 0}
        />
        <ExportButton
          label="CSV"
          description="Spreadsheet-compatible format"
          icon={FileText}
          onClick={exportCSV}
          disabled={exporting || activeBookmarks.length === 0}
        />
      </div>

      {lastExport && (
        <div className="flex items-center gap-2 text-2xs text-aurora-text-muted">
          <Clock size={12} />
          Last export: {lastExport}
        </div>
      )}

      {exporting && (
        <div className="flex items-center gap-2 text-xs text-aurora-primary">
          <Loader2 size={14} className="animate-spin" />
          Exporting…
        </div>
      )}

      {/* Import / Restore */}
      <ImportSection />
    </div>
  );
}

function ImportSection() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const addBookmark = useBookmarkStore((s) => s.addBookmark);

  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.bookmarks || !Array.isArray(data.bookmarks)) {
        setImportResult({ ok: false, msg: 'Invalid backup file — no bookmarks array found' });
        return;
      }

      let imported = 0;
      for (const bm of data.bookmarks) {
        if (!bm.url || !bm.title) continue;
        await addBookmark({
          title: bm.title,
          url: bm.url,
          domain: bm.domain || new URL(bm.url).hostname,
          type: bm.type || 'link',
          description: bm.description || '',
          note: bm.note || '',
          tagIds: bm.tagIds || [],
          collectionId: bm.collectionId || null,
          coverUrl: bm.coverUrl || '',
          favicon: bm.favicon || '🔗',
        });
        imported++;
      }

      setImportResult({ ok: true, msg: `Imported ${imported} bookmarks successfully` });
    } catch (err) {
      setImportResult({ ok: false, msg: `Import failed: ${err instanceof Error ? err.message : 'unknown error'}` });
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }, [addBookmark]);

  return (
    <div className="pt-4 border-t" style={{ borderColor: 'var(--aurora-border)' }}>
      <p className="text-sm text-aurora-text mb-1">Restore from backup</p>
      <p className="text-2xs text-aurora-text-muted mb-3">
        Import bookmarks from a JSON backup file
      </p>

      <input
        ref={fileRef}
        type="file"
        accept=".json"
        onChange={handleImport}
        className="hidden"
      />

      <button
        onClick={() => fileRef.current?.click()}
        disabled={importing}
        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-aurora-border hover:border-aurora-primary/50 bg-aurora-surface transition-colors text-sm text-aurora-text disabled:opacity-50"
      >
        {importing ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Upload size={14} className="text-aurora-primary" />
        )}
        {importing ? 'Importing…' : 'Import JSON backup'}
      </button>

      {importResult && (
        <div className={`flex items-center gap-2 mt-2 text-xs ${importResult.ok ? 'text-aurora-success' : 'text-aurora-danger'}`}>
          {importResult.ok ? <Download size={12} /> : <AlertTriangle size={12} />}
          {importResult.msg}
        </div>
      )}
    </div>
  );
}

function ExportButton({
  label,
  description,
  icon: Icon,
  onClick,
  disabled,
}: {
  label: string;
  description: string;
  icon: typeof Download;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex flex-col items-start gap-1 p-3 rounded-lg border border-aurora-border hover:border-aurora-primary/50 bg-aurora-surface transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="flex items-center gap-2">
        <Icon size={14} className="text-aurora-primary" />
        <span className="text-sm font-medium text-aurora-text">{label}</span>
      </div>
      <span className="text-2xs text-aurora-text-muted">{description}</span>
    </button>
  );
}

function esc(s: unknown): string {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
