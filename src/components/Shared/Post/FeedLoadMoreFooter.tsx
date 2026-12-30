import { memo } from "react";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";

interface FeedLoadMoreFooterProps {
  loadMoreSentinelRef?: (node: HTMLDivElement | null) => void;
  className?: string;
}

const FeedLoadMoreFooter = ({
  loadMoreSentinelRef,
  className
}: FeedLoadMoreFooterProps) => {
  const { t } = useLocale();

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none h-px w-full shrink-0 [overflow-anchor:none]",
        className
      )}
      ref={loadMoreSentinelRef}
    >
      <span className="sr-only">{t("home.feed.loadMore")}</span>
    </div>
  );
};

export default memo(FeedLoadMoreFooter);
