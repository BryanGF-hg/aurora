// ═══════════════════════════════════════════════════════════════
// Aurora — useVirtualList hook
// Windowed rendering: only mount DOM nodes for visible items
// + a small overscan buffer. Zero dependencies.
// ═══════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useRef, useMemo, type RefObject } from 'react';

export interface VirtualListOptions {
  /** Total number of items in the list */
  itemCount: number;
  /** Estimated height of each item in px (can vary per view mode) */
  estimatedItemHeight: number;
  /** Number of items to render above/below the visible window */
  overscan?: number;
  /** Number of columns (for grid layouts) — default 1 */
  columns?: number;
  /** The scrollable container element ref */
  containerRef: RefObject<HTMLElement | null>;
}

export interface VirtualListResult {
  /** Index range to render: [startIndex, endIndex) */
  startIndex: number;
  endIndex: number;
  /** Total height of the virtual list (for the spacer) */
  totalHeight: number;
  /** Offset from top for the first rendered item */
  offsetTop: number;
  /** Visible items count (for diagnostics) */
  visibleCount: number;
}

/**
 * Custom hook for windowed/virtual list rendering.
 *
 * Usage:
 * ```tsx
 * const scrollRef = useRef<HTMLDivElement>(null);
 * const { startIndex, endIndex, totalHeight, offsetTop } = useVirtualList({
 *   itemCount: bookmarks.length,
 *   estimatedItemHeight: 72,
 *   overscan: 5,
 *   columns: 1,
 *   containerRef: scrollRef,
 * });
 *
 * const visibleSlice = bookmarks.slice(startIndex, endIndex);
 *
 * return (
 *   <div ref={scrollRef} style={{ overflowY: 'auto', height: '100%' }}>
 *     <div style={{ height: totalHeight, position: 'relative' }}>
 *       <div style={{ transform: `translateY(${offsetTop}px)` }}>
 *         {visibleSlice.map(...)}
 *       </div>
 *     </div>
 *   </div>
 * );
 * ```
 */
export function useVirtualList({
  itemCount,
  estimatedItemHeight,
  overscan = 5,
  columns = 1,
  containerRef,
}: VirtualListOptions): VirtualListResult {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const rafId = useRef(0);

  // Track scroll position with rAF throttle
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Initial measurement
    setContainerHeight(el.clientHeight);
    setScrollTop(el.scrollTop);

    const onScroll = () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
      rafId.current = requestAnimationFrame(() => {
        setScrollTop(el.scrollTop);
      });
    };

    // Observe container resize
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setContainerHeight(entry.contentRect.height);
        }
      });
      ro.observe(el);
    }

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (rafId.current) cancelAnimationFrame(rafId.current);
      ro?.disconnect();
    };
  }, [containerRef]);

  // Reset scroll to top whenever the item count changes (navigation switch)
  const prevCount = useRef(itemCount);
  useEffect(() => {
    if (itemCount !== prevCount.current) {
      containerRef.current?.scrollTo({ top: 0 });
      setScrollTop(0);
    }
    prevCount.current = itemCount;
  }, [itemCount, containerRef]);

  return useMemo(() => {
    const rowHeight = estimatedItemHeight;
    const cols = Math.max(1, columns);
    const rowCount = Math.ceil(itemCount / cols);
    const totalHeight = rowCount * rowHeight;

    if (containerHeight === 0 || itemCount === 0) {
      return {
        startIndex: 0,
        endIndex: Math.min(itemCount, 20), // initial batch before measurement
        totalHeight,
        offsetTop: 0,
        visibleCount: 0,
      };
    }

    // Which row is at the top of the scroll?
    const startRow = Math.floor(scrollTop / rowHeight);
    // How many rows fit in the viewport?
    const visibleRows = Math.ceil(containerHeight / rowHeight);

    // Apply overscan (in rows)
    const overscanRows = Math.ceil(overscan / cols);
    const firstRow = Math.max(0, startRow - overscanRows);
    const lastRow = Math.min(rowCount - 1, startRow + visibleRows + overscanRows);

    const startIndex = firstRow * cols;
    const endIndex = Math.min(itemCount, (lastRow + 1) * cols);
    const offsetTop = firstRow * rowHeight;

    return {
      startIndex,
      endIndex,
      totalHeight,
      offsetTop,
      visibleCount: endIndex - startIndex,
    };
  }, [itemCount, estimatedItemHeight, columns, scrollTop, containerHeight, overscan]);
}
