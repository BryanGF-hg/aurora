// ═══════════════════════════════════════════════════════════════
// Aurora — Media Repository
// CRUD for local media blobs (images, videos stored in IndexedDB)
// ═══════════════════════════════════════════════════════════════

import { db } from '../db';
import type { MediaBlob } from '@/types';

const IMAGE_TYPES = ['image/webp', 'image/png', 'image/jpeg', 'image/avif', 'image/gif', 'image/bmp', 'image/svg+xml'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_THUMBNAIL_DIM = 320;

export interface IMediaRepository {
  store(file: File, bookmarkId: string): Promise<MediaBlob>;
  getByBookmark(bookmarkId: string): Promise<MediaBlob | undefined>;
  getById(id: string): Promise<MediaBlob | undefined>;
  delete(id: string): Promise<void>;
  deleteByBookmark(bookmarkId: string): Promise<void>;
  getTotalSize(): Promise<number>;
  isImage(mime: string): boolean;
  isVideo(mime: string): boolean;
  isSupported(mime: string): boolean;
  generateThumbnail(file: File): Promise<ArrayBuffer | null>;
}

class MediaRepository implements IMediaRepository {
  isImage(mime: string): boolean {
    return IMAGE_TYPES.includes(mime);
  }

  isVideo(mime: string): boolean {
    return VIDEO_TYPES.includes(mime);
  }

  isSupported(mime: string): boolean {
    return this.isImage(mime) || this.isVideo(mime);
  }

  /** Generate a thumbnail for images. Returns null for videos or on error. */
  async generateThumbnail(file: File): Promise<ArrayBuffer | null> {
    if (!this.isImage(file.type) || file.type === 'image/svg+xml') return null;

    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(MAX_THUMBNAIL_DIM / bitmap.width, MAX_THUMBNAIL_DIM / bitmap.height, 1);
      const w = Math.round(bitmap.width * scale);
      const h = Math.round(bitmap.height * scale);

      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();

      const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.7 });
      return blob.arrayBuffer();
    } catch {
      return null;
    }
  }

  /** Store a file as a MediaBlob linked to a bookmark. */
  async store(file: File, bookmarkId: string): Promise<MediaBlob> {
    if (!this.isSupported(file.type)) {
      throw new Error(`Unsupported media type: ${file.type}`);
    }

    const [data, thumbnailData] = await Promise.all([
      file.arrayBuffer(),
      this.generateThumbnail(file),
    ]);

    const blob: MediaBlob = {
      id: crypto.randomUUID(),
      bookmarkId,
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      data,
      thumbnailData,
      createdAt: Date.now(),
    };

    await db.mediaBlobs.add(blob);
    return blob;
  }

  async getByBookmark(bookmarkId: string): Promise<MediaBlob | undefined> {
    return db.mediaBlobs.where('bookmarkId').equals(bookmarkId).first();
  }

  async getById(id: string): Promise<MediaBlob | undefined> {
    return db.mediaBlobs.get(id);
  }

  async delete(id: string): Promise<void> {
    await db.mediaBlobs.delete(id);
  }

  async deleteByBookmark(bookmarkId: string): Promise<void> {
    await db.mediaBlobs.where('bookmarkId').equals(bookmarkId).delete();
  }

  /** Sum of all stored blob sizes in bytes. */
  async getTotalSize(): Promise<number> {
    let total = 0;
    await db.mediaBlobs.each((blob) => {
      total += blob.size;
    });
    return total;
  }
}

export const mediaRepository = new MediaRepository();
