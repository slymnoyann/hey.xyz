import { useCallback, useEffect, useRef, useState } from "react";

const SWIPE_THRESHOLD_PX = 48;
const MIN_PINCH_SCALE = 1;
const MAX_PINCH_SCALE = 3;

interface UseLightboxGesturesOptions {
  enabled: boolean;
  imageCount: number;
  onNext: () => void;
  onPrevious: () => void;
  /** When false, single-finger swipe won't navigate or steal the carousel. */
  enableSwipeNavigation?: boolean;
}

const getPointerDistance = (
  first: { x: number; y: number },
  second: { x: number; y: number }
): number => Math.hypot(second.x - first.x, second.y - first.y);

const useLightboxGestures = ({
  enabled,
  imageCount,
  onNext,
  onPrevious,
  enableSwipeNavigation = true
}: UseLightboxGesturesOptions) => {
  const [scale, setScale] = useState(MIN_PINCH_SCALE);
  const [translateX, setTranslateX] = useState(0);
  const [translateY, setTranslateY] = useState(0);
  const swipeStartXRef = useRef<number | null>(null);
  const panStartRef = useRef<{ x: number; y: number } | null>(null);
  const panOriginRef = useRef({ x: 0, y: 0 });
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(MIN_PINCH_SCALE);

  const resetGestures = useCallback(() => {
    setScale(MIN_PINCH_SCALE);
    setTranslateX(0);
    setTranslateY(0);
    swipeStartXRef.current = null;
    panStartRef.current = null;
    pointersRef.current.clear();
    pinchStartDistanceRef.current = null;
  }, []);

  useEffect(() => {
    if (!enabled) {
      resetGestures();
    }
  }, [enabled, resetGestures]);

  const handleSurfacePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!enabled) {
        return;
      }

      pointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY
      });

      if (pointersRef.current.size === 1) {
        swipeStartXRef.current = event.clientX;
        panStartRef.current = { x: event.clientX, y: event.clientY };
        panOriginRef.current = { x: translateX, y: translateY };
      }

      if (pointersRef.current.size === 2) {
        const [first, second] = [...pointersRef.current.values()];
        pinchStartDistanceRef.current = getPointerDistance(first, second);
        pinchStartScaleRef.current = scale;
        swipeStartXRef.current = null;

        for (const pointerId of pointersRef.current.keys()) {
          try {
            event.currentTarget.setPointerCapture(pointerId);
          } catch {
            // Pointer may already be released.
          }
        }

        return;
      }

      // Avoid stealing the Reels horizontal carousel until zoomed / pinching.
      if (scale > MIN_PINCH_SCALE || enableSwipeNavigation) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    },
    [enableSwipeNavigation, enabled, scale, translateX, translateY]
  );

  const handleSurfacePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!enabled || !event.currentTarget.hasPointerCapture(event.pointerId)) {
        return;
      }

      pointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY
      });

      if (pointersRef.current.size >= 2) {
        const [first, second] = [...pointersRef.current.values()];

        if (!pinchStartDistanceRef.current) {
          pinchStartDistanceRef.current = getPointerDistance(first, second);
          pinchStartScaleRef.current = scale;
        }

        const distance = getPointerDistance(first, second);
        const ratio = distance / (pinchStartDistanceRef.current || distance);
        const nextScale = Math.min(
          MAX_PINCH_SCALE,
          Math.max(MIN_PINCH_SCALE, pinchStartScaleRef.current * ratio)
        );
        setScale(nextScale);

        if (nextScale === MIN_PINCH_SCALE) {
          setTranslateX(0);
          setTranslateY(0);
        }

        return;
      }

      if (scale > MIN_PINCH_SCALE && panStartRef.current) {
        const deltaX = event.clientX - panStartRef.current.x;
        const deltaY = event.clientY - panStartRef.current.y;
        setTranslateX(panOriginRef.current.x + deltaX);
        setTranslateY(panOriginRef.current.y + deltaY);
        return;
      }

      if (
        !enableSwipeNavigation ||
        swipeStartXRef.current === null ||
        imageCount <= 1
      ) {
        return;
      }

      const deltaX = event.clientX - swipeStartXRef.current;
      setTranslateX(deltaX * 0.35);
    },
    [enableSwipeNavigation, enabled, imageCount, scale]
  );

  const handleSurfacePointerUp = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!enabled) {
        return;
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      pointersRef.current.delete(event.pointerId);

      if (pointersRef.current.size > 0) {
        return;
      }

      pinchStartDistanceRef.current = null;

      if (scale > MIN_PINCH_SCALE) {
        panStartRef.current = null;
        return;
      }

      if (enableSwipeNavigation && swipeStartXRef.current !== null) {
        const deltaX = event.clientX - swipeStartXRef.current;

        if (deltaX <= -SWIPE_THRESHOLD_PX && imageCount > 1) {
          onNext();
        } else if (deltaX >= SWIPE_THRESHOLD_PX && imageCount > 1) {
          onPrevious();
        }
      }

      swipeStartXRef.current = null;
      panStartRef.current = null;

      if (enableSwipeNavigation || scale <= MIN_PINCH_SCALE) {
        setTranslateX(0);
        setTranslateY(0);
      }
    },
    [enableSwipeNavigation, enabled, imageCount, onNext, onPrevious, scale]
  );

  const handleSurfacePointerCancel = useCallback(() => {
    pointersRef.current.clear();
    pinchStartDistanceRef.current = null;
    swipeStartXRef.current = null;
    panStartRef.current = null;
    setTranslateX(0);
    setTranslateY(0);
  }, []);

  const handleImageDoubleClick = useCallback(() => {
    if (!enabled) {
      return;
    }

    if (scale > MIN_PINCH_SCALE) {
      resetGestures();
      return;
    }

    setScale(2);
  }, [enabled, resetGestures, scale]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!enabled || prefersReducedMotion) {
      return;
    }

    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }

      event.preventDefault();
      const nextScale = Math.min(
        MAX_PINCH_SCALE,
        Math.max(MIN_PINCH_SCALE, scale + (event.deltaY < 0 ? 0.12 : -0.12))
      );
      setScale(nextScale);

      if (nextScale === MIN_PINCH_SCALE) {
        setTranslateX(0);
        setTranslateY(0);
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      window.removeEventListener("wheel", handleWheel);
    };
  }, [enabled, scale]);

  const imageStyle = {
    touchAction: scale > MIN_PINCH_SCALE ? "none" : "pan-y",
    transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`
  };

  return {
    handleImageDoubleClick,
    handleSurfacePointerCancel,
    handleSurfacePointerDown,
    handleSurfacePointerMove,
    handleSurfacePointerUp,
    imageStyle,
    resetGestures,
    scale
  };
};

export default useLightboxGestures;
