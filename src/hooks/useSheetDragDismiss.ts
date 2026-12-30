import type { CSSProperties, TouchEvent as ReactTouchEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_DISMISS_THRESHOLD_PX = 96;

interface UseSheetDragDismissOptions {
  /** False once the sheet has closed: it then leaves from where it was let go. */
  enabled: boolean;
  onDismiss?: () => void;
  thresholdPx?: number;
}

interface UseSheetDragDismissResult {
  grabberTouchHandlers: {
    onTouchCancel: () => void;
    onTouchEnd: () => void;
    onTouchMove: (event: ReactTouchEvent<HTMLElement>) => void;
    onTouchStart: (event: ReactTouchEvent<HTMLElement>) => void;
  };
  isDragging: boolean;
  panelDragStyle: CSSProperties | undefined;
}

/**
 * Grabber-only drag-to-dismiss for bottom sheets. Does not attach to the
 * scroll body so nested lists/editors keep vertical scrolling.
 *
 * The finger moves the sheet with `translate`; `transform` stays with the
 * sheet's own slide. The two add up, so a sheet dragged away carries on down
 * from the finger instead of springing back up first.
 */
const useSheetDragDismiss = ({
  enabled,
  onDismiss,
  thresholdPx = DEFAULT_DISMISS_THRESHOLD_PX
}: UseSheetDragDismissOptions): UseSheetDragDismissResult => {
  const startYRef = useRef(0);
  const dragYRef = useRef(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const resetDrag = useCallback(() => {
    dragYRef.current = 0;
    setDragY(0);
    setIsDragging(false);
  }, []);

  // Let go and still open (a composer that asks about its draft first, or the
  // next opening): the distance belongs to a drag that is over.
  useEffect(() => {
    if (enabled && !isDragging) {
      resetDrag();
    }
  }, [enabled, isDragging, resetDrag]);

  const handleTouchStart = useCallback(
    (event: ReactTouchEvent<HTMLElement>) => {
      if (!enabled || !onDismiss) {
        return;
      }

      startYRef.current = event.touches[0]?.clientY ?? 0;
      dragYRef.current = 0;
      setIsDragging(true);
    },
    [enabled, onDismiss]
  );

  const handleTouchMove = useCallback(
    (event: ReactTouchEvent<HTMLElement>) => {
      if (!enabled || !onDismiss || !isDragging) {
        return;
      }

      const currentY = event.touches[0]?.clientY ?? startYRef.current;
      const nextDragY = Math.max(0, currentY - startYRef.current);
      dragYRef.current = nextDragY;
      setDragY(nextDragY);
    },
    [enabled, isDragging, onDismiss]
  );

  const handleTouchEnd = useCallback(() => {
    if (!enabled || !onDismiss || dragYRef.current < thresholdPx) {
      resetDrag();
      return;
    }

    onDismiss();
    setIsDragging(false);
  }, [enabled, onDismiss, resetDrag, thresholdPx]);

  const offsetY = isDragging || !enabled ? dragY : 0;

  return {
    grabberTouchHandlers: {
      onTouchCancel: resetDrag,
      onTouchEnd: handleTouchEnd,
      onTouchMove: handleTouchMove,
      onTouchStart: handleTouchStart
    },
    isDragging,
    panelDragStyle:
      offsetY > 0
        ? ({
            transition: isDragging ? "none" : undefined,
            translate: `0 ${offsetY}px`
          } satisfies CSSProperties)
        : undefined
  };
};

export default useSheetDragDismiss;
