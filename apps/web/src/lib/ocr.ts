// ═══════════════════════════════════════════════════════════════
// Aurora — OCR (Tesseract.js via CDN)
// Phase 6: wired into the Inspector "Extract text" action.
// Loads Tesseract from esm.sh at call time — no npm install needed,
// nothing is downloaded until the user actually triggers OCR.
// ═══════════════════════════════════════════════════════════════

// esm.sh serves tesseract.js as an ES module with its worker/wasm assets.
// We pin a major version for reproducibility.
const TESSERACT_CDN = 'https://esm.sh/tesseract.js@5';

interface TesseractModule {
  createWorker: (
    lang: string,
    oem?: unknown,
    options?: { logger?: (message: OcrProgress) => void },
  ) => Promise<{
    recognize: (source: string | Blob) => Promise<{ data: { text: string } }>;
    terminate: () => Promise<void>;
  }>;
}

let modulePromise: Promise<TesseractModule> | null = null;

async function loadTesseract(): Promise<TesseractModule> {
  if (!modulePromise) {
    // @vite-ignore keeps Vite from trying to pre-bundle a remote URL
    modulePromise = import(/* @vite-ignore */ TESSERACT_CDN) as Promise<TesseractModule>;
  }
  return modulePromise;
}

export interface OcrProgress {
  status: string;
  progress: number; // 0..1
}

/**
 * Extract text from an image using Tesseract.js.
 *
 * @param imageSource — URL, data URL, or Blob of the image
 * @param opts.lang — Tesseract language code(s), e.g. 'eng' or 'eng+spa'
 * @param opts.onProgress — optional progress callback for UI feedback
 * @returns Extracted plaintext (trimmed), or '' if OCR is unavailable
 */
export async function extractText(
  imageSource: string | Blob,
  opts: { lang?: string; onProgress?: (p: OcrProgress) => void } = {},
): Promise<string> {
  const { lang = 'eng', onProgress } = opts;
  try {
    const Tesseract = await loadTesseract();
    const worker = await Tesseract.createWorker(lang, undefined, {
      logger: onProgress
        ? (m: OcrProgress) => onProgress({ status: m.status, progress: m.progress })
        : undefined,
    });
    try {
      const { data } = await worker.recognize(imageSource);
      return data.text.trim();
    } finally {
      await worker.terminate();
    }
  } catch (err) {
    console.warn('[Aurora OCR] Tesseract unavailable:', err);
    return '';
  }
}

/**
 * True when the current bookmark is a good OCR candidate (image-like cover).
 */
export function canRunOcr(coverUrl: string | undefined, type: string): boolean {
  if (!coverUrl) return false;
  if (type === 'image') return true;
  return /\.(png|jpe?g|webp|gif|bmp|tiff?)($|\?)/i.test(coverUrl) || coverUrl.startsWith('data:image/');
}
