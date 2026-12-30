import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { createPublicClient } from "viem";
import { useAccount } from "wagmi";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import PremiumCheckoutModal, {
  type PremiumCheckoutAction
} from "@/components/Premium/PremiumCheckoutModal";
import PremiumComparisonTable from "@/components/Premium/PremiumComparisonTable";
import PremiumConnectOwnerModal from "@/components/Premium/PremiumConnectOwnerModal";
import PremiumGiftForm from "@/components/Premium/PremiumGiftForm";
import PremiumGuest from "@/components/Premium/PremiumGuest";
import PremiumHero from "@/components/Premium/PremiumHero";
import PremiumLensAccountBalanceAlert from "@/components/Premium/PremiumLensAccountBalanceAlert";
import PremiumPricingCard from "@/components/Premium/PremiumPricingCard";
import PremiumStatus from "@/components/Premium/PremiumStatus";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import Skeleton from "@/components/Shared/Skeleton";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { CHAIN } from "@/data/chain";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import {
  isActivePremiumTier,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import { tokens as lensErc20Tokens } from "@/data/tokens";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { parseNativeTokenAmountFromWei } from "@/helpers/formatNativeTokenAmountLabel";
import getAccount from "@/helpers/getAccount";
import getRpc from "@/helpers/getRpc";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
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
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolvePremiumPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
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
import {
  pendingPremiumTierStore,
  usePendingPremiumTierStore
} from "@/store/persisted/usePendingPremiumTierStore";
import type { ApolloClientError } from "@/types/errors";

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

const PRICING_TIERS = [
  PremiumTier.BASIC,
  PremiumTier.PRO,
  PremiumTier.ENTERPRISE
] as const;

const PREMIUM_LENS_ACCOUNT_BALANCE_POLL_MS = 3000;

interface PremiumCheckoutState {
  action: PremiumCheckoutAction;
  tier: PremiumTierValue;
}

const Premium = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (!currentAccount) {
    return <PremiumGuest />;
  }

  return (
    <Web3Gate
      fallback={
        <PageLayoutFeed title={t("premium.pageTitle")}>
          <MobileScrollLinkedPageHeader
            flatTop
            icon={<BackButton />}
            title={t("premium.pageTitle")}
            titleAs="h1"
          />
          <div className={PROFILE_SHELL_CLASS}>
            <Skeleton className="h-32 w-full rounded-none" />
            <div className="space-y-6 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-4 min-[1108px]:grid-cols-3">
                {PRICING_TIERS.map((pricingTier) => (
                  <div
                    className="flex flex-col justify-between space-y-4 rounded-panel border border-border-default bg-surface-raised p-4 sm:p-5"
                    key={pricingTier}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Skeleton className="h-5 w-20 rounded" />
                        <Skeleton className="h-5 w-14 rounded-full" />
                      </div>
                      <Skeleton className="h-8 w-28 rounded-control" />
                      <div className="space-y-2 pt-2">
                        <Skeleton className="h-3.5 w-full rounded" />
                        <Skeleton className="h-3.5 w-5/6 rounded" />
                        <Skeleton className="h-3.5 w-4/5 rounded" />
                        <Skeleton className="h-3.5 w-2/3 rounded" />
                      </div>
                    </div>
                    <Skeleton className="h-11 w-full rounded-full" />
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-28 rounded" />
                <div
                  className={cn(
                    SURFACE_WELL_FRAMED_CLASS,
                    "flex items-center justify-between gap-3 rounded-panel p-4"
                  )}
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32 rounded" />
                    <Skeleton className="h-3.5 w-44 rounded" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </PageLayoutFeed>
      }
    >
      <PremiumAuthenticated />
    </Web3Gate>
  );
};

const PremiumAuthenticated = () => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const { address: walletAddress, isConnected } = useAccount();

  const handlePremiumTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);
  const {
    isLoading: pricesLoading,
    prices,
    refetch: refetchPrices
  } = usePremiumPrices();
  const [checkout, setCheckout] = useState<PremiumCheckoutState | null>(null);
  const [pendingCheckout, setPendingCheckout] =
    useState<PremiumCheckoutState | null>(null);
  const [showConnectOwnerModal, setShowConnectOwnerModal] = useState(false);
  const [checkoutQuoteWei, setCheckoutQuoteWei] = useState<bigint | null>(null);
  const [isCheckoutQuoteLoading, setIsCheckoutQuoteLoading] = useState(false);
  const [isCheckoutSubmitting, setIsCheckoutSubmitting] = useState(false);
  const [insufficientBalanceAlertWei, setInsufficientBalanceAlertWei] =
    useState<bigint | null>(null);
  const [upgradeQuotesByTier, setUpgradeQuotesByTier] = useState<
    Partial<Record<PremiumTierValue, bigint>>
  >({});
  const readUpgradeQuoteRef = useRef<
    ((selectedTier: PremiumTierValue) => Promise<bigint>) | null
  >(null);
  const upgradeQuotesByTierRef = useRef(upgradeQuotesByTier);
  upgradeQuotesByTierRef.current = upgradeQuotesByTier;
  const { showFundModal } = useFundModalStore();
  const prevShowFundModalRef = useRef(showFundModal);

  const accountAddress = currentAccount?.address;
  const {
    expiry,
    isLoading: tierLoading,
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

  const shouldPollLensAccountBalance = Boolean(checkout) || showFundModal;

  const lensTokenContracts = useMemo(
    () => lensErc20Tokens.map((token) => token.contractAddress),
    []
  );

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

  useEffect(() => {
    const wasFundModalOpen = prevShowFundModalRef.current;
    prevShowFundModalRef.current = showFundModal;

    if (wasFundModalOpen && !showFundModal) {
      void refetchLensAccountBalance();
    }
  }, [refetchLensAccountBalance, showFundModal]);

  const nativeBalance = useMemo(
    () => sumLensAccountGhoBalanceFromBulk(balanceData?.balancesBulk),
    [balanceData?.balancesBulk]
  );

  useEffect(() => {
    if (insufficientBalanceAlertWei === null) {
      return;
    }

    const requiredAmount = parseNativeTokenAmountFromWei(
      insufficientBalanceAlertWei
    );

    if (nativeBalance >= requiredAmount) {
      setInsufficientBalanceAlertWei(null);
    }
  }, [insufficientBalanceAlertWei, nativeBalance]);

  const openLensAccountTopUp = useOpenLensAccountTopUp();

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
  readUpgradeQuoteRef.current = readUpgradeQuote;

  const upgradeablePricingTiers = useMemo(
    () =>
      PRICING_TIERS.filter((pricingTier) =>
        shouldUseUpgradeForTier(tier, pricingTier, expiry)
      ),
    [expiry, tier]
  );

  const upgradeablePricingTiersKey = upgradeablePricingTiers.join(",");

  useEffect(() => {
    if (!accountAddress || upgradeablePricingTiers.length === 0) {
      setUpgradeQuotesByTier({});
      return;
    }

    let cancelled = false;
    const hasCachedQuotes = upgradeablePricingTiers.every(
      (pricingTier) => upgradeQuotesByTierRef.current[pricingTier] !== undefined
    );

    void Promise.all(
      upgradeablePricingTiers.map(async (pricingTier) => {
        const quoteWei = await readUpgradeQuoteRef.current?.(pricingTier);
        return [pricingTier, quoteWei ?? 0n] as const;
      })
    )
      .then((entries) => {
        if (cancelled) {
          return;
        }

        setUpgradeQuotesByTier(Object.fromEntries(entries));
      })
      .catch(() => {
        if (cancelled || hasCachedQuotes) {
          return;
        }

        setUpgradeQuotesByTier({});
      });

    return () => {
      cancelled = true;
    };
  }, [accountAddress, upgradeablePricingTiers, upgradeablePricingTiersKey]);

  const resolveCheckoutAction = (
    selectedTier: PremiumTierValue
  ): PremiumCheckoutAction => {
    if (shouldUseUpgradeForTier(tier, selectedTier, expiry)) {
      return "upgrade";
    }
    if (
      isActivePremiumTier(tier) &&
      tier === selectedTier &&
      isPremiumSubscriptionActive(expiry)
    ) {
      return "renew";
    }
    return "subscribe";
  };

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

  const handleCloseCheckout = () => {
    if (isCheckoutSubmitting) {
      return;
    }
    setCheckout(null);
    setCheckoutQuoteWei(null);
    setIsCheckoutQuoteLoading(false);
  };

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetchTier(), refetchPrices()]);
  }, [refetchPrices, refetchTier]);

  const executeCheckoutPayment = useCallback(
    async (balanceOverride?: number) => {
      if (!checkout || !accountAddress) {
        return;
      }

      let amountDueWei = checkoutQuoteWei;

      if (checkout.action === "upgrade") {
        try {
          amountDueWei = await readUpgradeQuote(checkout.tier);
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
        checkout.action === "upgrade"
          ? applyPremiumUpgradePaymentBuffer(amountDueWei)
          : amountDueWei;
      const priceNumeric = parseNativeTokenAmountFromWei(requiredPaymentWei);
      const lensBalance = balanceOverride ?? nativeBalance;

      if (lensBalance < priceNumeric) {
        setInsufficientBalanceAlertWei(requiredPaymentWei);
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

      setInsufficientBalanceAlertWei(null);
      setIsCheckoutSubmitting(true);

      const hash = await executePremiumAction(
        checkout.action === "upgrade"
          ? { tier: checkout.tier, type: "upgrade" }
          : { tier: checkout.tier, type: "subscribe" }
      );

      setIsCheckoutSubmitting(false);

      if (!hash) {
        return;
      }

      writePremiumTierCache(accountAddress, {
        expiry: expiryAfterConfirmedPremiumAction(checkout.action, expiry),
        tier: checkout.tier
      });
      hapticSuccess();
      toast.success(
        checkout.action === "upgrade"
          ? t("premium.upgradeSuccess")
          : checkout.action === "renew"
            ? t("premium.renewSuccess")
            : t("premium.subscribeSuccess")
      );
      umami.track(
        checkout.action === "upgrade"
          ? "premium_upgrade"
          : checkout.action === "renew"
            ? "premium_renew"
            : "premium_subscribe",
        { tier: checkout.tier }
      );

      handleCloseCheckout();
      await handleRefresh();
    },
    [
      accountAddress,
      checkout,
      checkoutQuoteWei,
      executePremiumAction,
      handleRefresh,
      nativeBalance,
      openLensAccountTopUp,
      readUpgradeQuote,
      refetchLensAccountBalance,
      t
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
    if (!checkout || checkoutQuoteWei === null) {
      return;
    }

    fundModalStore
      .getState()
      .setPendingDepositSuccess(resumeCheckoutPaymentAfterTopUp);
  }, [checkout, checkoutQuoteWei, resumeCheckoutPaymentAfterTopUp]);

  const openCheckout = useCallback(
    (selectedTier: PremiumTierValue, action: PremiumCheckoutAction) => {
      setCheckout({ action, tier: selectedTier });
      void loadCheckoutQuote(selectedTier, action);
    },
    [loadCheckoutQuote]
  );

  const handleSelectTier = (
    selectedTier: PremiumTierValue,
    action: PremiumCheckoutAction = resolveCheckoutAction(selectedTier)
  ) => {
    if (!accountAddress) {
      return;
    }
    hapticSelection();
    if (!ownerMatches) {
      setPendingCheckout({ action, tier: selectedTier });
      setShowConnectOwnerModal(true);
      return;
    }

    openCheckout(selectedTier, action);
  };

  /*
    A plan picked on the visitor page is remembered across the sign-up reload.
    Landing here with that plan in hand continues where the "Sign up and get X"
    button promised, once the tier read has settled so the checkout action is
    the right one (subscribe, upgrade or renew).
  */
  const pendingTier = usePendingPremiumTierStore().tier;
  const hasConsumedPendingTierRef = useRef(false);

  useEffect(() => {
    if (hasConsumedPendingTierRef.current || tierLoading || !pendingTier) {
      return;
    }

    hasConsumedPendingTierRef.current = true;
    pendingPremiumTierStore.getState().clearTier();
    handleSelectTier(pendingTier);
  }, [pendingTier, tierLoading]);

  const handleRequireOwner = useCallback(() => {
    setShowConnectOwnerModal(true);
  }, []);

  const handleCloseConnectOwnerModal = useCallback(() => {
    setShowConnectOwnerModal(false);
    setPendingCheckout(null);
  }, []);

  useEffect(() => {
    if (!ownerMatches || !showConnectOwnerModal) {
      return;
    }

    setShowConnectOwnerModal(false);

    if (!pendingCheckout) {
      return;
    }

    const nextCheckout = pendingCheckout;
    setPendingCheckout(null);
    openCheckout(nextCheckout.tier, nextCheckout.action);
  }, [openCheckout, ownerMatches, pendingCheckout, showConnectOwnerModal]);

  const handleConfirmCheckout = () => {
    void executeCheckoutPayment();
  };

  if (!currentAccount || !accountAddress) {
    return null;
  }

  const isLoading = tierLoading || pricesLoading;

  const description = resolvePremiumPageDescription(locale);
  const previewName = getAccount(currentAccount).name;

  return (
    <PageLayoutFeed
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/premium",
        t("premium.pageTitle"),
        description
      )}
      title={t("premium.pageTitle")}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handlePremiumTitleClick}
        title={t("premium.pageTitle")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <PremiumHero />
        <div className="space-y-6 p-4 sm:p-5">
          <div className="space-y-4">
            {insufficientBalanceAlertWei && ownerMatches ? (
              <PremiumLensAccountBalanceAlert
                nativeBalance={nativeBalance}
                requiredAmountWei={insufficientBalanceAlertWei}
              />
            ) : null}
            <div className="grid grid-cols-1 items-stretch gap-4 min-[1108px]:grid-cols-3">
              {PRICING_TIERS.map((pricingTier, index) => (
                <div
                  className="page-enter flex h-full min-w-0 flex-col"
                  key={pricingTier}
                  style={{ animationDelay: `${480 + index * 90}ms` }}
                >
                  <PremiumPricingCard
                    currentTier={tier}
                    expiryUnix={expiry}
                    isFeatured={pricingTier === PremiumTier.ENTERPRISE}
                    isSubmitting={false}
                    listPriceWei={getPremiumPriceWeiForTier(
                      pricingTier,
                      prices
                    )}
                    onSelect={handleSelectTier}
                    previewName={previewName}
                    tier={pricingTier}
                    upgradePriceWei={upgradeQuotesByTier[pricingTier] ?? null}
                  />
                </div>
              ))}
            </div>
          </div>

          <PremiumComparisonTable />

          <section aria-label={t("premium.status.title")} className="space-y-2">
            <h2 className="px-1 font-semibold text-text-secondary text-xs">
              {t("premium.status.title")}
            </h2>
            {isLoading ? (
              <div
                aria-busy="true"
                className={cn(
                  SURFACE_WELL_FRAMED_CLASS,
                  "flex items-center justify-between gap-3 rounded-panel px-4 py-3.5"
                )}
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3.5 w-48 rounded" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
                <span className="sr-only">{t("premium.status.loading")}</span>
              </div>
            ) : (
              <PremiumStatus
                address={accountAddress}
                expiry={expiry}
                tier={tier}
              />
            )}
          </section>

          <PremiumGiftForm
            currentAccountAddress={accountAddress}
            currentTier={tier}
            nativeBalance={nativeBalance}
            onRequireOwner={handleRequireOwner}
            onSuccess={() => void handleRefresh()}
            ownerMatches={ownerMatches}
            prices={prices}
            subscriptionExpiryUnix={expiry}
          />

          <p className="text-pretty text-sm text-text-secondary leading-relaxed">
            {t("premium.footerNote").replace("{symbol}", NATIVE_TOKEN_SYMBOL)}
          </p>
        </div>
      </div>

      <DialogPresence>
        {checkout ? (
          <PremiumCheckoutModal
            action={checkout.action}
            amountDueWei={checkoutQuoteWei}
            currentExpiryUnix={expiry}
            isQuoteLoading={isCheckoutQuoteLoading}
            isSubmitting={isCheckoutSubmitting}
            lensAccountAddress={accountAddress as `0x${string}`}
            listPriceWei={getPremiumPriceWeiForTier(checkout.tier, prices)}
            onClose={handleCloseCheckout}
            onConfirm={handleConfirmCheckout}
            onOpenTopUp={handleOpenPremiumTopUpFromCheckout}
            show={!showFundModal}
            tier={checkout.tier as 1 | 2 | 3}
          />
        ) : null}
      </DialogPresence>
      <PremiumConnectOwnerModal
        onClose={handleCloseConnectOwnerModal}
        show={showConnectOwnerModal}
      />
    </PageLayoutFeed>
  );
};

export default Premium;
