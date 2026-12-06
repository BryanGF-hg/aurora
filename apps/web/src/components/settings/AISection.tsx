// ═══════════════════════════════════════════════════════════════
// Aurora — AI Settings Section
// Bulk auto-tagging + verification/review UI
// ═══════════════════════════════════════════════════════════════

import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Sparkles,
  Play,
  Square,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Zap,
  Cpu,
  Eye,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useTagStore } from '@/stores/tag-store';
import { bookmarkRepository } from '@/database';
import {
  bulkTagBookmarks,
  checkOllamaConnection,
  listOllamaModels,
  type TagMode,
  type BulkTagOptions,
} from '@/lib/ai-tagger';
import type { AiTagResult, AiTaggingProgress, Bookmark } from '@/types';
import clsx from 'clsx';

// ── Reusable sub-components (from SettingsPanel pattern) ────
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-200',
        checked ? 'bg-aurora-primary' : 'bg-aurora-surface-hover',
      )}
    >
      <span
        className={clsx(
          'pointer-events-none inline-block size-4 rounded-full bg-white shadow transform transition-transform duration-200',
          checked ? 'translate-x-4' : 'translate-x-0.5',
        )}
        style={{ marginTop: '2px' }}
      />
    </button>
  );
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-2 gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-aurora-text">{label}</p>
        {description && (
          <p className="text-2xs text-aurora-text-muted mt-0.5">{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────
function ProgressBar({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className={clsx('w-full h-2 rounded-full bg-aurora-surface overflow-hidden', className)}>
      <div
        className="h-full rounded-full bg-aurora-primary transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ── Main AISection Component ─────────────────────────────────
export function AISection() {
  const { settings, setSetting } = useSettingsStore();
  const { bookmarks, loadBookmarks } = useBookmarkStore();
  const { ensureTags } = useTagStore();

  // Connection state
  const [ollamaConnected, setOllamaConnected] = useState<boolean | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [checkingConnection, setCheckingConnection] = useState(false);

  // Tagging state
  const [tagMode, setTagMode] = useState<TagMode>('keyword');
  const [progress, setProgress] = useState<AiTaggingProgress | null>(null);
  const [results, setResults] = useState<AiTagResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Review state
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Check Ollama on mount
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = useCallback(async () => {
    setCheckingConnection(true);
    const connected = await checkOllamaConnection();
    setOllamaConnected(connected);
    if (connected) {
      const models = await listOllamaModels();
      setAvailableModels(models);
      if (models.length > 0 && !settings.aiModel) {
        setSetting('aiModel', models[0]);
      }
      setTagMode('ollama');
    } else {
      setTagMode('keyword');
    }
    setCheckingConnection(false);
  }, [settings.aiModel, setSetting]);

  // Start bulk tagging
  const startTagging = useCallback(async () => {
    // Load all active bookmarks
    const allBookmarks = await bookmarkRepository.getFiltered({ status: 'active' });

    if (allBookmarks.length === 0) return;

    const controller = new AbortController();
    abortRef.current = controller;

    setProgress({
      total: allBookmarks.length,
      processed: 0,
      succeeded: 0,
      failed: 0,
      isRunning: true,
      currentBookmarkTitle: '',
    });
    setResults([]);
    setShowResults(false);

    const opts: BulkTagOptions = {
      mode: tagMode,
      model: settings.aiModel || 'llama3.2',
      chunkSize: tagMode === 'ollama' ? 5 : 50,
      onProgress: setProgress,
      signal: controller.signal,
    };

    const tagResults = await bulkTagBookmarks(allBookmarks, opts);
    setResults(tagResults);
    setShowResults(true);
    abortRef.current = null;
  }, [tagMode, settings.aiModel]);

  // Stop tagging
  const stopTagging = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  // Apply all verified/done tags
  const applyAllTags = useCallback(async () => {
    const toApply = results.filter(
      (r) => r.status === 'done' || r.status === 'verified',
    );
    if (toApply.length === 0) return;

    // First, ensure all suggested tags exist in the tag store
    const allTagNames = new Set<string>();
    toApply.forEach((r) => r.suggestedTags.forEach((t) => allTagNames.add(t)));
    const tagIds = await ensureTags(Array.from(allTagNames));

    // Build tag name → ID map
    const tagStore = useTagStore.getState();
    const nameToId = new Map(tagStore.tags.map((t) => [t.name.toLowerCase(), t.id]));

    // Bulk update aiTags on each bookmark
    const updates = toApply.map((r) => ({
      id: r.bookmarkId,
      aiTags: r.suggestedTags,
    }));

    await bookmarkRepository.bulkUpdateAiTags(updates);

    // Also update tagIds on each bookmark to include the new tag IDs
    for (const result of toApply) {
      const bmk = await bookmarkRepository.getById(result.bookmarkId);
      if (!bmk) continue;
      const newTagIds = new Set(bmk.tagIds);
      result.suggestedTags.forEach((name) => {
        const tid = nameToId.get(name.toLowerCase());
        if (tid) newTagIds.add(tid);
      });
      await bookmarkRepository.update({
        id: bmk.id,
        tagIds: Array.from(newTagIds),
      } as any);
    }

    await loadBookmarks();

    // Mark all as verified
    setResults((prev) =>
      prev.map((r) =>
        r.status === 'done' ? { ...r, status: 'verified' as const, reviewedAt: Date.now() } : r,
      ),
    );
  }, [results, ensureTags, loadBookmarks]);

  // Review single result
  const verifyResult = useCallback((bookmarkId: string) => {
    setResults((prev) =>
      prev.map((r) =>
        r.bookmarkId === bookmarkId
          ? { ...r, status: 'verified' as const, reviewedAt: Date.now() }
          : r,
      ),
    );
  }, []);

  const rejectResult = useCallback((bookmarkId: string) => {
    setResults((prev) =>
      prev.map((r) =>
        r.bookmarkId === bookmarkId
          ? { ...r, status: 'rejected' as const, reviewedAt: Date.now() }
          : r,
      ),
    );
  }, []);

  // Filtered results
  const filteredResults = results.filter((r) => {
    if (reviewFilter === 'all') return true;
    if (reviewFilter === 'pending') return r.status === 'done';
    return r.status === reviewFilter;
  });

  const isRunning = progress?.isRunning ?? false;
  const doneCount = results.filter((r) => r.status === 'done').length;
  const verifiedCount = results.filter((r) => r.status === 'verified').length;
  const rejectedCount = results.filter((r) => r.status === 'rejected').length;

  return (
    <div className="space-y-4">
      {/* ── Auto-tag toggle ───────────────────── */}
      <SettingRow
        label="Auto-tag bookmarks"
        description="Use AI to automatically suggest tags for new bookmarks"
      >
        <Toggle
          checked={settings.aiAutoTag}
          onChange={(v) => setSetting('aiAutoTag', v)}
        />
      </SettingRow>

      {/* ── Connection status ─────────────────── */}
      <div className="rounded-lg border border-aurora-border p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-aurora-text-muted" />
            <span className="text-sm font-medium text-aurora-text">Ollama Server</span>
          </div>
          <div className="flex items-center gap-2">
            {checkingConnection ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-aurora-text-muted" />
            ) : ollamaConnected === true ? (
              <span className="flex items-center gap-1 text-2xs text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> Connected
              </span>
            ) : ollamaConnected === false ? (
              <span className="flex items-center gap-1 text-2xs text-aurora-text-muted">
                <XCircle className="w-3.5 h-3.5" /> Not available
              </span>
            ) : null}
            <button
              onClick={checkConnection}
              className="p-1 rounded hover:bg-aurora-surface-hover text-aurora-text-muted"
              title="Retry connection"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Model selector */}
        {ollamaConnected && availableModels.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-2xs text-aurora-text-muted">Model:</span>
            <select
              value={settings.aiModel}
              onChange={(e) => setSetting('aiModel', e.target.value)}
              className="flex-1 px-2 py-1 text-xs rounded bg-aurora-surface border border-aurora-border text-aurora-text outline-none focus:border-aurora-primary"
            >
              {availableModels.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        )}

        {/* Manual model input (fallback) */}
        {(!ollamaConnected || availableModels.length === 0) && (
          <SettingRow label="AI model" description="Model name for Ollama (when available)">
            <input
              type="text"
              value={settings.aiModel}
              onChange={(e) => setSetting('aiModel', e.target.value)}
              placeholder="llama3.2"
              className="w-36 px-2 py-1.5 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text placeholder:text-aurora-text-muted outline-none focus:border-aurora-primary"
            />
          </SettingRow>
        )}
      </div>

      {/* ── Tagging Mode ──────────────────────── */}
      <div className="rounded-lg border border-aurora-border p-3 space-y-3">
        <p className="text-sm font-medium text-aurora-text">Tagging Mode</p>
        <div className="flex gap-2">
          <button
            onClick={() => setTagMode('keyword')}
            className={clsx(
              'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors',
              tagMode === 'keyword'
                ? 'bg-aurora-primary/20 text-aurora-primary border border-aurora-primary/40'
                : 'bg-aurora-surface text-aurora-text-muted border border-aurora-border hover:border-aurora-text-muted',
            )}
          >
            <Zap className="w-3.5 h-3.5" />
            Keyword (offline)
          </button>
          <button
            onClick={() => setTagMode('ollama')}
            disabled={!ollamaConnected}
            className={clsx(
              'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors',
              tagMode === 'ollama'
                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/40'
                : 'bg-aurora-surface text-aurora-text-muted border border-aurora-border hover:border-aurora-text-muted',
              !ollamaConnected && 'opacity-40 cursor-not-allowed',
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Ollama AI
          </button>
        </div>
        <p className="text-2xs text-aurora-text-muted">
          {tagMode === 'keyword'
            ? '⚡ Keyword mode: Instant, offline. Tags based on domain + title patterns.'
            : '🧠 Ollama mode: AI-powered semantic tagging. Requires local Ollama server.'}
        </p>
      </div>

      {/* ── Bulk Tagging ──────────────────────── */}
      <div className="rounded-lg border border-aurora-border p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-aurora-text">Bulk Auto-Tag</p>
            <p className="text-2xs text-aurora-text-muted">
              Tag all active bookmarks at once
            </p>
          </div>
          {!isRunning ? (
            <button
              onClick={startTagging}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-aurora-primary/20 text-aurora-primary hover:bg-aurora-primary/30 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              Start
            </button>
          ) : (
            <button
              onClick={stopTagging}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
            >
              <Square className="w-3.5 h-3.5" />
              Stop
            </button>
          )}
        </div>

        {/* Progress */}
        {progress && (
          <div className="space-y-2">
            <ProgressBar value={progress.processed} max={progress.total} />
            <div className="flex items-center justify-between text-2xs text-aurora-text-muted">
              <span>
                {progress.processed}/{progress.total} processed
              </span>
              <span className="flex items-center gap-2">
                <span className="text-emerald-400">✓ {progress.succeeded}</span>
                {progress.failed > 0 && (
                  <span className="text-red-400">✗ {progress.failed}</span>
                )}
              </span>
            </div>
            {isRunning && progress.currentBookmarkTitle && (
              <p className="text-2xs text-aurora-text-muted truncate">
                Processing: {progress.currentBookmarkTitle}
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Review / Verification ──────────────── */}
      {results.length > 0 && (
        <div className="rounded-lg border border-aurora-border p-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-aurora-text-muted" />
              <span className="text-sm font-medium text-aurora-text">Review Tags</span>
            </div>
            <button
              onClick={() => setShowResults(!showResults)}
              className="text-aurora-text-muted hover:text-aurora-text"
            >
              {showResults ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Summary bar */}
          <div className="flex items-center gap-3 text-2xs">
            <span className="text-aurora-text-muted">{results.length} total</span>
            <span className="text-amber-400">{doneCount} pending</span>
            <span className="text-emerald-400">{verifiedCount} verified</span>
            <span className="text-red-400">{rejectedCount} rejected</span>
          </div>

          {/* Apply all button */}
          {doneCount > 0 && (
            <button
              onClick={applyAllTags}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Apply All Pending Tags ({doneCount})
            </button>
          )}

          {showResults && (
            <>
              {/* Filter tabs */}
              <div className="flex gap-1 border-b border-aurora-border pb-1">
                {(['all', 'pending', 'verified', 'rejected'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setReviewFilter(f)}
                    className={clsx(
                      'px-2 py-1 text-2xs rounded-t transition-colors capitalize',
                      reviewFilter === f
                        ? 'bg-aurora-surface text-aurora-text font-medium'
                        : 'text-aurora-text-muted hover:text-aurora-text',
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Results list */}
              <div className="max-h-64 overflow-y-auto space-y-1 scrollbar-thin">
                {filteredResults.length === 0 ? (
                  <p className="text-2xs text-aurora-text-muted text-center py-4">
                    No results in this category
                  </p>
                ) : (
                  filteredResults.slice(0, 100).map((r) => (
                    <ReviewRow
                      key={r.bookmarkId}
                      result={r}
                      expanded={expandedId === r.bookmarkId}
                      onToggle={() =>
                        setExpandedId(
                          expandedId === r.bookmarkId ? null : r.bookmarkId,
                        )
                      }
                      onVerify={() => verifyResult(r.bookmarkId)}
                      onReject={() => rejectResult(r.bookmarkId)}
                    />
                  ))
                )}
                {filteredResults.length > 100 && (
                  <p className="text-2xs text-aurora-text-muted text-center py-2">
                    Showing first 100 of {filteredResults.length} results
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Review Row Component ──────────────────────────────────────
function ReviewRow({
  result,
  expanded,
  onToggle,
  onVerify,
  onReject,
}: {
  result: AiTagResult;
  expanded: boolean;
  onToggle: () => void;
  onVerify: () => void;
  onReject: () => void;
}) {
  const [bookmark, setBookmark] = useState<Bookmark | null>(null);

  useEffect(() => {
    bookmarkRepository.getById(result.bookmarkId).then((bm) => {
      if (bm) setBookmark(bm);
    });
  }, [result.bookmarkId]);

  const statusColor =
    result.status === 'verified'
      ? 'text-emerald-400'
      : result.status === 'rejected'
        ? 'text-red-400'
        : result.status === 'failed'
          ? 'text-amber-400'
          : 'text-aurora-text-muted';

  return (
    <div className="rounded-lg bg-aurora-surface/50 border border-aurora-border/50 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-2 py-1.5 text-left hover:bg-aurora-surface-hover/50 transition-colors"
      >
        <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', {
          'bg-amber-400': result.status === 'done',
          'bg-emerald-400': result.status === 'verified',
          'bg-red-400': result.status === 'rejected',
          'bg-gray-400': result.status === 'failed',
        })} />
        <span className="text-2xs text-aurora-text truncate flex-1">
          {bookmark?.title || result.bookmarkId.slice(0, 8)}
        </span>
        <span className="text-2xs text-aurora-text-muted shrink-0">
          {result.suggestedTags.length} tags
        </span>
      </button>

      {expanded && (
        <div className="px-2 pb-2 space-y-2 border-t border-aurora-border/30">
          {/* URL */}
          {bookmark?.url && (
            <p className="text-2xs text-aurora-text-muted truncate pt-1">
              {bookmark.domain || bookmark.url}
            </p>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-1">
            {result.suggestedTags.map((tag) => (
              <span
                key={tag}
                className="px-1.5 py-0.5 text-2xs rounded bg-aurora-primary/15 text-aurora-primary"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Confidence */}
          <div className="flex items-center gap-2 text-2xs text-aurora-text-muted">
            <span>Confidence: {Math.round(result.confidence * 100)}%</span>
            <span className={statusColor}>({result.status})</span>
          </div>

          {/* Actions */}
          {(result.status === 'done' || result.status === 'failed') && (
            <div className="flex gap-1">
              <button
                onClick={onVerify}
                className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded text-2xs bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 transition-colors"
              >
                <Check className="w-3 h-3" /> Accept
              </button>
              <button
                onClick={onReject}
                className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded text-2xs bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors"
              >
                <X className="w-3 h-3" /> Reject
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
