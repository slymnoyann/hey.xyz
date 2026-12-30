import { useApolloClient } from "@apollo/client";
import { useCallback } from "react";
import { toast } from "sonner";
import { useLocale } from "@/hooks/useLocale";
import {
  PostDocument,
  useEditPostMutation,
  usePostLazyQuery
} from "@/indexer/generated";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import type { ApolloClientError } from "@/types/errors";
import useTransactionLifecycle from "./useTransactionLifecycle";
import useWaitForTransactionToComplete from "./useWaitForTransactionToComplete";

interface EditPostProps {
  onCompleted: () => void;
  onError: (error: ApolloClientError) => void;
}

const useEditPost = ({ onCompleted, onError }: EditPostProps) => {
  const { t } = useLocale();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const { editingPost, setEditingPost } = usePostStore();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const [getPost] = usePostLazyQuery({
    fetchPolicy: "cache-and-network"
  });
  const { cache } = useApolloClient();

  const refreshPost = useCallback(async () => {
    const { data } = await getPost({
      variables: { request: { post: editingPost?.id } }
    });

    if (data?.post) {
      cache.writeQuery({
        data: { post: data.post },
        query: PostDocument,
        variables: { request: { post: data.post.id } }
      });
    }
  }, [getPost, cache, editingPost]);

  const onCompletedWithTransaction = useCallback(
    (hash: string) => {
      const toastId = toast.loading(t("common.loader.editingPost"));
      waitForTransactionToComplete(hash, { onIndexed: refreshPost })
        .then(() => {
          setEditingPost(undefined);
          toast.success(t("shared.post.editedSuccess"), { id: toastId });
        })
        .catch(() => {
          toast.error(t("shared.post.editingFailed"), { id: toastId });
        });
      return onCompleted();
    },
    [waitForTransactionToComplete, refreshPost, setEditingPost, onCompleted, t]
  );

  // Onchain mutations
  const [editPost] = useEditPostMutation({
    onCompleted: async ({ editPost }) => {
      if (editPost.__typename === "PostResponse") {
        return onCompletedWithTransaction(editPost.hash);
      }

      return await handleTransactionLifecycle({
        onCompleted: onCompletedWithTransaction,
        onError,
        transactionData: editPost
      });
    },
    onError
  });

  return { editPost };
};

export default useEditPost;
