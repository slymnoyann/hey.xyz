import { EyeSlashIcon } from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { memo, useCallback } from "react";
import Card from "@/components/Shared/UI/Card";
import { hapticSelection } from "@/helpers/haptics";
import type { MutedWord } from "@/helpers/mutedWords/types";
import { useLocale } from "@/hooks/useLocale";
import useRevealedMutedWordPostsStore from "@/store/non-persisted/post/useRevealedMutedWordPostsStore";

interface MutedWordPostHiderProps {
  children: ReactNode;
  match: MutedWord;
  postId: string;
}

const MutedWordPostHider = ({
  children,
  match,
  postId
}: MutedWordPostHiderProps) => {
  const { t } = useLocale();
  const { hidePost, revealedPostIds, revealPost } =
    useRevealedMutedWordPostsStore();
  const isRevealed = Boolean(revealedPostIds[postId]);

  const handleToggle = useCallback(() => {
    hapticSelection();

    if (isRevealed) {
      hidePost(postId);
      return;
    }

    revealPost(postId);
  }, [hidePost, isRevealed, postId, revealPost]);

  const message = t("post.mutedWord.hiddenWithWord").replace(
    "{word}",
    match.value
  );

  return (
    <div>
      <Card className="!bg-surface-inset mt-2" variant="panel">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2 text-sm text-text-secondary">
            <EyeSlashIcon className="size-icon-sm shrink-0" />
            <span className="min-w-0 truncate">{message}</span>
          </div>
          <button
            aria-label={
              isRevealed ? t("post.mutedWord.hide") : t("post.mutedWord.show")
            }
            className="shrink-0 font-medium text-sm text-text-primary"
            onClick={handleToggle}
            type="button"
          >
            {isRevealed ? t("post.mutedWord.hide") : t("post.mutedWord.show")}
          </button>
        </div>
      </Card>
      {isRevealed ? children : null}
    </div>
  );
};

export default memo(MutedWordPostHider);
