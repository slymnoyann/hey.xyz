import { useApolloClient } from "@apollo/client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import { claimGuestAction } from "@/helpers/guestAuthIntent";
import { markCurrentAccountFirstStep } from "@/helpers/markCurrentAccountFirstStep";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useFollowMutation } from "@/indexer/generated";
import { useOptimisticFollowStore } from "@/store/non-persisted/account/useOptimisticFollowStore";
import type { ApolloClientError } from "@/types/errors";
import FollowButtonShell, { type FollowProps } from "./FollowButtonShell";

/** The signed-in follow. Its own file: it brings the wallet library along. */
const FollowAuthenticated = ({
  onFollow,
  buttonClassName,
  account,
  small,
  startNow = false,
  title,
  variant = "secondary"
}: FollowProps & {
  /** The button was tapped before this file and the wallet library arrived. */
  startNow?: boolean;
}) => {
  const hasStartedRef = useRef(false);
  const { t } = useLocale();
  const followLabel = title ?? t("account.follow");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { cache } = useApolloClient();
  const { clearOptimisticFollow, setOptimisticFollow } =
    useOptimisticFollowStore();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const writeFollowedInCache = useCallback(
    (isFollowed: boolean) => {
      if (!account.operations) {
        return;
      }

      cache.modify({
        fields: { isFollowedByMe: () => isFollowed },
        id: cache.identify(account.operations)
      });
    },
    [account.operations, cache]
  );

  const onCompleted = () => {
    markCurrentAccountFirstStep("follow");
    writeFollowedInCache(true);
    setIsSubmitting(false);
    // Paid follows close the Super Follow modal here. Closing on click
    // unmounts this button before the wallet transaction is sent.
    onFollow?.();
  };

  const onError = useCallback(
    (error: ApolloClientError) => {
      clearOptimisticFollow(account.address);
      writeFollowedInCache(false);
      setIsSubmitting(false);
      errorToast(error);
    },
    [account.address, clearOptimisticFollow, writeFollowedInCache]
  );

  const [follow] = useFollowMutation({
    onCompleted: async ({ follow }) => {
      if (follow.__typename === "FollowResponse") {
        return onCompleted();
      }

      if (follow.__typename === "AccountFollowOperationValidationFailed") {
        return onError({
          message: follow.reason,
          name: ERRORS.SomethingWentWrong
        });
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: follow
      });
    },
    onError
  });

  const handleCreateFollow = async () => {
    setIsSubmitting(true);
    // Optimistic: flip the button immediately; revert in onError.
    setOptimisticFollow(account.address, true);
    writeFollowedInCache(true);
    umami.track("follow");

    return await follow({
      variables: { request: { account: account.address } }
    });
  };

  // Finishes a follow the visitor asked for before signing in. The follow
  // itself has to run here because that is where the mutation lives.
  useEffect(() => {
    if (hasStartedRef.current) {
      return;
    }

    if (!startNow && !claimGuestAction("follow", account.address)) {
      return;
    }

    hasStartedRef.current = true;
    void handleCreateFollow();
  }, [account.address, handleCreateFollow, startNow]);

  return (
    <FollowButtonShell
      buttonClassName={buttonClassName}
      disabled={isSubmitting}
      label={followLabel}
      onClick={handleCreateFollow}
      small={small}
      variant={variant}
    />
  );
};

export default FollowAuthenticated;
