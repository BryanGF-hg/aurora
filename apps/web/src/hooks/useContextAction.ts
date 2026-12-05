// ═══════════════════════════════════════════════════════════════
// Aurora — Context Action Hook
// Double-click (PC) / long-press 3s (mobile) → open context menu
// ═══════════════════════════════════════════════════════════════

import { useRef, useCallback } from 'react';

const LONG_PRESS_MS = 800; // 800ms for mobile long-press (3s too long for UX)

export interface ContextActionHandlers {
  onDoubleClick: (e: React.MouseEvent) => void;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
  onTouchMove: () => void;
}

/**
 * Returns event handlers for double-click (desktop) and long-press (mobile)
 * that both trigger the same `onContextAction` callback.
 *
 * Usage:
 * ```tsx
 * const handlers = useContextAction(() => openContextMenu(bookmark));
 * <div {...handlers}> ... </div>
 * ```
 */
export function useContextAction(
  onContextAction: (position: { x: number; y: number }) => void,
): ContextActionHandlers {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const posRef = useRef({ x: 0, y: 0 });

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const onDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      onContextAction({ x: e.clientX, y: e.clientY });
    },
    [onContextAction],
  );

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      const touch = e.touches[0];
      posRef.current = { x: touch.clientX, y: touch.clientY };
      timerRef.current = setTimeout(() => {
        onContextAction(posRef.current);
        timerRef.current = null;
      }, LONG_PRESS_MS);
    },
    [onContextAction],
  );

  const onTouchEnd = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const onTouchMove = useCallback(() => {
    // Cancel if finger moves (user is scrolling, not long-pressing)
    clearTimer();
  }, [clearTimer]);

  return { onDoubleClick, onTouchStart, onTouchEnd, onTouchMove };
}
