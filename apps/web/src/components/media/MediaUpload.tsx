// ═══════════════════════════════════════════════════════════════
// Aurora — Media Upload Component
// Drag-and-drop + file browser for images & videos
// ═══════════════════════════════════════════════════════════════

import { useState, useRef, useCallback } from 'react';
import {
  Upload,
  Image,
  Film,
  X,
  FileUp,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { mediaRepository } from '@/database';
import { useBookmarkStore } from '@/stores/bookmark-store';
import type { BookmarkType, CreateInput, Bookmark } from '@/types';
import clsx from 'clsx';

const ACCEPTED_IMAGES = '.webp,.png,.jpg,.jpeg,.avif,.gif,.bmp,.svg';
const ACCEPTED_VIDEOS = '.mp4,.webm,.mov';
const ACCEPTED_ALL = `${ACCEPTED_IMAGES},${ACCEPTED_VIDEOS}`;
const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200 MB

interface UploadItem {
  file: File;
  status: 'pending' | 'uploading' | 'done' | 'error';
  error?: string;
  thumbnailUrl?: string;
}

interface MediaUploadProps {
  collectionId?: string | null;
  onComplete?: () => void;
  className?: string;
}

export function MediaUpload({ collectionId = null, onComplete, className }: MediaUploadProps) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { createBookmark, loadBookmarks } = useBookmarkStore();

  // Determine bookmark type from MIME
  const getType = (mime: string): BookmarkType => {
    if (mediaRepository.isImage(mime)) return 'image';
    if (mediaRepository.isVideo(mime)) return 'video';
    return 'file';
  };

  // Add files to the queue
  const addFiles = useCallback((files: FileList | File[]) => {
    const newItems: UploadItem[] = [];

    for (const file of Array.from(files)) {
      if (!mediaRepository.isSupported(file.type)) {
        newItems.push({ file, status: 'error', error: `Unsupported: ${file.type}` });
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        newItems.push({ file, status: 'error', error: 'File too large (max 200 MB)' });
        continue;
      }

      // Generate preview thumbnail for images
      let thumbnailUrl: string | undefined;
      if (mediaRepository.isImage(file.type)) {
        thumbnailUrl = URL.createObjectURL(file);
      }

      newItems.push({ file, status: 'pending', thumbnailUrl });
    }

    setItems((prev) => [...prev, ...newItems]);
  }, []);

  // Drag handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      if (e.dataTransfer.files.length > 0) {
        addFiles(e.dataTransfer.files);
      }
    },
    [addFiles],
  );

  // File input change
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        addFiles(e.target.files);
      }
      e.target.value = ''; // Reset so same file can be re-selected
    },
    [addFiles],
  );

  // Remove item from queue
  const removeItem = useCallback((index: number) => {
    setItems((prev) => {
      const item = prev[index];
      if (item?.thumbnailUrl) URL.revokeObjectURL(item.thumbnailUrl);
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  // Upload all pending files
  const uploadAll = useCallback(async () => {
    setIsUploading(true);
    const pending = items.filter((it) => it.status === 'pending');

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.status !== 'pending') continue;

      // Update status to uploading
      setItems((prev) =>
        prev.map((it, idx) => (idx === i ? { ...it, status: 'uploading' as const } : it)),
      );

      try {
        const type = getType(item.file.type);

        // Create the bookmark first
        const bookmarkInput: CreateInput<Bookmark> = {
          title: item.file.name.replace(/\.[^.]+$/, ''),
          url: `local://${item.file.name}`,
          domain: 'local',
          type,
          status: 'active',
          description: `${type === 'image' ? 'Image' : 'Video'}: ${item.file.name} (${formatBytes(item.file.size)})`,
          note: '',
          excerpt: '',
          collectionId,
          folderId: null,
          tagIds: [],
          isFavorite: false,
          sortOrder: Date.now(),
          coverUrl: '',
          favicon: type === 'image' ? '🖼️' : '🎬',
          siteName: '',
          author: '',
          publishedAt: null,
          lastVisitedAt: null,
          visitCount: 0,
          aiTags: [],
          ocrText: '',
          shareConfig: { mode: 'private', trackOpens: false, expiresAt: null },
          trashedAt: null,
        };

        const bookmark = await createBookmark(bookmarkInput);

        // Store the media blob
        const blob = await mediaRepository.store(item.file, bookmark.id);

        // Update bookmark with cover URL (object URL for thumbnail)
        if (blob.thumbnailData) {
          const thumbBlob = new Blob([blob.thumbnailData], { type: 'image/webp' });
          const coverUrl = URL.createObjectURL(thumbBlob);
          // We use the blob: URL as coverUrl — it persists within the session
          // For cross-session, we'd reconstruct from IndexedDB
          await useBookmarkStore.getState().updateBookmark(bookmark.id, { coverUrl });
        }

        setItems((prev) =>
          prev.map((it, idx) => (idx === i ? { ...it, status: 'done' as const } : it)),
        );
      } catch (err) {
        setItems((prev) =>
          prev.map((it, idx) =>
            idx === i
              ? { ...it, status: 'error' as const, error: (err as Error).message }
              : it,
          ),
        );
      }
    }

    await loadBookmarks();
    setIsUploading(false);
    onComplete?.();
  }, [items, collectionId, createBookmark, loadBookmarks, onComplete]);

  // Clear completed
  const clearDone = useCallback(() => {
    setItems((prev) => {
      prev.forEach((it) => {
        if (it.thumbnailUrl && it.status === 'done') URL.revokeObjectURL(it.thumbnailUrl);
      });
      return prev.filter((it) => it.status !== 'done');
    });
  }, []);

  const pendingCount = items.filter((it) => it.status === 'pending').length;
  const doneCount = items.filter((it) => it.status === 'done').length;
  const errorCount = items.filter((it) => it.status === 'error').length;

  return (
    <div className={clsx('space-y-3', className)}>
      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={clsx(
          'relative flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200',
          isDragOver
            ? 'border-aurora-primary bg-aurora-primary/10 scale-[1.01]'
            : 'border-aurora-border hover:border-aurora-primary/50 hover:bg-aurora-surface/50',
        )}
      >
        <Upload
          className={clsx(
            'w-8 h-8 transition-colors',
            isDragOver ? 'text-aurora-primary' : 'text-aurora-text-muted',
          )}
        />
        <div className="text-center">
          <p className="text-sm text-aurora-text">
            {isDragOver ? 'Drop files here' : 'Drag & drop media files'}
          </p>
          <p className="text-2xs text-aurora-text-muted mt-1">
            Images: WebP, PNG, JPG, AVIF, GIF, BMP, SVG · Videos: MP4, WebM, MOV
          </p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_ALL}
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* File queue */}
      {items.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-aurora-text-muted">
              {items.length} file{items.length !== 1 ? 's' : ''} queued
            </span>
            <div className="flex gap-2">
              {doneCount > 0 && (
                <button
                  onClick={clearDone}
                  className="text-2xs text-aurora-text-muted hover:text-aurora-text"
                >
                  Clear done
                </button>
              )}
              {pendingCount > 0 && (
                <button
                  onClick={uploadAll}
                  disabled={isUploading}
                  className={clsx(
                    'flex items-center gap-1 px-2 py-1 rounded text-2xs font-medium transition-colors',
                    isUploading
                      ? 'bg-aurora-surface text-aurora-text-muted cursor-wait'
                      : 'bg-aurora-primary/20 text-aurora-primary hover:bg-aurora-primary/30',
                  )}
                >
                  {isUploading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <FileUp className="w-3 h-3" />
                  )}
                  Upload {pendingCount}
                </button>
              )}
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1 scrollbar-thin">
            {items.map((item, i) => (
              <div
                key={`${item.file.name}-${i}`}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-aurora-surface/50 border border-aurora-border/30"
              >
                {/* Thumbnail */}
                <div className="w-8 h-8 rounded overflow-hidden bg-aurora-surface shrink-0 flex items-center justify-center">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : mediaRepository.isVideo(item.file.type) ? (
                    <Film className="w-4 h-4 text-aurora-text-muted" />
                  ) : (
                    <Image className="w-4 h-4 text-aurora-text-muted" />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-2xs text-aurora-text truncate">{item.file.name}</p>
                  <p className="text-2xs text-aurora-text-muted">
                    {formatBytes(item.file.size)}
                    {item.error && (
                      <span className="text-red-400 ml-1">— {item.error}</span>
                    )}
                  </p>
                </div>

                {/* Status */}
                <div className="shrink-0">
                  {item.status === 'uploading' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-aurora-primary" />
                  )}
                  {item.status === 'done' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  {item.status === 'error' && (
                    <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                  )}
                  {item.status === 'pending' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeItem(i);
                      }}
                      className="p-0.5 rounded hover:bg-aurora-surface-hover text-aurora-text-muted"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Utility ───────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
