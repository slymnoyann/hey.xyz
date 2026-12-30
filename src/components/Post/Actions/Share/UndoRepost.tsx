import { useApolloClient } from "@apollo/client";
import { MenuItem } from "@headlessui/react";
import { type Dispatch, type SetStateAction, useCallback, useRef } from "react";
import { toast } from "sonner";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { isRepost } from "@/helpers//postHelpers";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { openLoginModal } from "@/helpers/openLoginModal";
import {
  applyOptimisticRepostUndo,
  finalizeOptimisticRepostUndo,
  type RepostUndoApplyMode,
  revertOptimisticRepostUndo
} from "@/helpers/optimisticShareStatActions";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import { refetchPostShareReferences } from "@/helpers/refetchPostShareReferences";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type AnyPostFragment,
  useDeletePostMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface UndoRepostProps {
  post: AnyPostFragment;
  isSubmitting: boolean;
  setIsSubmitting: Dispatch<SetStateAction<boolean>>;
}

const UndoRepost = ({
  post,
  isSubmitting,
  setIsSubmitting
}: UndoRepostProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const apolloClient = useApolloClient();
  const { cache } = apolloClient;
  const handleTransactionLifecycle = useTransactionLifecycle();
  const undoApplyModeRef = useRef<RepostUndoApplyMode | null>(null);

  const targetPost = isRepost(post) ? post?.repostOf : post;
  const baselineReposts = sanitizePostStatCount(targetPost.stats?.reposts ?? 0);

  const applyOptimisticUndoRepost = useCallback(() => {
    undoApplyModeRef.current = applyOptimisticRepostUndo(
      cache,
      targetPost.id,
      targetPost.operations,
      baselineReposts
    );
  }, [baselineReposts, cache, targetPost.id, targetPost.operations]);

  const revertOptimisticUndoRepost = useCallback(() => {
    const mode = undoApplyModeRef.current;
    if (!mode) {
      return;
    }

    revertOptimisticRepostUndo(
      cache,
      targetPost.id,
      targetPost.operations,
      mode,
      baselineReposts
    );
    undoApplyModeRef.current = null;
  }, [baselineReposts, cache, targetPost.id, targetPost.operations]);

  const updateCache = () => {
    cache.evict({ id: cache.identify(post) });
  };

  const onCompleted = async () => {
    setIsSubmitting(false);
    finalizeOptimisticRepostUndo(cache, targetPost.id);
    undoApplyModeRef.current = null;
    updateCache();
    await refetchPostShareReferences(apolloClient, targetPost.id);
    toast.success(t("post.repost.undoSuccess"));
  };

  const onError = useCallback(
    (error?: unknown) => {
      revertOptimisticUndoRepost();
      setIsSubmitting(false);
      errorToast(error);
    },
    [revertOptimisticUndoRepost, setIsSubmitting]
  );

  const [undoRepost] = useDeletePostMutation({
    onCompleted: async ({ deletePost }) => {
      if (deletePost.__typename === "DeletePostResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: deletePost
      });
    }
  });

  const handleUndoRepost = async () => {
    if (!currentAccount) {
      openLoginModal();
      return;
    }

    setIsSubmitting(true);
    umami.track("undo_repost");
    applyOptimisticUndoRepost();

    return await undoRepost({
      variables: { request: { post: post.id } }
    });
  };

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn(
          { "dropdown-active": focus },
          profileOverflowMenuItemClassName,
          "text-danger-text"
        )
      }
      disabled={isSubmitting}
      onClick={handleUndoRepost}
    >
      <RepostIcon className="size-icon-sm shrink-0" />
      <div>{t("post.repost.undo")}</div>
    </MenuItem>
  );
};

export default UndoRepost;
