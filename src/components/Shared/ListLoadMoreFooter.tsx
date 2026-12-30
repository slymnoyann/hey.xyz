import { memo, type RefObject, useLayoutEffect, useState } from "react";
import cn from "@/helpers/cn";
import useLoadMoreOnIntersect from "@/hooks/useLoadMoreOnIntersect";
import { useLocale } from "@/hooks/useLocale";

interface ListLoadMoreFooterProps {
  hasMore?: boolean;
  isLoading?: boolean;
  disabled?: boolean;
  onLoadMore: () => void | Promise<void>;
  scrollRootRef?: RefObject<HTMLElement | null>;
  className?: string;
  compact?: boolean;
}

const ListLoadMoreFooter = ({
  hasMore = true,
  isLoading = false,
  disabled = false,
  onLoadMore,
  scrollRootRef,
  className,
  compact = false
}: ListLoadMoreFooterProps) => {
  const { t } = useLocale();
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setScrollRoot(scrollRootRef?.current ?? null);
  }, [scrollRootRef]);

  const loadMoreSentinelRef = useLoadMoreOnIntersect(onLoadMore, {
    disabled: !hasMore || isLoading || disabled,
    root: scrollRoot,
    rootMargin: "800px"
  });

  if (!hasMore) {
    return null;
  }

  return (
    <div
      aria-hidden
      className={cn(
        compact ? "h-px w-full" : "h-px w-full shrink-0",
        className
      )}
      ref={loadMoreSentinelRef}
    >
      <span className="sr-only">{t("home.feed.loadMore")}</span>
    </div>
  );
};

export default memo(ListLoadMoreFooter);
