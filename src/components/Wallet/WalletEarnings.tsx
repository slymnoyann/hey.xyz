import { useId } from "react";
import { Link } from "react-router";
import Skeleton from "@/components/Shared/Skeleton";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import EarningsWeek from "@/components/Wallet/EarningsWeek";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { formatGhoFigure } from "@/helpers/formatGhoFigure";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import type { EarningsDay } from "@/helpers/walletActivity/earningsByDay";
import { useLocale } from "@/hooks/useLocale";

interface WalletEarningsProps {
  days: readonly EarningsDay[];
  isTotalPending: boolean;
  isWeekPending: boolean;
  isWeekUnknown: boolean;
  totalWei: bigint;
}

/** What the reader's posts have brought in: in all, and in the last week. */
const WalletEarnings = ({
  days,
  isTotalPending,
  isWeekPending,
  isWeekUnknown,
  totalWei
}: WalletEarningsProps) => {
  const { locale, t } = useLocale();
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(SURFACE_CARD_CLASS, "p-4 sm:p-5")}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold text-sm text-text-secondary" id={titleId}>
          {t("wallet.earnings")}
        </h2>
        <Link
          className={cn(
            // One line to see, 44px to touch.
            "relative rounded text-right font-medium text-brand-text text-sm before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] hover:underline",
            FOCUS_RING_CLASS
          )}
          onClick={() => hapticSelection()}
          to="/social-payment"
        >
          {t("stock.browse.howItWorks")}
        </Link>
      </div>
      <div className="mt-1 flex h-9 items-center gap-1.5 font-bold text-3xl text-text-primary tracking-tight">
        {isTotalPending ? (
          <Skeleton className="h-7 w-28 rounded-control" />
        ) : (
          <span className="motion-fade-in stock-amount">
            <RollingNumber text={formatGhoFigure(totalWei, locale)} />
          </span>
        )}
        <span className="self-end pb-1 font-semibold text-base">
          {NATIVE_TOKEN_SYMBOL}
        </span>
      </div>
      <p className="text-pretty text-sm text-text-secondary leading-snug">
        {t("wallet.earningsNote")}
      </p>
      <EarningsWeek
        days={days}
        isPending={isWeekPending}
        isUnknown={isWeekUnknown}
      />
    </section>
  );
};

export default WalletEarnings;
