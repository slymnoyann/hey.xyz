import { type RefObject, useEffect, useRef, useState } from "react";
import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";

interface UsePullToRefreshOptions {
  targetRef: RefObject<HTMLElement | null>;
  enabled?: boolean;
  threshold?: number;
  onRefresh: () => void;
}

const DEFAULT_THRESHOLD = 80;

const usePullToRefresh = ({
  targetRef,
  enabled = true,
  threshold = DEFAULT_THRESHOLD,
  onRefresh
}: UsePullToRefreshOptions): {
  pullDistance: number;
  isRefreshing: boolean;
} => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startYRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const isRefreshingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  useEffect(() => {
    const el = targetRef.current;
    if (!enabled || !el) {
      return;
    }

    const mediaQuery = window.matchMedia(MOBILE_MAX_WIDTH_QUERY);
    let attached = false;

    const resetPull = (): void => {
      startYRef.current = null;
      activeRef.current = false;
      pullDistanceRef.current = 0;
      setPullDistance(0);
    };

    const handleTouchStart = (event: TouchEvent): void => {
      if (
        isRefreshingRef.current ||
        el.scrollTop > 0 ||
        event.touches.length !== 1
      ) {
        startYRef.current = null;
        activeRef.current = false;
        return;
      }
      startYRef.current = event.touches[0].clientY;
      activeRef.current = true;
    };

    const handleTouchMove = (event: TouchEvent): void => {
      if (!activeRef.current || startYRef.current == null) {
        return;
      }
      if (el.scrollTop > 0) {
        resetPull();
        return;
      }
      const delta = event.touches[0].clientY - startYRef.current;
      if (delta <= 0) {
        pullDistanceRef.current = 0;
        setPullDistance(0);
        return;
      }
      const damped = Math.min(delta * 0.5, threshold * 1.5);
      pullDistanceRef.current = damped;
      setPullDistance(damped);
    };

    const handleTouchEnd = (): void => {
      if (!activeRef.current) {
        return;
      }
      activeRef.current = false;
      startYRef.current = null;
      if (pullDistanceRef.current >= threshold) {
        isRefreshingRef.current = true;
        setIsRefreshing(true);
        try {
          onRefreshRef.current();
        } catch {
          //
        }
        window.setTimeout(() => {
          isRefreshingRef.current = false;
          setIsRefreshing(false);
          pullDistanceRef.current = 0;
          setPullDistance(0);
        }, 700);
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    const attach = (): void => {
      if (attached) {
        return;
      }
      attached = true;
      el.addEventListener("touchstart", handleTouchStart, { passive: true });
      el.addEventListener("touchmove", handleTouchMove, { passive: true });
      el.addEventListener("touchend", handleTouchEnd, { passive: true });
      el.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    };

    const detach = (): void => {
      if (!attached) {
        return;
      }
      attached = false;
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
      el.removeEventListener("touchcancel", handleTouchEnd);
      resetPull();
    };

    const syncMobile = (): void => {
      if (mediaQuery.matches) {
        attach();
        return;
      }
      detach();
    };

    syncMobile();
    mediaQuery.addEventListener("change", syncMobile);

    return () => {
      mediaQuery.removeEventListener("change", syncMobile);
      detach();
    };
  }, [enabled, targetRef, threshold]);

  return { isRefreshing, pullDistance };
};

export default usePullToRefresh;
