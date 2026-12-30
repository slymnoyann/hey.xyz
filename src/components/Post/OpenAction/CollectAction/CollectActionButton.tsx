import { useApolloClient } from "@apollo/client";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { Address } from "viem";
import TopUpButton from "@/components/Shared/Account/TopUp/Button";
import LoginButton from "@/components/Shared/LoginButton";
import Button from "@/components/Shared/UI/Button";
import Spinner from "@/components/Shared/UI/Spinner";
import { HEY_TREASURY } from "@/data/constants";
import errorToast from "@/helpers/errorToast";
import getCollectActionData from "@/helpers/getCollectActionData";
import { holdPostAction } from "@/helpers/heldPostActions";
import { adjustPostStatCount } from "@/helpers/sanitizePostStatCount";
import { usePollWhileShortOfFunds } from "@/hooks/useBalancePollInterval";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type PostFragment,
  type SimpleCollectActionFragment,
  useBalancesBulkQuery,
  useExecutePostActionMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

interface CollectActionButtonProps {
  collects: number;
  onCollectSuccess?: () => void;
  postAction: SimpleCollectActionFragment;
  post: PostFragment;
}

const CollectActionButton = ({
  collects,
  onCollectSuccess = () => {},
  postAction,
  post
}: CollectActionButtonProps) => {
  const { t } = useLocale();
  const collectAction = getCollectActionData(postAction);
  const { currentAccount } = useAccountStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSimpleCollected, setHasSimpleCollected] = useState(
    collectAction?.price ? false : post.operations?.hasSimpleCollected
  );
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const endTimestamp = collectAction?.endsAt;
  const collectLimit = collectAction?.collectLimit;
  const amount = collectAction?.price as number;
  const assetAddress = collectAction?.assetAddress as Address | undefined;
  const assetSymbol = collectAction?.assetSymbol as string;
  const isAllCollected = collectLimit ? collects >= collectLimit : false;
  const isSaleEnded = endTimestamp
    ? new Date(endTimestamp).getTime() / 1000 < new Date().getTime() / 1000
    : false;
  const canCollect = !hasSimpleCollected;

  const updateCache = () => {
    if (!post.operations) {
      return;
    }

    cache.modify({
      fields: { hasSimpleCollected: () => true },
      id: cache.identify(post.operations)
    });
    const nextCollects = adjustPostStatCount(post.stats?.collects, 1);
    holdPostAction(post.id, "collects", true, nextCollects);
    cache.modify({
      fields: {
        stats: (existingData) => ({
          ...existingData,
          collects: Math.max(
            nextCollects,
            adjustPostStatCount(existingData?.collects, 1)
          )
        })
      },
      id: cache.identify(post)
    });
  };

  const onCompleted = () => {
    // Should not disable the button if it's a paid collect module
    setHasSimpleCollected(amount <= 0);
    setIsSubmitting(false);
    onCollectSuccess?.();
    updateCache();
    toast.success(t("post.collect.success"));
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const balanceQuery = useBalancesBulkQuery({
    fetchPolicy: "no-cache",
    skip: !assetAddress || !currentAccount?.address,
    variables: {
      request: { address: currentAccount?.address, tokens: [assetAddress] }
    }
  });
  const { data: balance, loading: balanceLoading } = balanceQuery;

  const tokenBalance =
    balance?.balancesBulk[0].__typename === "Erc20Amount"
      ? balance.balancesBulk[0].value
      : 0;

  let hasAmount = false;
  if (Number.parseFloat(tokenBalance) < amount) {
    hasAmount = false;
  } else {
    hasAmount = true;
  }
  usePollWhileShortOfFunds(balanceQuery, Boolean(balance) && !hasAmount);

  const [executePostAction] = useExecutePostActionMutation({
    onCompleted: async ({ executePostAction }) => {
      if (executePostAction.__typename === "ExecutePostActionResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: executePostAction
      });
    },
    onError
  });

  const handleCreateCollect = async () => {
    setIsSubmitting(true);
    umami.track("collect");

    return await executePostAction({
      variables: {
        request: {
          action: {
            simpleCollect: {
              referrals: [{ address: HEY_TREASURY, percent: 100 }],
              selected: true
            }
          },
          post: post.id
        }
      }
    });
  };

  if (!currentAccount) {
    return (
      <LoginButton
        className="mt-5 w-full justify-center"
        surface="collect"
        title={t("post.collect.loginToCollect")}
      />
    );
  }

  if (balanceLoading) {
    return (
      <Button
        className="mt-5 w-full"
        disabled
        icon={<Spinner className="my-1" size="xs" />}
      />
    );
  }

  if (!canCollect) {
    return null;
  }

  if (isAllCollected || isSaleEnded) {
    return null;
  }

  if (!hasAmount) {
    return (
      <TopUpButton
        amountToTopUp={Math.ceil((amount - Number(tokenBalance)) * 20) / 20}
        className="mt-5 w-full"
        token={{
          contractAddress: assetAddress as Address,
          symbol: assetSymbol
        }}
      />
    );
  }

  return (
    <Button
      className="mt-5 w-full justify-center"
      disabled={isSubmitting}
      loading={isSubmitting}
      onClick={handleCreateCollect}
    >
      {t("post.collect.collectNow")}
    </Button>
  );
};

export default CollectActionButton;
