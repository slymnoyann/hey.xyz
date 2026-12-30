import type { ApolloCache, NormalizedCacheObject } from "@apollo/client";
import { useApolloClient } from "@apollo/client";
import { MenuItem } from "@headlessui/react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import { toast } from "sonner";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { isCommentPost } from "@/helpers/postHelpers";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import {
  HiddenCommentsDocument,
  type PostFragment,
  useHideReplyMutation,
  useUnhideReplyMutation
} from "@/indexer/generated";
import useHiddenCommentFeedStore from "@/store/non-persisted/post/useHiddenCommentFeedStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

interface HideCommentProps {
  post: PostFragment;
}

const HideComment = ({ post }: HideCommentProps) => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const {
    clearPendingHiddenComments,
    markPendingHiddenComments,
    requestHiddenCommentsProbe,
    showHiddenComments
  } = useHiddenCommentFeedStore();

  const rootPostId = post.root?.id ?? post.commentOn?.id ?? null;

  const refreshHiddenCommentsProbe = useCallback(() => {
    requestHiddenCommentsProbe();
    void apolloClient.refetchQueries({
      include: [HiddenCommentsDocument]
    });
  }, [apolloClient, requestHiddenCommentsProbe]);

  const updateCache = (cache: ApolloCache<NormalizedCacheObject>) => {
    cache.evict({ id: cache.identify(post) });
    cache.gc();
  };

  const onError = useCallback((error: ApolloClientError) => {
    errorToast(error);
  }, []);

  const [hideComment] = useHideReplyMutation({
    onCompleted: () => {
      toast.success(t("post.menu.hideCommentSuccess"));
      if (rootPostId) {
        markPendingHiddenComments(rootPostId);
      }
      refreshHiddenCommentsProbe();
    },
    onError,
    update: updateCache,
    variables: { request: { post: post.id } }
  });

  const [unhideComment] = useUnhideReplyMutation({
    onCompleted: () => {
      toast.success(t("post.menu.unhideCommentSuccess"));
      clearPendingHiddenComments();
      refreshHiddenCommentsProbe();
    },
    onError,
    update: updateCache,
    variables: { request: { post: post.id } }
  });

  const canHideComment =
    isCommentPost(post) && currentAccount?.address !== post?.author?.address;

  if (!canHideComment) {
    return null;
  }

  const handleToggleHideComment = async () => {
    if (showHiddenComments) {
      umami.track("unhide_comment");
      return await unhideComment();
    }

    umami.track("hide_comment");
    return await hideComment();
  };

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        handleToggleHideComment();
      }}
    >
      {showHiddenComments ? (
        <>
          <EyeIcon className="size-icon-sm shrink-0" />
          <div>{t("post.menu.unhideComment")}</div>
        </>
      ) : (
        <>
          <EyeSlashIcon className="size-icon-sm shrink-0" />
          <div>{t("post.menu.hideComment")}</div>
        </>
      )}
    </MenuItem>
  );
};

export default HideComment;
