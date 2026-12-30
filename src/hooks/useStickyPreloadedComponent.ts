import { useRef } from "react";

/**
 * The keep-alive layers render a route page either as the preloaded component
 * (no Suspense, no fallback frame) or through `React.lazy`. Switching from the
 * lazy one to the preloaded one while the page is mounted changes the element
 * type, so React unmounts the page and mounts it again: every query and
 * mount-time request of the page goes out a second time and its state resets.
 *
 * This keeps whichever component the layer mounted with until the layer stops
 * rendering. A layer that mounts after the chunk is ready still gets the
 * preloaded component.
 */
const useStickyPreloadedComponent = <T>(
  preloaded: T | null,
  lazyComponent: T,
  isRendering: boolean
): T => {
  const mountedWithRef = useRef<T | null>(null);

  if (!isRendering) {
    mountedWithRef.current = null;
    return preloaded ?? lazyComponent;
  }

  mountedWithRef.current ??= preloaded ?? lazyComponent;

  return mountedWithRef.current;
};

export default useStickyPreloadedComponent;
