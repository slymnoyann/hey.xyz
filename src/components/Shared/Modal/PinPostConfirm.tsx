import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { Address } from "viem";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import errorToast from "@/helpers/errorToast";
import {
  buildConfigurePinPostActionRequest,
  buildExecutePinPostActionRequest
} from "@/helpers/pinPostAction";
import {
  setPinnedProfilePostIdCache,
  setPinPostActionConfiguredCache
} from "@/helpers/pinPostQuery";
import { useLocale } from "@/hooks/useLocale";
import { usePinPostActionConfigured } from "@/hooks/usePinnedProfilePost";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  useConfigureAccountActionMutation,
  useExecuteAccountActionMutation
} from "@/indexer/generated";
import { usePinPostModalStore } from "@/store/non-persisted/modal/usePinPostModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const PinPostConfirmReady = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { isPinned, post, setShowPinPostModal } = usePinPostModalStore();
  const queryClient = useQueryClient();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newlyConfigured, setNewlyConfigured] = useState(false);
  const accountAddress = currentAccount?.address;
  const { isConfigured: isActionConfigured, isLoading } =
    usePinPostActionConfigured(accountAddress);
  const isConfigured = newlyConfigured || isActionConfigured;

  const handleClose = () => {
    setShowPinPostModal(false);
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const onConfigureCompleted = () => {
    if (accountAddress) {
      setPinPostActionConfiguredCache(queryClient, accountAddress, true);
    }
    setNewlyConfigured(true);
    setIsSubmitting(false);
  };

  const onExecuteCompleted = () => {
    if (accountAddress && post) {
      setPinnedProfilePostIdCache(
        queryClient,
        accountAddress,
        isPinned ? 0n : BigInt(post.id)
      );
    }

    toast.success(
      isPinned ? t("post.menu.unpinSuccess") : t("post.menu.pinSuccess")
    );
    setIsSubmitting(false);
    handleClose();
  };

  const [configureAccountAction] = useConfigureAccountActionMutation({
    onCompleted: async ({ configureAccountAction }) => {
      if (
        configureAccountAction.__typename === "ConfigureAccountActionResponse"
      ) {
        return onConfigureCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted: onConfigureCompleted,
        onError,
        transactionData: configureAccountAction
      });
    },
    onError
  });

  const [executeAccountAction] = useExecuteAccountActionMutation({
    onCompleted: async ({ executeAccountAction }) => {
      if (executeAccountAction.__typename === "ExecuteAccountActionResponse") {
        return onExecuteCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted: onExecuteCompleted,
        onError,
        transactionData: executeAccountAction
      });
    },
    onError
  });

  const handleConfigureAction = async () => {
    if (!accountAddress) {
      return;
    }

    setIsSubmitting(true);
    umami.track("enable_pin_action");

    return configureAccountAction({
      variables: { request: buildConfigurePinPostActionRequest() }
    });
  };

  const handleTogglePinPost = async () => {
    const feedAddress = post?.feed?.address;

    if (!accountAddress || !post || !feedAddress) {
      return;
    }

    setIsSubmitting(true);

    return executeAccountAction({
      variables: {
        request: buildExecutePinPostActionRequest(
          accountAddress,
          post.id,
          feedAddress as Address
        )
      }
    });
  };

  if (isLoading) {
    return (
      <div className="m-5">
        <Skeleton className="h-24 w-full rounded-control" />
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="m-5 space-y-4">
        <p className="text-sm text-text-secondary">
          {t("post.pin.enableDescription")}
        </p>
        <p className="text-sm text-text-secondary">
          {t("post.pin.enableNote")}
        </p>
        <div className="flex gap-2">
          <Button
            className="w-full"
            disabled={isSubmitting}
            onClick={handleClose}
            outline
          >
            {t("post.pin.cancel")}
          </Button>
          <Button
            className="w-full"
            disabled={isSubmitting}
            loading={isSubmitting}
            onClick={handleConfigureAction}
          >
            {t("post.pin.enable")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="m-5 space-y-4">
      <p className="text-sm text-text-secondary">
        {isPinned ? t("post.pin.confirmUnpin") : t("post.pin.confirmPin")}
      </p>
      <div className="flex gap-2">
        <Button
          className="w-full"
          disabled={isSubmitting}
          onClick={handleClose}
          outline
        >
          {t("post.pin.cancel")}
        </Button>
        <Button
          className="w-full"
          disabled={isSubmitting || !post?.feed?.address}
          loading={isSubmitting}
          onClick={handleTogglePinPost}
        >
          {isPinned ? t("post.pin.unpin") : t("post.pin.pin")}
        </Button>
      </div>
    </div>
  );
};

const PinPostConfirm = () => (
  <Web3Gate
    fallback={
      <div className="m-5">
        <Skeleton className="h-24 w-full rounded-control" />
      </div>
    }
  >
    <PinPostConfirmReady />
  </Web3Gate>
);

export default PinPostConfirm;
