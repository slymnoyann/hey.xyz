import { useApolloClient } from "@apollo/client";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import Alert from "@/components/Shared/UI/Alert";
import getAccount from "@/helpers//getAccount";
import errorToast from "@/helpers/errorToast";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useBlockMutation, useUnblockMutation } from "@/indexer/generated";
import { useBlockAlertStore } from "@/store/non-persisted/alert/useBlockAlertStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const BlockOrUnblockAccount = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const {
    blockingOrUnblockingAccount,
    setShowBlockOrUnblockAlert,
    showBlockOrUnblockAlert
  } = useBlockAlertStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasBlocked, setHasBlocked] = useState(
    blockingOrUnblockingAccount?.operations?.isBlockedByMe
  );
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const updateCache = () => {
    if (!blockingOrUnblockingAccount?.operations) {
      return;
    }

    cache.modify({
      fields: { isBlockedByMe: () => !hasBlocked },
      id: cache.identify(blockingOrUnblockingAccount?.operations)
    });
    cache.evict({ id: cache.identify(blockingOrUnblockingAccount) });
  };

  const onCompleted = () => {
    updateCache();
    setIsSubmitting(false);
    setHasBlocked(!hasBlocked);
    setShowBlockOrUnblockAlert(false);
    toast.success(
      hasBlocked
        ? t("shared.alert.unblock.success")
        : t("shared.alert.block.success")
    );
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const [block] = useBlockMutation({
    onCompleted: async ({ block }) => {
      if (block.__typename === "AccountBlockedResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: block
      });
    },
    onError
  });

  const [unblock] = useUnblockMutation({
    onCompleted: async ({ unblock }) => {
      if (unblock.__typename === "AccountUnblockedResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: unblock
      });
    },
    onError
  });

  const blockOrUnblock = async () => {
    if (!currentAccount) {
      return toast.error(t("common.errors.signWallet"));
    }

    setIsSubmitting(true);
    umami.track(hasBlocked ? "unblock" : "block");

    // Unblock
    if (hasBlocked) {
      return await unblock({
        variables: {
          request: { account: blockingOrUnblockingAccount?.address }
        }
      });
    }

    // Block
    return await block({
      variables: {
        request: { account: blockingOrUnblockingAccount?.address }
      }
    });
  };

  return (
    <Alert
      confirmText={
        hasBlocked ? t("account.menu.unblock") : t("account.menu.block")
      }
      description={t("shared.alert.block.description").replace(
        "{username}",
        getAccount(blockingOrUnblockingAccount).username ?? ""
      )}
      isPerformingAction={isSubmitting}
      onClose={() => setShowBlockOrUnblockAlert(false)}
      onConfirm={blockOrUnblock}
      show={showBlockOrUnblockAlert}
      title={t("shared.alert.block.title")}
    />
  );
};

export default BlockOrUnblockAccount;
