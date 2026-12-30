import { useEffect, useState } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import {
  formatNativeTokenAmountLabel,
  parseNativeTokenAmountFromWei
} from "@/helpers/formatNativeTokenAmountLabel";
import getTokenImage from "@/helpers/getTokenImage";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { profileActionPillClassName } from "@/helpers/profileActionStyles";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { readServerViewSeededEarningsWei } from "@/helpers/serverViewSeed";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import useAccountAuthorSocialPaymentTotalFromDb from "@/hooks/useAccountAuthorSocialPaymentTotalFromDb";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface ProfileAuthorSocialPaymentTotalProps {
  accountAddress: string;
  enabled?: boolean;
}

const ProfileAuthorSocialPaymentTotal = ({
  accountAddress,
  enabled = true
}: ProfileAuthorSocialPaymentTotalProps) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [showModal, setShowModal] = useState(false);
  const hasSeededEarnings =
    enabled && readServerViewSeededEarningsWei(accountAddress) !== undefined;
  const [canFetch, setCanFetch] = useState(hasSeededEarnings);

  useEffect(() => {
    if (!enabled) {
      setCanFetch(false);
      return;
    }

    if (readServerViewSeededEarningsWei(accountAddress) !== undefined) {
      setCanFetch(true);
      return;
    }

    setCanFetch(false);

    return scheduleIdle(() => setCanFetch(true), { timeoutMs: 2200 });
  }, [accountAddress, enabled]);

  const { isPending, totalWei } = useAccountAuthorSocialPaymentTotalFromDb(
    canFetch ? accountAddress : null
  );

  const isOwner = currentAccount?.address === accountAddress;

  if (!canFetch) {
    return null;
  }

  if (isPending) {
    return (
      <Skeleton
        className={cn(
          profileActionPillClassName,
          "min-w-14 max-[419px]:hidden sm:min-w-20"
        )}
      />
    );
  }

  if (!totalWei || totalWei <= 0n) {
    return null;
  }

  const amountLabel = `${formatNativeTokenAmountLabel(totalWei)} ${NATIVE_TOKEN_SYMBOL}`;
  const amountValue = parseNativeTokenAmountFromWei(totalWei);
  // Phones: the GHO token icon already names the currency, so the pill shows
  // only a compact figure. With the symbol spelled out, the header actions
  // needed ~35px more than a 375px screen leaves and slid over the avatar.
  const narrowAmountLabel = formatLocaleNumber(
    amountValue,
    { maximumFractionDigits: 1, notation: "compact" },
    locale
  );
  const summaryLine = isOwner
    ? t("account.socialPayment.summaryOwner").replace("{amount}", amountLabel)
    : t("account.socialPayment.summaryOther").replace("{amount}", amountLabel);

  const tooltipText = t("account.socialPayment.tooltip")
    .replace("{symbol}", NATIVE_TOKEN_SYMBOL)
    .replace("{amount}", amountLabel);

  return (
    <>
      <button
        aria-label={t("account.socialPayment.openEarningsAria")}
        className={cn(
          profileActionPillClassName,
          SURFACE_INSET_CLASS,
          FOCUS_RING_CLASS,
          "inline-flex items-center gap-1.5 border border-border-default text-text-secondary tabular-nums",
          // Below 420px a follow button ("Takip ediliyor"), upgrade cue and
          // menu leave no room beside the 96px avatar.
          "max-[419px]:hidden",
          "transition-colors duration-150 ease-standard hover:border-border-strong hover:bg-surface-hover hover:text-text-primary"
        )}
        onClick={() => {
          hapticSelection();
          setShowModal(true);
        }}
        title={tooltipText}
        type="button"
      >
        <img
          alt=""
          className="size-3.5 shrink-0"
          height={14}
          src={getTokenImage(NATIVE_TOKEN_SYMBOL)}
          width={14}
        />
        <span className="min-[440px]:hidden">{narrowAmountLabel}</span>
        <span className="hidden sm:hidden min-[440px]:inline">
          {narrowAmountLabel} {NATIVE_TOKEN_SYMBOL}
        </span>
        <span className="hidden sm:inline">{amountLabel}</span>
      </button>
      <Modal
        onClose={() => setShowModal(false)}
        show={showModal}
        size="xs"
        title={t("account.socialPayment.title")}
      >
        <div className="flex flex-col gap-y-4 p-5">
          <p className="text-pretty text-left text-sm text-text-secondary leading-relaxed">
            {summaryLine} {t("account.socialPayment.detailsIntro")}{" "}
            <span className="font-medium text-text-primary">
              {t("account.socialPayment.comments")}
            </span>
            ,{" "}
            <span className="font-medium text-text-primary">
              {t("account.socialPayment.reposts")}
            </span>
            , {t("account.socialPayment.and")}{" "}
            <span className="font-medium text-text-primary">
              {t("account.socialPayment.quotes")}
            </span>
            {t("account.socialPayment.detailsOutro")}
          </p>
          <Button
            className="w-full"
            onClick={() => {
              hapticSelection();
              setShowModal(false);
            }}
            outline
            size="lg"
            type="button"
          >
            {t("account.socialPayment.close")}
          </Button>
        </div>
      </Modal>
    </>
  );
};

export default ProfileAuthorSocialPaymentTotal;
