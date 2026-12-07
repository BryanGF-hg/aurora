// ═══════════════════════════════════════════════════════════════
// Aurora — LazyImage
// IntersectionObserver-based lazy loading for bookmark covers.
// - loading="lazy" + decoding="async" on <img>
// - Revokes ObjectURLs when the image scrolls off-screen
// - Placeholder skeleton while loading
// ═══════════════════════════════════════════════════════════════

import { useState, useRef, useEffect, useCallback, memo, type CSSProperties, type SyntheticEvent } from 'react';

interface LazyImageProps {
  src: string | undefined | null;
  alt: string;
  className?: string;
  style?: CSSProperties;
  /** Fallback src to try on error (e.g. richThumb) */
  fallbackSrc?: string;
  /** If the src is an ObjectURL (blob:) it will be revoked when off-screen */
  isObjectUrl?: boolean;
  /** Callback when image errors */
  onError?: (e: SyntheticEvent<HTMLImageElement>) => void;
  /** Prevent browser-native drag of the image */
  draggable?: boolean;
}

/**
 * Lazy-loaded image with IntersectionObserver.
 * - Shows a skeleton placeholder until visible + loaded.
 * - Uses native loading="lazy" + decoding="async" as baseline.
 * - For ObjectURLs (blob:), revokes them when image scrolls out
 *   of viewport to free memory.
 */
export const LazyImage = memo(function LazyImage({
  src,
  alt,
  className = '',
  style,
  fallbackSrc,
  isObjectUrl = false,
  onError,
  draggable,
}: LazyImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const revokedRef = useRef(false);

  // IntersectionObserver: track when element enters/leaves viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        } else if (isObjectUrl && loaded && !revokedRef.current) {
          // Off-screen and it's a blob URL — revoke to free memory
          // (only if it was fully loaded, to avoid revoking mid-load)
          if (src?.startsWith('blob:')) {
            try {
              URL.revokeObjectURL(src);
              revokedRef.current = true;
            } catch {
              // already revoked
            }
          }
        }
      },
      {
        rootMargin: '200px 0px', // start loading 200px before entering viewport
        threshold: 0,
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [src, isObjectUrl, loaded]);

  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  const handleError = useCallback(
    (e: SyntheticEvent<HTMLImageElement>) => {
      if (fallbackSrc && !error) {
        setError(true);
        e.currentTarget.src = fallbackSrc;
      }
      onError?.(e);
    },
    [fallbackSrc, error, onError],
  );

  // If the src is revoked, show placeholder
  if (revokedRef.current) {
    return (
      <div
        ref={containerRef}
        className={className}
        style={{
          ...style,
          backgroundColor: 'var(--aurora-surface-hover)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span className="text-aurora-text-muted text-xs">📷</span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={className} style={{ ...style, position: 'relative' }}>
      {/* Skeleton placeholder while loading */}
      {!loaded && isVisible && (
        <div
          className="absolute inset-0 animate-pulse"
          style={{ backgroundColor: 'var(--aurora-surface-hover)' }}
        />
      )}

      {/* Only render img when visible (intersection observed) */}
      {isVisible && src && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
          draggable={draggable}
          onLoad={handleLoad}
          onError={handleError}
          style={{ opacity: loaded ? 1 : 0, transition: 'opacity 150ms ease-in' }}
        />
      )}

      {/* Empty state when no src */}
      {!src && (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ backgroundColor: 'var(--aurora-surface-hover)' }}
        >
          <span className="text-aurora-text-muted text-xs">📷</span>
        </div>
      )}
    </div>
  );
});
