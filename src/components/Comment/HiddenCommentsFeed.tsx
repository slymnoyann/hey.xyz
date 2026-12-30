import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import Card from "@/components/Shared/UI/Card";
import cn from "@/helpers/cn";
import { FEED_CARD_SQUARE_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import useHiddenCommentFeedStore from "@/store/non-persisted/post/useHiddenCommentFeedStore";

interface HiddenCommentsFeedProps {
  hasHiddenComments: boolean;
}

const HiddenCommentsFeed = ({ hasHiddenComments }: HiddenCommentsFeedProps) => {
  const { t } = useLocale();
  const { setShowHiddenComments, showHiddenComments } =
    useHiddenCommentFeedStore();

  const handleToggleHiddenComments = useCallback(() => {
    setShowHiddenComments(!showHiddenComments);
  }, [setShowHiddenComments, showHiddenComments]);

  if (!hasHiddenComments && !showHiddenComments) {
    return null;
  }

  return (
    <Card
      className={cn(
        FEED_CARD_SQUARE_CLASS,
        "flex cursor-pointer items-center justify-center space-x-2.5 p-5"
      )}
      onClick={handleToggleHiddenComments}
    >
      <div>
        {showHiddenComments
          ? t("post.hiddenComments.hide")
          : t("post.hiddenComments.show")}
      </div>
      {showHiddenComments ? (
        <ChevronUpIcon className="size-icon-sm" />
      ) : (
        <ChevronDownIcon className="size-icon-sm" />
      )}
    </Card>
  );
};

export default HiddenCommentsFeed;
