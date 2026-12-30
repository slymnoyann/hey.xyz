import { useQuery } from "@tanstack/react-query";
import { memo, useMemo } from "react";
import { type Address, formatEther } from "viem";
import { usePublicClient } from "wagmi";
import { PremiumSealIcon } from "@/components/Premium/PremiumBadge";
import TopUpButton from "@/components/Shared/Account/TopUp/Button";
import Button from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import { Caption } from "@/components/Shared/UI/Typography";
import { CHAIN } from "@/data/chain";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import {
  PREMIUM_TIER_KEYS,
  type PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import cn from "@/helpers/cn";
import { formatLocalizedUnixDateTime } from "@/helpers/datetime/formatLocalizedDateTime";
import { formatNativeTokenAmountLabel } from "@/helpers/formatNativeTokenAmountLabel";
import { hapticSelection } from "@/helpers/haptics";
import {
  applyPremiumUpgradePaymentBuffer,
  computeRenewedPremiumExpiryUnix
} from "@/helpers/premiumSubscription";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { computeLensAccountFullTopUpAmount } from "@/hooks/useOpenLensAccountTopUp";
import type { TranslationKey } from "@/i18n/createTranslator";

export type PremiumCheckoutAction = "renew" | "subscribe" | "upgrade";

interface PremiumCheckoutModalProps {
  action: PremiumCheckoutAction;
  amountDueWei: bigint | null;
  currentExpiryUnix: bigint;
  isQuoteLoading: boolean;
  isSubmitting: boolean;
  lensAccountAddress: Address;
  listPriceWei: bigint;
  onClose: () => void;
  onConfirm: () => void;
  onOpenTopUp: () => void;
  show: boolean;
  tier: Exclude<PremiumTierValue, typeof PremiumTier.NONE>;
}

const PREMIUM_CHECKOUT_BALANCE_POLL_MS = 3000;

const PremiumCheckoutModal = ({
  action,
  amountDueWei,
  currentExpiryUnix,
  isQuoteLoading,
  isSubmitting,
  lensAccountAddress,
  listPriceWei,
  onClose,
  onConfirm,
  onOpenTopUp,
  show,
  tier
}: PremiumCheckoutModalProps) => {
  const { locale, t } = useLocale();
  const publicClient = usePublicClient({ chainId: CHAIN.id });

  const { data: onChainBalanceWei, isPending: isOnChainBalancePending } =
    useQuery({
      enabled: show && Boolean(publicClient),
      queryFn: async () => {
        if (!publicClient) {
          return 0n;
        }
        return publicClient.getBalance({ address: lensAccountAddress });
      },
      queryKey: [
        "premiumCheckoutLensNativeBalance",
        CHAIN.id,
        lensAccountAddress
      ],
      refetchInterval: PREMIUM_CHECKOUT_BALANCE_POLL_MS,
      staleTime: 2000
    });
  const tierKey = PREMIUM_TIER_KEYS[tier];
  const nameKey = `premium.tiers.${tierKey}` as TranslationKey;
  const tierName = t(nameKey);

  const titleKey =
    action === "upgrade"
      ? "premium.checkout.titleUpgrade"
      : action === "renew"
        ? "premium.checkout.titleRenew"
        : "premium.checkout.titleSubscribe";

  const listPriceLabel = formatNativeTokenAmountLabel(listPriceWei);
  const amountDueLabel =
    amountDueWei !== null ? formatNativeTokenAmountLabel(amountDueWei) : "—";
  const requiredPaymentWei =
    amountDueWei !== null && action === "upgrade"
      ? applyPremiumUpgradePaymentBuffer(amountDueWei)
      : amountDueWei;

  const canAfford = useMemo(() => {
    if (requiredPaymentWei === null || onChainBalanceWei === undefined) {
      return false;
    }
    return onChainBalanceWei >= requiredPaymentWei;
  }, [onChainBalanceWei, requiredPaymentWei]);

  const requiredPaymentNumeric = useMemo(() => {
    if (requiredPaymentWei === null) {
      return 0;
    }
    return Number.parseFloat(formatEther(requiredPaymentWei));
  }, [requiredPaymentWei]);

  const isConfirmDisabled =
    isSubmitting ||
    isQuoteLoading ||
    isOnChainBalancePending ||
    amountDueWei === null ||
    !canAfford;

  const renewedExpiryLabel = useMemo(() => {
    if (action !== "renew") {
      return null;
    }

    const renewedUnix = computeRenewedPremiumExpiryUnix(currentExpiryUnix);
    return formatLocalizedUnixDateTime(
      Number(renewedUnix),
      "premiumExpiry",
      locale
    );
  }, [action, currentExpiryUnix, locale]);

  const handleConfirm = () => {
    if (isConfirmDisabled) {
      return;
    }
    hapticSelection();
    onConfirm();
  };

  return (
    <Modal
      onClose={onClose}
      show={show}
      size="xs"
      title={t(titleKey).replace("{tier}", tierName)}
    >
      <div className="space-y-5 p-5">
        <div className="flex items-center gap-2">
          <PremiumSealIcon className="size-icon-xl shrink-0" tier={tier} />
          <span className="font-semibold text-lg text-text-primary">
            {tierName}
          </span>
        </div>

        <div
          className={cn("space-y-3 rounded-control p-4", SURFACE_INSET_CLASS)}
        >
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-text-secondary">
              {t("premium.checkout.annualPrice")}
            </span>
            <span className="font-semibold text-text-primary tabular-nums">
              {listPriceLabel} {NATIVE_TOKEN_SYMBOL}
              <span className="font-normal text-text-secondary">
                {" "}
                / {t("premium.perYear")}
              </span>
            </span>
          </div>

          <div className="border-border-default border-t" />

          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium text-sm text-text-primary">
              {t("premium.checkout.amountDue")}
            </span>
            <span className="font-bold text-2xl text-text-primary tabular-nums tracking-tight">
              {isQuoteLoading ? "…" : amountDueLabel}{" "}
              {isQuoteLoading ? null : (
                <span className="font-medium text-base text-text-secondary">
                  {NATIVE_TOKEN_SYMBOL}
                </span>
              )}
            </span>
          </div>

          {action === "upgrade" ? (
            <Caption className="leading-relaxed">
              {t("premium.checkout.upgradeCreditNote")}
            </Caption>
          ) : null}

          {action === "renew" && renewedExpiryLabel ? (
            <>
              <div className="border-border-default border-t" />
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-text-secondary">
                  {t("premium.checkout.newExpiryDate")}
                </span>
                <span className="font-semibold text-text-primary tabular-nums">
                  {renewedExpiryLabel}
                </span>
              </div>
              <Caption className="leading-relaxed">
                {t("premium.checkout.renewExtensionNote").replace(
                  "{date}",
                  renewedExpiryLabel
                )}
              </Caption>
            </>
          ) : null}
        </div>

        {!canAfford &&
        requiredPaymentWei !== null &&
        !isQuoteLoading &&
        !isOnChainBalancePending ? (
          <TopUpButton
            amountToTopUp={computeLensAccountFullTopUpAmount(
              requiredPaymentNumeric
            )}
            className="w-full"
            label={t("premium.topUpLensAccount")}
            onBeforeOpen={onOpenTopUp}
            requiredLensBalance={requiredPaymentNumeric}
          />
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            className="w-full"
            disabled={isSubmitting}
            onClick={onClose}
            outline
            size="lg"
          >
            {t("premium.checkout.cancel")}
          </Button>
          <Button
            aria-disabled={isConfirmDisabled}
            className={cn("w-full", isConfirmDisabled && "bg-surface-inset")}
            disabled={isConfirmDisabled}
            loading={isSubmitting || isQuoteLoading || isOnChainBalancePending}
            onClick={handleConfirm}
            outline={isConfirmDisabled}
            size="lg"
          >
            {t("premium.checkout.confirmPay")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default memo(PremiumCheckoutModal);
