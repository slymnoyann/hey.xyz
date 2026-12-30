import { useApolloClient } from "@apollo/client";
import { MenuItem } from "@headlessui/react";
import { UserMinusIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import { useResolvedIsFollowedByMe } from "@/context/BulkFollowStatusContext";
import { ERRORS } from "@/data/errors";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import getAccount from "@/helpers/getAccount";
import { markCurrentAccountFirstStep } from "@/helpers/markCurrentAccountFirstStep";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useFollowMutation, useUnfollowMutation } from "@/indexer/generated";
import { useOptimisticFollowStore } from "@/store/non-persisted/account/useOptimisticFollowStore";
import type { ApolloClientError } from "@/types/errors";
import type { FollowableAccount } from "@/types/lensFragments";
import { hasFollowOperations } from "@/types/lensFragments";

interface FollowUnfollowProps {
  account: FollowableAccount;
}

const menuItemClassName = ({ focus }: { focus: boolean }) =>
  cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName);

const FollowUnfollow = ({ account }: FollowUnfollowProps) => {
  const { locale, t } = useLocale();
  const isWeb3Ready = useWeb3Ready();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { cache } = useApolloClient();
  const { clearOptimisticFollow, setOptimisticFollow } =
    useOptimisticFollowStore();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const isFollowedByMe = useResolvedIsFollowedByMe(
    account.address,
    hasFollowOperations(account)
      ? account.operations?.isFollowedByMe
      : undefined
  );
  const username = getAccount(account).username;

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

  const onError = useCallback(
    (error: ApolloClientError, revertFollowed: boolean) => {
      clearOptimisticFollow(account.address);
      writeFollowedInCache(revertFollowed);
      setIsSubmitting(false);
      errorToast(error);
    },
    [account.address, clearOptimisticFollow, writeFollowedInCache]
  );

  const [follow] = useFollowMutation({
    onCompleted: async ({ follow: followResult }) => {
      if (followResult.__typename === "FollowResponse") {
        markCurrentAccountFirstStep("follow");
        writeFollowedInCache(true);
        setIsSubmitting(false);
        return;
      }

      if (
        followResult.__typename === "AccountFollowOperationValidationFailed"
      ) {
        return onError(
          {
            message: followResult.reason,
            name: ERRORS.SomethingWentWrong
          },
          false
        );
      }

      return await handleTransactionLifecycle({
        onCompleted: () => {
          markCurrentAccountFirstStep("follow");
          writeFollowedInCache(true);
          setIsSubmitting(false);
        },
        onError: (error) => onError(error, false),
        transactionData: followResult
      });
    },
    onError: (error) => onError(error, false)
  });

  const [unfollow] = useUnfollowMutation({
    onCompleted: async ({ unfollow: unfollowResult }) => {
      if (unfollowResult.__typename === "UnfollowResponse") {
        writeFollowedInCache(false);
        setIsSubmitting(false);
        return;
      }

      if (
        unfollowResult.__typename === "AccountFollowOperationValidationFailed"
      ) {
        return onError(
          {
            message: unfollowResult.reason,
            name: ERRORS.SomethingWentWrong
          },
          true
        );
      }

      return await handleTransactionLifecycle({
        onCompleted: () => {
          writeFollowedInCache(false);
          setIsSubmitting(false);
        },
        onError: (error) => onError(error, true),
        transactionData: unfollowResult
      });
    },
    onError: (error) => onError(error, true)
  });

  const handleToggleFollow = async () => {
    if (isSubmitting) {
      return;
    }

    if (!isWeb3Ready) {
      void preloadWeb3Provider();
      return;
    }

    setIsSubmitting(true);

    if (isFollowedByMe) {
      setOptimisticFollow(account.address, false);
      writeFollowedInCache(false);
      umami.track("unfollow");
      return await unfollow({
        variables: { request: { account: account.address } }
      });
    }

    setOptimisticFollow(account.address, true);
    writeFollowedInCache(true);
    umami.track("follow");
    return await follow({
      variables: { request: { account: account.address } }
    });
  };

  return (
    <MenuItem
      as="div"
      className={menuItemClassName}
      disabled={isSubmitting}
      onClick={(event) => {
        stopEventPropagation(event);
        void handleToggleFollow();
      }}
    >
      {isFollowedByMe ? (
        <UserMinusIcon className="size-icon-sm shrink-0" />
      ) : (
        <UserPlusIcon className="size-icon-sm shrink-0" />
      )}
      <div>
        {(() => {
          const handle =
            username.startsWith("@") || username.startsWith("#")
              ? username
              : `@${username}`;

          if (locale === "tr") {
            return isFollowedByMe
              ? `${handle} takibini bırak`
              : `${handle} hesabını takip et`;
          }

          return `${isFollowedByMe ? t("account.unfollow") : t("account.follow")} ${handle}`;
        })()}
      </div>
    </MenuItem>
  );
};

export default FollowUnfollow;
