import {
  type RefCallback,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useState
} from "react";
import useLoadMoreOnIntersect from "@/hooks/useLoadMoreOnIntersect";

interface UsePostFeedInfiniteScrollOptions {
  handleEndReached: () => Promise<void>;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  scrollRootRef?: RefObject<HTMLElement | null>;
}

export const usePostFeedInfiniteScroll = ({
  handleEndReached,
  hasMore = false,
  isLoadingMore = false,
  scrollRootRef
}: UsePostFeedInfiniteScrollOptions) => {
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setScrollRoot(scrollRootRef?.current ?? null);
  }, [scrollRootRef]);

  const intersectDisabled = !hasMore || isLoadingMore;

  const loadMoreSentinelRef = useLoadMoreOnIntersect(handleEndReached, {
    disabled: intersectDisabled,
    root: scrollRoot,
    rootMargin: "800px"
  });

  const assignLoadMoreSentinelRef = useCallback<RefCallback<HTMLDivElement>>(
    (node) => {
      loadMoreSentinelRef(node);
    },
    [loadMoreSentinelRef]
  );

  return {
    loadMoreSentinelRef: assignLoadMoreSentinelRef
  };
};

export default usePostFeedInfiniteScroll;
