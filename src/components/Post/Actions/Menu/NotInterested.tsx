import type { ApolloCache, NormalizedCacheObject } from "@apollo/client";
import { MenuItem } from "@headlessui/react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import { toast } from "sonner";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import {
  type PostFragment,
  type PostNotInterestedRequest,
  useAddPostNotInterestedMutation,
  useUndoPostNotInterestedMutation
} from "@/indexer/generated";
import useNotInterestedAuthorSessionStore from "@/store/non-persisted/post/useNotInterestedAuthorSessionStore";
import type { ApolloClientError } from "@/types/errors";

interface NotInterestedProps {
  post: PostFragment;
}

const NotInterested = ({ post }: NotInterestedProps) => {
  const { t } = useLocale();
  const notInterested = post.operations?.isNotInterested;
  const { addAuthor, removeAuthor } = useNotInterestedAuthorSessionStore();

  const request: PostNotInterestedRequest = {
    post: post.id
  };

  const updateCache = (
    cache: ApolloCache<NormalizedCacheObject>,
    notInterested: boolean
  ) => {
    if (!post.operations) {
      return;
    }

    cache.modify({
      fields: { isNotInterested: () => notInterested },
      id: cache.identify(post.operations)
    });
  };

  const onError = useCallback((error: ApolloClientError) => {
    errorToast(error);
  }, []);

  const [addPostNotInterested] = useAddPostNotInterestedMutation({
    onCompleted: () => {
      addAuthor(post.author.address);
      toast.success(t("post.menu.notInterestedSuccess"));
    },
    onError,
    update: (cache) => updateCache(cache, true),
    variables: { request }
  });

  const [undoPostNotInterested] = useUndoPostNotInterestedMutation({
    onCompleted: () => {
      removeAuthor(post.author.address);
      toast.success(t("post.menu.undoNotInterestedSuccess"));
    },
    onError,
    update: (cache) => updateCache(cache, false),
    variables: { request }
  });

  const handleToggleNotInterested = async () => {
    if (notInterested) {
      umami.track("undo_not_interested");
      return await undoPostNotInterested();
    }

    umami.track("not_interested");
    return await addPostNotInterested();
  };

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        handleToggleNotInterested();
      }}
    >
      {notInterested ? (
        <>
          <EyeIcon className="size-icon-sm shrink-0" />
          <div>{t("post.menu.undoNotInterested")}</div>
        </>
      ) : (
        <>
          <EyeSlashIcon className="size-icon-sm shrink-0" />
          <div>{t("post.menu.notInterested")}</div>
        </>
      )}
    </MenuItem>
  );
};

export default NotInterested;
