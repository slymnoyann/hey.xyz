import { memo } from "react";
import FeedPostRowShimmer, {
  FEED_POST_ROW_SHIMMER_VARIANTS
} from "@/components/Shared/Shimmer/FeedPostRowShimmer";
import Card from "@/components/Shared/UI/Card";
import cn from "@/helpers/cn";
import { FEED_CARD_SQUARE_CLASS } from "@/helpers/surfaceLayers";

interface FeedPostsShimmerProps {
  className?: string;
  count?: number;
  fillViewport?: boolean;
  /** Applied only to the first media row, not the rest of the list. */
  firstMediaHeightPx?: number | null;
  hideCard?: boolean;
}

const FeedPostsShimmer = ({
  className,
  count = 6,
  fillViewport = true,
  firstMediaHeightPx = null,
  hideCard = false
}: FeedPostsShimmerProps) => {
  let reservedFirstMedia = false;
  const content = (
    <div
      aria-busy="true"
      aria-live="polite"
      className={cn("min-w-0", fillViewport && "min-h-[80vh]")}
    >
      {Array.from({ length: count }, (_, index) => {
        const variant =
          FEED_POST_ROW_SHIMMER_VARIANTS[
            index % FEED_POST_ROW_SHIMMER_VARIANTS.length
          ];
        const mediaHeightPx =
          variant === "media" && !reservedFirstMedia
            ? firstMediaHeightPx
            : null;

        if (variant === "media") {
          reservedFirstMedia = true;
        }

        return (
          <FeedPostRowShimmer
            key={index}
            mediaHeightPx={mediaHeightPx}
            variant={variant}
          />
        );
      })}
    </div>
  );

  if (hideCard) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card className={cn(FEED_CARD_SQUARE_CLASS, "overflow-hidden", className)}>
      {content}
    </Card>
  );
};

export default memo(FeedPostsShimmer);
