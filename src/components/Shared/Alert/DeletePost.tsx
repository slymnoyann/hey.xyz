import { useApolloClient } from "@apollo/client";
import { useCallback } from "react";
import { toast } from "sonner";
import Alert from "@/components/Shared/UI/Alert";
import errorToast from "@/helpers/errorToast";
import { hapticSuccess } from "@/helpers/haptics";
import { releasePostAction } from "@/helpers/heldPostActions";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useDeletePostMutation } from "@/indexer/generated";
import { useDeletePostAlertStore } from "@/store/non-persisted/alert/useDeletePostAlertStore";
import type { ApolloClientError } from "@/types/errors";

const DeletePost = () => {
  const { t } = useLocale();
  const { deletingPost, setShowPostDeleteAlert, showPostDeleteAlert } =
    useDeletePostAlertStore();
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const updateCache = () => {
    // Deleting a reply or quote really lowers these counts.
    if (deletingPost?.commentOn) {
      releasePostAction(deletingPost.commentOn.id, "comments");
    }
    if (deletingPost?.quoteOf) {
      releasePostAction(deletingPost.quoteOf.id, "quotes");
    }

    cache.evict({
      id: `${deletingPost?.__typename}:${deletingPost?.id}`
    });
  };

  const onCompleted = () => {
    setShowPostDeleteAlert(false);
    updateCache();
    hapticSuccess();
    toast.success(t("shared.alert.deletePost.success"));
  };

  const onError = useCallback((error: ApolloClientError) => {
    errorToast(error);
  }, []);

  const [deletePost, { loading }] = useDeletePostMutation({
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

  const handleDelete = async () => {
    return await deletePost({
      variables: { request: { post: deletingPost?.id } }
    });
  };

  return (
    <Alert
      confirmText={t("shared.alert.deletePost.confirm")}
      description={t("shared.alert.deletePost.description")}
      destructive
      isPerformingAction={loading}
      onClose={() => setShowPostDeleteAlert(false)}
      onConfirm={handleDelete}
      show={showPostDeleteAlert}
      title={t("shared.alert.deletePost.title")}
    />
  );
};

export default DeletePost;
