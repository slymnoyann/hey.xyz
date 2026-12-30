import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import type { MouseEvent, ReactNode } from "react";
import { memo, useCallback } from "react";
import Card from "@/components/Shared/UI/Card";
import { hapticSelection } from "@/helpers/haptics";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { ContentWarning } from "@/indexer/generated";
import useRevealedContentWarningPostsStore from "@/store/non-persisted/post/useRevealedContentWarningPostsStore";

interface ContentWarningPostHiderProps {
  children: ReactNode;
  postId: string;
  warning: ContentWarning;
}

const warningLabelKey = (
  warning: ContentWarning
):
  | "post.contentWarning.nsfw"
  | "post.contentWarning.sensitive"
  | "post.contentWarning.spoiler" => {
  if (warning === ContentWarning.Spoiler) {
    return "post.contentWarning.spoiler";
  }

  if (warning === ContentWarning.Sensitive) {
    return "post.contentWarning.sensitive";
  }

  return "post.contentWarning.nsfw";
};

const ContentWarningPostHider = ({
  children,
  postId,
  warning
}: ContentWarningPostHiderProps) => {
  const { t } = useLocale();
  const { hidePost, revealedPostIds, revealPost } =
    useRevealedContentWarningPostsStore();
  const isRevealed = Boolean(revealedPostIds[postId]);

  const handleToggle = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      stopEventPropagation(event);
      hapticSelection();

      if (isRevealed) {
        hidePost(postId);
        return;
      }

      revealPost(postId);
    },
    [hidePost, isRevealed, postId, revealPost]
  );

  const message = t("post.contentWarning.hidden").replace(
    "{label}",
    t(warningLabelKey(warning))
  );

  return (
    <div className="pointer-events-auto">
      <Card className="!bg-surface-inset mt-2" variant="panel">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2 text-sm text-text-secondary">
            <ExclamationTriangleIcon className="size-icon-sm shrink-0" />
            <span className="min-w-0 truncate">{message}</span>
          </div>
          <button
            aria-label={
              isRevealed
                ? t("post.contentWarning.hide")
                : t("post.contentWarning.show")
            }
            className="shrink-0 font-medium text-sm text-text-primary"
            onClick={handleToggle}
            type="button"
          >
            {isRevealed
              ? t("post.contentWarning.hide")
              : t("post.contentWarning.show")}
          </button>
        </div>
      </Card>
      {isRevealed ? children : null}
    </div>
  );
};

export default memo(ContentWarningPostHider);
