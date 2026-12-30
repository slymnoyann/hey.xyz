import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { createPublicClient } from "viem";
import { useAccount } from "wagmi";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import PremiumCheckoutModal, {
  type PremiumCheckoutAction
} from "@/components/Premium/PremiumCheckoutModal";
import PremiumConnectOwnerModal from "@/components/Premium/PremiumConnectOwnerModal";
import Skeleton from "@/components/Shared/Skeleton";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import { CHAIN } from "@/data/chain";
import {
  isActivePremiumTier,
  type PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import { tokens as lensErc20Tokens } from "@/data/tokens";
import errorToast from "@/helpers/errorToast";
import { parseNativeTokenAmountFromWei } from "@/helpers/formatNativeTokenAmountLabel";
import getRpc from "@/helpers/getRpc";
import { sumLensAccountGhoBalanceFromBulk } from "@/helpers/lensAccountGhoBalance";
import { writePremiumTierCache } from "@/helpers/prefetchPremiumTiers";
import {
  applyPremiumUpgradePaymentBuffer,
  expiryAfterConfirmedPremiumAction,
  getPremiumPriceWeiForTier,
  isPremiumSubscriptionActive,
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_SUBSCRIPTION_READ_ABI,
  shouldUseUpgradeForTier
} from "@/helpers/premiumSubscription";
import { useLocale } from "@/hooks/useLocale";
import useOpenLensAccountTopUp, {
  computeLensAccountFullTopUpAmount
} from "@/hooks/useOpenLensAccountTopUp";
import usePremiumPrices from "@/hooks/usePremiumPrices";
import usePremiumSubscriptionAction from "@/hooks/usePremiumSubscriptionAction";
import usePremiumTier from "@/hooks/usePremiumTier";
import { useBalancesBulkQuery } from "@/indexer/generated";
import {
  fundModalStore,
  useFundModalStore
} from "@/store/non-persisted/modal/useFundModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

const PREMIUM_LENS_ACCOUNT_BALANCE_POLL_MS = 3000;

interface PremiumSelfCheckoutHostProps {
  onClose: () => void;
  targetTier: Exclude<PremiumTierValue, typeof PremiumTier.NONE>;
}

const resolveCheckoutAction = (
  currentTier: PremiumTierValue,
  selectedTier: PremiumTierValue,
  expiry: bigint
): PremiumCheckoutAction => {
  if (shouldUseUpgradeForTier(currentTier, selectedTier, expiry)) {
    return "upgrade";
  }
  if (
    isActivePremiumTier(currentTier) &&
    currentTier === selectedTier &&
    isPremiumSubscriptionActive(expiry)
  ) {
    return "renew";
  }
  return "subscribe";
};

const PremiumSelfCheckoutHostReady = ({
  onClose,
  targetTier
}: PremiumSelfCheckoutHostProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { address: walletAddress, isConnected } = useAccount();
  const {
    isLoading: isPricesLoading,
    prices,
    refetch: refetchPrices
  } = usePremiumPrices();
  const { showFundModal } = useFundModalStore();
  const openLensAccountTopUp = useOpenLensAccountTopUp();

  const [showConnectOwnerModal, setShowConnectOwnerModal] = useState(false);
  const [checkoutAction, setCheckoutAction] =
    useState<PremiumCheckoutAction | null>(null);
  const [checkoutQuoteWei, setCheckoutQuoteWei] = useState<bigint | null>(null);
  const [isCheckoutQuoteLoading, setIsCheckoutQuoteLoading] = useState(false);
  const [isCheckoutSubmitting, setIsCheckoutSubmitting] = useState(false);
  const hasStartedRef = useRef(false);

  const accountAddress = currentAccount?.address;
  const {
    expiry,
    isLoading: isTierLoading,
    refetch: refetchTier,
    tier
  } = usePremiumTier(accountAddress, { onChain: true });

  const ownerMatches = useMemo(() => {
    if (!isConnected || !walletAddress || !currentAccount?.owner) {
      return false;
    }
    return (
      walletAddress.toLowerCase() === String(currentAccount.owner).toLowerCase()
    );
  }, [currentAccount?.owner, isConnected, walletAddress]);

  const lensTokenContracts = useMemo(
    () => lensErc20Tokens.map((token) => token.contractAddress),
    []
  );

  const shouldPollLensAccountBalance = Boolean(checkoutAction) || showFundModal;

  const { data: balanceData, refetch: refetchLensAccountBalance } =
    useBalancesBulkQuery({
      fetchPolicy: "cache-and-network",
      pollInterval: shouldPollLensAccountBalance
        ? PREMIUM_LENS_ACCOUNT_BALANCE_POLL_MS
        : 0,
      skip: !accountAddress,
      variables: {
        request: {
          address: accountAddress,
          includeNative: true,
          tokens: lensTokenContracts
        }
      }
    });

  const nativeBalance = useMemo(
    () => sumLensAccountGhoBalanceFromBulk(balanceData?.balancesBulk),
    [balanceData?.balancesBulk]
  );

  const handleError = useCallback((error: ApolloClientError) => {
    setIsCheckoutSubmitting(false);
    errorToast(error);
  }, []);

  const executePremiumAction = usePremiumSubscriptionAction({
    currentTier: tier,
    lensAccountAddress: (accountAddress ?? "0x") as `0x${string}`,
    onError: handleError,
    subscriptionExpiryUnix: expiry
  });

  const readUpgradeQuote = useCallback(
    async (selectedTier: PremiumTierValue) => {
      if (
        !accountAddress ||
        !shouldUseUpgradeForTier(tier, selectedTier, expiry)
      ) {
        return getPremiumPriceWeiForTier(selectedTier, prices);
      }

      return lensPublicClient.readContract({
        abi: PREMIUM_SUBSCRIPTION_READ_ABI,
        address: PREMIUM_CONTRACT_ADDRESS,
        args: [accountAddress as `0x${string}`, selectedTier],
        functionName: "upgradeQuote"
      });
    },
    [accountAddress, expiry, prices, tier]
  );

  const loadCheckoutQuote = useCallback(
    async (selectedTier: PremiumTierValue, action: PremiumCheckoutAction) => {
      setIsCheckoutQuoteLoading(true);
      setCheckoutQuoteWei(null);

      try {
        const amountWei =
          action === "upgrade"
            ? await readUpgradeQuote(selectedTier)
            : getPremiumPriceWeiForTier(selectedTier, prices);
        setCheckoutQuoteWei(amountWei);
      } catch {
        toast.error(t("premium.checkout.quoteFailed"));
      } finally {
        setIsCheckoutQuoteLoading(false);
      }
    },
    [prices, readUpgradeQuote, t]
  );

  const openCheckout = useCallback(
    (action: PremiumCheckoutAction) => {
      setCheckoutAction(action);
      void loadCheckoutQuote(targetTier, action);
    },
    [loadCheckoutQuote, targetTier]
  );

  const startCheckout = useCallback(() => {
    if (!accountAddress) {
      onClose();
      return;
    }

    const action = resolveCheckoutAction(tier, targetTier, expiry);

    if (!ownerMatches) {
      setShowConnectOwnerModal(true);
      return;
    }

    openCheckout(action);
  }, [
    accountAddress,
    expiry,
    onClose,
    openCheckout,
    ownerMatches,
    targetTier,
    tier
  ]);

  useEffect(() => {
    if (hasStartedRef.current || isTierLoading || isPricesLoading) {
      return;
    }
    hasStartedRef.current = true;
    startCheckout();
  }, [isPricesLoading, isTierLoading, startCheckout]);

  useEffect(() => {
    if (!ownerMatches || !showConnectOwnerModal) {
      return;
    }

    setShowConnectOwnerModal(false);
    openCheckout(resolveCheckoutAction(tier, targetTier, expiry));
  }, [
    expiry,
    openCheckout,
    ownerMatches,
    showConnectOwnerModal,
    targetTier,
    tier
  ]);

  const handleCloseCheckout = useCallback(() => {
    if (isCheckoutSubmitting) {
      return;
    }
    setCheckoutAction(null);
    setCheckoutQuoteWei(null);
    setIsCheckoutQuoteLoading(false);
    onClose();
  }, [isCheckoutSubmitting, onClose]);

  const handleCloseConnectOwnerModal = useCallback(() => {
    setShowConnectOwnerModal(false);
    onClose();
  }, [onClose]);

  const executeCheckoutPayment = useCallback(
    async (balanceOverride?: number) => {
      if (!checkoutAction || !accountAddress) {
        return;
      }

      let amountDueWei = checkoutQuoteWei;

      if (checkoutAction === "upgrade") {
        try {
          amountDueWei = await readUpgradeQuote(targetTier);
          setCheckoutQuoteWei(amountDueWei);
        } catch {
          toast.error(t("premium.checkout.quoteFailed"));
          return;
        }
      }

      if (amountDueWei === null) {
        return;
      }

      const requiredPaymentWei =
        checkoutAction === "upgrade"
          ? applyPremiumUpgradePaymentBuffer(amountDueWei)
          : amountDueWei;
      const priceNumeric = parseNativeTokenAmountFromWei(requiredPaymentWei);
      const lensBalance = balanceOverride ?? nativeBalance;

      if (lensBalance < priceNumeric) {
        openLensAccountTopUp({
          amountToTopUp: computeLensAccountFullTopUpAmount(priceNumeric),
          onDepositSuccess: async () => {
            const result = await refetchLensAccountBalance();
            const freshBalance = sumLensAccountGhoBalanceFromBulk(
              result.data?.balancesBulk
            );
            await executeCheckoutPayment(freshBalance);
          },
          requiredLensBalance: priceNumeric
        });
        return;
      }

      setIsCheckoutSubmitting(true);

      const hash = await executePremiumAction(
        checkoutAction === "upgrade"
          ? { tier: targetTier, type: "upgrade" }
          : { tier: targetTier, type: "subscribe" }
      );

      setIsCheckoutSubmitting(false);

      if (!hash || !accountAddress) {
        return;
      }

      writePremiumTierCache(accountAddress, {
        expiry: expiryAfterConfirmedPremiumAction(
          checkoutAction ?? "subscribe",
          expiry
        ),
        tier: targetTier
      });
      toast.success(
        checkoutAction === "upgrade"
          ? t("premium.upgradeSuccess")
          : checkoutAction === "renew"
            ? t("premium.renewSuccess")
            : t("premium.subscribeSuccess")
      );
      umami.track(
        checkoutAction === "upgrade"
          ? "premium_upgrade"
          : checkoutAction === "renew"
            ? "premium_renew"
            : "premium_subscribe",
        { tier: targetTier }
      );

      await Promise.all([refetchTier(), refetchPrices()]);
      handleCloseCheckout();
    },
    [
      accountAddress,
      checkoutAction,
      checkoutQuoteWei,
      executePremiumAction,
      handleCloseCheckout,
      nativeBalance,
      openLensAccountTopUp,
      readUpgradeQuote,
      refetchLensAccountBalance,
      refetchPrices,
      refetchTier,
      t,
      targetTier
    ]
  );

  const resumeCheckoutPaymentAfterTopUp = useCallback(async () => {
    const result = await refetchLensAccountBalance();
    const freshBalance = sumLensAccountGhoBalanceFromBulk(
      result.data?.balancesBulk
    );
    await executeCheckoutPayment(freshBalance);
  }, [executeCheckoutPayment, refetchLensAccountBalance]);

  const handleOpenPremiumTopUpFromCheckout = useCallback(() => {
    if (!checkoutAction || checkoutQuoteWei === null) {
      return;
    }

    fundModalStore
      .getState()
      .setPendingDepositSuccess(resumeCheckoutPaymentAfterTopUp);
  }, [checkoutAction, checkoutQuoteWei, resumeCheckoutPaymentAfterTopUp]);

  if (!accountAddress) {
    return null;
  }

  return (
    <>
      <DialogPresence>
        {checkoutAction ? (
          <PremiumCheckoutModal
            action={checkoutAction}
            amountDueWei={checkoutQuoteWei}
            currentExpiryUnix={expiry}
            isQuoteLoading={isCheckoutQuoteLoading}
            isSubmitting={isCheckoutSubmitting}
            lensAccountAddress={accountAddress as `0x${string}`}
            listPriceWei={getPremiumPriceWeiForTier(targetTier, prices)}
            onClose={handleCloseCheckout}
            onConfirm={() => {
              void executeCheckoutPayment();
            }}
            onOpenTopUp={handleOpenPremiumTopUpFromCheckout}
            show={!showFundModal}
            tier={targetTier}
          />
        ) : null}
      </DialogPresence>
      <PremiumConnectOwnerModal
        onClose={handleCloseConnectOwnerModal}
        show={showConnectOwnerModal}
      />
    </>
  );
};

const PremiumSelfCheckoutHost = (props: PremiumSelfCheckoutHostProps) => (
  <Web3Gate
    fallback={
      <div className="space-y-4 p-5">
        <Skeleton className="h-8 w-1/2 rounded-control" />
        <Skeleton className="h-40 w-full rounded-control" />
        <Skeleton className="h-11 w-full rounded-control" />
      </div>
    }
  >
    <PremiumSelfCheckoutHostReady {...props} />
  </Web3Gate>
);

export default memo(PremiumSelfCheckoutHost);
