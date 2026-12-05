// ═══════════════════════════════════════════════════════════════
// Aurora — Long-Press Hook
// Touch long-press (800ms) → callback with position
// ═══════════════════════════════════════════════════════════════

import { useRef, useCallback } from 'react';

const LONG_PRESS_MS = 800;

/**
 * Returns touch event handlers that fire `onLongPress` after 800ms.
 * Cancels if the finger moves (scroll) or lifts early.
 */
export function useLongPress(
  onLongPress: (position: { x: number; y: number }) => void,
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const posRef = useRef({ x: 0, y: 0 });
  const firedRef = useRef(false);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      firedRef.current = false;
      const touch = e.touches[0];
      posRef.current = { x: touch.clientX, y: touch.clientY };
      timerRef.current = setTimeout(() => {
        firedRef.current = true;
        onLongPress(posRef.current);
        timerRef.current = null;
        // Vibrate if available (PWA UX feedback)
        if (navigator.vibrate) navigator.vibrate(30);
      }, LONG_PRESS_MS);
    },
    [onLongPress],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      clear();
      // Prevent click from firing after long-press
      if (firedRef.current) {
        e.preventDefault();
        firedRef.current = false;
      }
    },
    [clear],
  );

  const onTouchMove = useCallback(() => {
    clear();
  }, [clear]);

  return { onTouchStart, onTouchEnd, onTouchMove };
}
