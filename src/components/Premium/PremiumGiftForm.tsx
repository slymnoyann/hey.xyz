import {
  type ChangeEvent,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { toast } from "sonner";
import { PremiumSealIcon } from "@/components/Premium/PremiumBadge";
import PremiumLensAccountBalanceAlert from "@/components/Premium/PremiumLensAccountBalanceAlert";
import PremiumStatus from "@/components/Premium/PremiumStatus";
import SearchAccounts from "@/components/Shared/Account/SearchAccounts";
import SmallSingleAccount from "@/components/Shared/Account/SmallSingleAccount";
import SuccessCheck from "@/components/Shared/Transitions/SuccessCheck";
import Button from "@/components/Shared/UI/Button";
import { FieldError } from "@/components/Shared/UI/FieldError";
import { Caption } from "@/components/Shared/UI/Typography";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import {
  PREMIUM_TIER_KEYS,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import {
  formatNativeTokenAmountLabel,
  parseNativeTokenAmountFromWei
} from "@/helpers/formatNativeTokenAmountLabel";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
import { formatLocaleDecimalAmount } from "@/helpers/intl/formatLocaleNumber";
import { writePremiumTierCache } from "@/helpers/prefetchPremiumTiers";
import {
  expiryAfterConfirmedPremiumAction,
  getEligiblePremiumGiftTiers,
  getPremiumPriceWeiForTier,
  PREMIUM_GIFT_TIER_OPTIONS,
  type PremiumGiftTierAction,
  resolvePremiumGiftTierAction
} from "@/helpers/premiumSubscription";
import {
  SURFACE_INSET_CLASS,
  SURFACE_WELL_FRAMED_CLASS
} from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import useOpenLensAccountTopUp, {
  computeLensAccountFullTopUpAmount
} from "@/hooks/useOpenLensAccountTopUp";
import usePremiumSubscriptionAction from "@/hooks/usePremiumSubscriptionAction";
import usePremiumTier from "@/hooks/usePremiumTier";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AccountFragment } from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";

interface PremiumGiftFormProps {
  className?: string;
  currentAccountAddress: string;
  currentTier: PremiumTierValue;
  /** When set, pre-selects this account as the gift recipient. */
  initialRecipient?: AccountFragment | null;
  /** When set, pre-selects this gift tier (falls back to the first eligible plan). */
  initialSelectedTier?: PremiumTierValue;
  /** Hide recipient search and keep `initialRecipient` fixed. */
  lockRecipient?: boolean;
  nativeBalance: number;
  onRequireOwner?: () => void;
  onSuccess: () => void;
  ownerMatches: boolean;
  prices: { basic: bigint; enterprise: bigint; pro: bigint };
  subscriptionExpiryUnix: bigint;
}

const GIFT_TIER_ACTION_KEYS: Record<PremiumGiftTierAction, TranslationKey> = {
  renew: "premium.gift.tierRenew",
  subscribe: "premium.gift.tierSubscribe",
  upgrade: "premium.gift.tierUpgrade"
};

const PremiumGiftForm = ({
  className,
  currentAccountAddress,
  currentTier,
  initialRecipient = null,
  initialSelectedTier = PremiumTier.BASIC,
  lockRecipient = false,
  nativeBalance,
  onRequireOwner,
  onSuccess,
  ownerMatches,
  prices,
  subscriptionExpiryUnix
}: PremiumGiftFormProps) => {
  const { locale, t } = useLocale();
  const openLensAccountTopUp = useOpenLensAccountTopUp();
  const [query, setQuery] = useState(() =>
    initialRecipient
      ? (initialRecipient.username?.localName ?? initialRecipient.address)
      : ""
  );
  const [recipient, setRecipient] = useState<AccountFragment | null>(
    () => initialRecipient
  );
  const [selectedTier, setSelectedTier] =
    useState<PremiumTierValue>(initialSelectedTier);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInsufficientBalanceAlert, setShowInsufficientBalanceAlert] =
    useState(false);
  const [giftSucceeded, setGiftSucceeded] = useState(false);

  const {
    expiry: recipientExpiry,
    isLoading: isRecipientTierLoading,
    tier: recipientTier
  } = usePremiumTier(recipient?.address, { onChain: true });

  const visibleGiftTiers = useMemo(() => {
    if (!recipient || isRecipientTierLoading) {
      return [...PREMIUM_GIFT_TIER_OPTIONS];
    }
    return getEligiblePremiumGiftTiers(recipientTier);
  }, [isRecipientTierLoading, recipient, recipientTier]);

  const priceWei = getPremiumPriceWeiForTier(selectedTier, prices);
  const priceNumeric = parseNativeTokenAmountFromWei(priceWei);
  const canAfford = nativeBalance >= priceNumeric;

  useEffect(() => {
    if (!showInsufficientBalanceAlert) {
      return;
    }

    if (canAfford) {
      setShowInsufficientBalanceAlert(false);
    }
  }, [canAfford, showInsufficientBalanceAlert]);

  useEffect(() => {
    setShowInsufficientBalanceAlert(false);
  }, [selectedTier]);

  useEffect(() => {
    if (!initialRecipient) {
      return;
    }

    setRecipient(initialRecipient);
    setQuery(initialRecipient.username?.localName ?? initialRecipient.address);
  }, [initialRecipient]);

  useEffect(() => {
    if (!recipient || isRecipientTierLoading) {
      return;
    }

    if (
      !visibleGiftTiers.includes(
        selectedTier as (typeof visibleGiftTiers)[number]
      )
    ) {
      setSelectedTier(visibleGiftTiers[0] ?? PremiumTier.BASIC);
    }
  }, [isRecipientTierLoading, recipient, selectedTier, visibleGiftTiers]);

  const handleError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const executePremiumAction = usePremiumSubscriptionAction({
    currentTier,
    lensAccountAddress: currentAccountAddress as `0x${string}`,
    onError: handleError,
    subscriptionExpiryUnix
  });

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
    setRecipient(null);
    setSelectedTier(PremiumTier.BASIC);
  };

  const handleAccountSelected = (account: AccountFragment) => {
    setRecipient(account);
    setQuery(account.username?.localName ?? account.address);
  };

  const handleSelectGiftTier = (tier: PremiumTierValue) => {
    hapticSelection();
    setSelectedTier(tier);
  };

  const isSelfGift = useMemo(() => {
    if (!recipient) {
      return false;
    }
    return (
      recipient.address.toLowerCase() === currentAccountAddress.toLowerCase()
    );
  }, [currentAccountAddress, recipient]);

  const handleGift = async () => {
    if (!ownerMatches) {
      onRequireOwner?.();
      return;
    }
    if (!recipient) {
      return toast.error(t("premium.gift.recipientRequired"));
    }
    if (isSelfGift) {
      return toast.error(t("premium.gift.cannotGiftSelf"));
    }
    if (!canAfford) {
      setShowInsufficientBalanceAlert(true);
      return openLensAccountTopUp({
        amountToTopUp: computeLensAccountFullTopUpAmount(priceNumeric),
        onDepositSuccess: () => {
          void handleGift();
        },
        requiredLensBalance: priceNumeric
      });
    }

    setShowInsufficientBalanceAlert(false);

    setIsSubmitting(true);
    const hash = await executePremiumAction({
      recipient: recipient.address as `0x${string}`,
      tier: selectedTier,
      type: "gift"
    });

    setIsSubmitting(false);
    if (!hash) {
      return;
    }

    writePremiumTierCache(recipient.address, {
      expiry: expiryAfterConfirmedPremiumAction(
        resolvePremiumGiftTierAction(
          recipientTier,
          recipientExpiry,
          selectedTier
        ),
        recipientExpiry
      ),
      tier: selectedTier
    });
    toast.success(t("premium.gift.success"));
    hapticSuccess();
    umami.track("premium_gift", { tier: selectedTier });
    setGiftSucceeded(true);

    if (!lockRecipient) {
      setQuery("");
      setRecipient(null);
    }

    setSelectedTier(PremiumTier.BASIC);
    window.setTimeout(() => {
      onSuccess();
    }, 700);
  };

  const canSubmit =
    recipient &&
    !isSelfGift &&
    !isSubmitting &&
    !isRecipientTierLoading &&
    selectedTier !== PremiumTier.NONE &&
    visibleGiftTiers.includes(
      selectedTier as (typeof visibleGiftTiers)[number]
    );

  const selectedPriceLabel = `${formatNativeTokenAmountLabel(priceWei)} ${NATIVE_TOKEN_SYMBOL}`;

  return (
    <div
      className={cn(
        "space-y-5 rounded-control border border-border-default p-4 sm:p-5",
        className
      )}
    >
      {lockRecipient ? (
        <p className="text-sm text-text-secondary">
          {t("premium.gift.description")}
        </p>
      ) : (
        <div>
          <h2 className="font-semibold text-base text-text-primary">
            {t("premium.gift.title")}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            {t("premium.gift.description")}
          </p>
        </div>
      )}
      <div className="relative z-sticky">
        {lockRecipient ? null : (
          <>
            <label
              className="mb-1.5 block font-medium text-sm text-text-primary"
              htmlFor="premium-gift-recipient"
            >
              {t("premium.gift.recipient")}
            </label>
            <SearchAccounts
              hideDropdown={Boolean(recipient)}
              inputId="premium-gift-recipient"
              onAccountSelected={handleAccountSelected}
              onChange={handleQueryChange}
              placeholder={t("premium.gift.recipientPlaceholder")}
              value={query}
            />
          </>
        )}
        {recipient ? (
          <div
            className={cn(
              lockRecipient
                ? cn(SURFACE_WELL_FRAMED_CLASS, "px-3.5 py-3")
                : "mt-2 space-y-2"
            )}
          >
            {lockRecipient ? (
              <div className="space-y-2">
                <SmallSingleAccount
                  account={recipient}
                  linkToAccount={false}
                  stackSlug
                />
                {isRecipientTierLoading ? (
                  <Caption>{t("premium.gift.loadingRecipient")}</Caption>
                ) : (
                  <PremiumStatus
                    address={recipient.address}
                    expiry={recipientExpiry}
                    tier={recipientTier}
                    variant="compact"
                  />
                )}
              </div>
            ) : (
              <>
                <div
                  className={cn(
                    "min-h-11 rounded-control px-3 py-2",
                    SURFACE_INSET_CLASS
                  )}
                >
                  <SmallSingleAccount
                    account={recipient}
                    linkToAccount={false}
                    stackSlug
                  />
                </div>
                {isRecipientTierLoading ? (
                  <p className="text-sm text-text-secondary">
                    {t("premium.gift.loadingRecipient")}
                  </p>
                ) : (
                  <PremiumStatus
                    address={recipient.address}
                    expiry={recipientExpiry}
                    tier={recipientTier}
                  />
                )}
              </>
            )}
          </div>
        ) : null}
        {isSelfGift ? (
          <FieldError message={t("premium.gift.cannotGiftSelf")} />
        ) : null}
      </div>
      <div>
        <div className="mb-2 font-medium text-sm text-text-primary">
          {t("premium.gift.tier")}
        </div>
        <div
          className={cn(
            "grid overflow-hidden rounded-control p-0.5",
            visibleGiftTiers.length === 1 ? "grid-cols-1" : "grid-cols-3",
            SURFACE_INSET_CLASS
          )}
        >
          {visibleGiftTiers.map((tier) => {
            const tierKey = PREMIUM_TIER_KEYS[tier];
            const nameKey = `premium.tiers.${tierKey}` as TranslationKey;
            const isSelected = selectedTier === tier;
            const giftAction = recipient
              ? resolvePremiumGiftTierAction(
                  recipientTier,
                  recipientExpiry,
                  tier
                )
              : "subscribe";
            const actionLabel = t(GIFT_TIER_ACTION_KEYS[giftAction]);
            const tierPriceLabel = `${formatNativeTokenAmountLabel(
              getPremiumPriceWeiForTier(tier, prices)
            )} ${NATIVE_TOKEN_SYMBOL}`;

            return (
              <button
                aria-label={`${t(nameKey)}: ${actionLabel}`}
                aria-pressed={isSelected}
                className={cn(
                  "flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-control px-1.5 py-1.5 text-center text-xs transition-colors sm:text-sm",
                  isSelected
                    ? "bg-surface-raised font-semibold text-text-primary shadow-card"
                    : "font-medium text-text-secondary hover:text-text-primary"
                )}
                disabled={isRecipientTierLoading}
                key={tier}
                onClick={() => handleSelectGiftTier(tier)}
                type="button"
              >
                <span className="inline-flex min-w-0 items-center gap-1">
                  <span
                    className={cn("truncate", isSelected && "font-semibold")}
                  >
                    {t(nameKey)}
                  </span>
                  <PremiumSealIcon
                    className="size-icon-sm shrink-0"
                    tier={tier}
                  />
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap text-text-secondary tabular-nums",
                    isSelected && "text-text-primary"
                  )}
                >
                  {tierPriceLabel}
                </span>
                {recipient && !isRecipientTierLoading ? (
                  <span
                    className={cn(
                      "text-text-secondary text-xs leading-tight",
                      !isSelected && "invisible"
                    )}
                  >
                    {actionLabel}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-sm text-text-secondary tabular-nums">
        {formatTranslation(t("premium.gift.balance"), {
          amount: formatLocaleDecimalAmount(nativeBalance, locale),
          symbol: NATIVE_TOKEN_SYMBOL
        })}
      </p>
      {showInsufficientBalanceAlert && ownerMatches ? (
        <PremiumLensAccountBalanceAlert
          nativeBalance={nativeBalance}
          requiredAmountWei={priceWei}
        />
      ) : null}
      {!canAfford && ownerMatches ? (
        <Button
          className="w-full"
          disabled={giftSucceeded}
          onClick={() =>
            openLensAccountTopUp({
              amountToTopUp: computeLensAccountFullTopUpAmount(priceNumeric),
              requiredLensBalance: priceNumeric
            })
          }
          outline
          size="lg"
        >
          {formatTranslation(t("premium.gift.notEnough"), {
            symbol: NATIVE_TOKEN_SYMBOL
          })}
        </Button>
      ) : (
        <Button
          className="w-full"
          disabled={!canSubmit || giftSucceeded || !canAfford}
          loading={isSubmitting}
          onClick={() => void handleGift()}
          size="lg"
        >
          {lockRecipient
            ? `${t("premium.gift.submit")} · ${selectedPriceLabel}`
            : t("premium.gift.submit")}
        </Button>
      )}
      {giftSucceeded ? (
        <div className="flex justify-center overflow-visible pt-1">
          <SuccessCheck className="text-success-text" show />
        </div>
      ) : null}
    </div>
  );
};

export default memo(PremiumGiftForm);
