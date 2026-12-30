import { useApolloClient } from "@apollo/client";
import { useCallback, useState } from "react";
import Alert from "@/components/Shared/UI/Alert";
import { ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import getAccount from "@/helpers/getAccount";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useUnfollowMutation } from "@/indexer/generated";
import { useOptimisticFollowStore } from "@/store/non-persisted/account/useOptimisticFollowStore";
import { useUnfollowAlertStore } from "@/store/non-persisted/alert/useUnfollowAlertStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const UnfollowAccount = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowUnfollowAlert, showUnfollowAlert, unfollowingAccount } =
    useUnfollowAlertStore();
  const { clearOptimisticFollow, setOptimisticFollow } =
    useOptimisticFollowStore();
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const username = getAccount(unfollowingAccount).username;
  const title = t("shared.alert.unfollow.title").replace(
    "{username}",
    username
  );
  const description = t("shared.alert.unfollow.description").replace(
    "{username}",
    username
  );

  const writeFollowedInCache = useCallback(
    (isFollowed: boolean) => {
      if (!unfollowingAccount?.operations) {
        return;
      }

      cache.modify({
        fields: { isFollowedByMe: () => isFollowed },
        id: cache.identify(unfollowingAccount.operations)
      });
    },
    [cache, unfollowingAccount]
  );

  const onCompleted = () => {
    writeFollowedInCache(false);
    setIsSubmitting(false);
    setShowUnfollowAlert(false);
  };

  const onError = useCallback(
    (error: ApolloClientError) => {
      if (unfollowingAccount?.address) {
        clearOptimisticFollow(unfollowingAccount.address);
      }
      writeFollowedInCache(true);
      setIsSubmitting(false);
      errorToast(error);
    },
    [clearOptimisticFollow, unfollowingAccount?.address, writeFollowedInCache]
  );

  const [unfollow] = useUnfollowMutation({
    onCompleted: async ({ unfollow }) => {
      if (unfollow.__typename === "UnfollowResponse") {
        return onCompleted();
      }

      if (unfollow.__typename === "AccountFollowOperationValidationFailed") {
        return onError({
          message: unfollow.reason,
          name: ERRORS.SomethingWentWrong
        });
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: unfollow
      });
    },
    onError
  });

  const handleConfirmUnfollow = async () => {
    if (!currentAccount || !unfollowingAccount?.address) {
      return;
    }

    setIsSubmitting(true);
    setOptimisticFollow(unfollowingAccount.address, false);
    writeFollowedInCache(false);
    umami.track("unfollow");
    return await unfollow({
      variables: { request: { account: unfollowingAccount.address } }
    });
  };

  return (
    <Alert
      confirmText={t("account.unfollow")}
      description={description}
      isPerformingAction={isSubmitting}
      onClose={() => setShowUnfollowAlert(false)}
      onConfirm={handleConfirmUnfollow}
      show={showUnfollowAlert}
      title={title}
    />
  );
};

export default UnfollowAccount;
