import { ChevronRightIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { LoanStateLabel } from "@/components/Shared/TokenizedStock/Loan/LoanSafety";
import LoanActions from "@/components/Stock/Loan/LoanActions";
import {
  LoanActionsSkeleton,
  LoanLimitSkeleton
} from "@/components/Stock/Loan/LoanSkeletons";
import { LOAN_ICONS, LOAN_LIGHT } from "@/components/Stock/Loan/loanSigns";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";
import { MIN_LOAN_USDC } from "@/helpers/stockLoan/offers";
import { useLocale } from "@/hooks/useLocale";
import {
  useShownStockLoanPosition,
  useStockLoanEntry,
  useStockLoanMarket
} from "@/hooks/useStockLoan";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useStockLoanModalStore } from "@/store/non-persisted/modal/useStockLoanModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import "@/components/Stock/stock.css";

const BOX_CLASS = "stock-loan-tint border-border-subtle border-t";

const LOCKED_KEYS = {
  empty: "stockLoan.lockedEmpty",
  full: "stockLoan.lockedFull",
  paused: "stockLoan.lockedPaused"
} as const;

const Sign = LOAN_ICONS.collateral;

/** What it is about on the left, what matters most about it on the right. */
export const LoanBoxHeading = ({
  children,
  title
}: {
  children: ReactNode;
  title: string;
}) => (
  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-1">
    <h2 className="font-semibold text-sm text-text-primary">{title}</h2>
    {children}
  </div>
);

/**
 * What the reader can do with the shares above it without selling them: put them
 * up, borrow, pay back. Renders nothing for a stock that is not taken as
 * collateral.
 */
const StockLoanBox = ({
  contractAddress,
  walletAmount
}: {
  contractAddress: string;
  walletAmount: number;
}) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { openLoan } = useStockLoanModalStore();
  const owner = currentAccount?.owner;
  const { data: position } = useShownStockLoanPosition(owner);
  const entry = useStockLoanEntry(owner, contractAddress, walletAmount);
  // Already asked for by the entry, which decides whether it is needed at all.
  const { data: market, isFetching } = useStockLoanMarket(false);

  if (!entry) {
    return null;
  }

  if (entry.kind === "pending") {
    return (
      <div aria-busy="true" className={cn(BOX_CLASS, "p-3")} style={LOAN_LIGHT}>
        <LoanBoxHeading title={t("stockLoan.offer")}>
          <LoanLimitSkeleton />
        </LoanBoxHeading>
        <LoanActionsSkeleton className="mt-2.5" isHolder />
      </div>
    );
  }

  if (entry.kind === "locked") {
    return (
      <div
        className={cn(
          BOX_CLASS,
          "flex min-h-14 items-center gap-3 px-4 py-2.5"
        )}
        style={LOAN_LIGHT}
      >
        <LockClosedIcon
          aria-hidden
          className="size-icon-md shrink-0 text-text-tertiary"
        />
        <span className="min-w-0">
          <span className="block font-semibold text-text-primary">
            {t("stockLoan.offer")}
          </span>
          <span className="block text-text-secondary text-xs">
            {t(LOCKED_KEYS[entry.reason])}
          </span>
        </span>
      </div>
    );
  }

  if (entry.kind === "collateral") {
    return (
      <button
        className={cn(
          BOX_CLASS,
          "flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left font-semibold text-text-primary",
          FOCUS_RING_CLASS
        )}
        onClick={() => {
          hapticSelection();
          openLoan({ contractAddress, tab: "collateral" });
        }}
        style={LOAN_LIGHT}
        type="button"
      >
        <span
          aria-hidden
          className="stock-loan-sign flex size-9 shrink-0 items-center justify-center rounded-full"
        >
          <Sign className="size-icon-md" />
        </span>
        <span className="min-w-0 flex-1">
          {t("stockLoan.manageCollateral")}
        </span>
        <ChevronRightIcon
          aria-hidden
          className="size-icon-sm shrink-0 text-text-tertiary"
        />
      </button>
    );
  }

  return (
    <div className={cn(BOX_CLASS, "p-3")} style={LOAN_LIGHT}>
      {entry.kind === "offer" ? (
        <LoanBoxHeading title={t("stockLoan.offer")}>
          {entry.limitUsd >= MIN_LOAN_USDC ? (
            <span className="stock-amount font-semibold text-sm text-text-primary tabular-nums">
              {formatTranslation(t("stockLoan.upTo"), {
                value: `${formatLoanLimit(entry.limitUsd, locale)} USDC`
              })}
            </span>
          ) : null}
        </LoanBoxHeading>
      ) : (
        <LoanBoxHeading title={t("stockLoan.loan")}>
          <span className="flex flex-wrap items-baseline justify-end gap-x-2.5">
            <LoanStateLabel cushion={entry.view.cushion} />
            <span className="stock-amount font-semibold text-sm text-text-primary tabular-nums">
              {`${formatLocaleNumber(
                entry.view.debtUsd,
                { maximumFractionDigits: 2, minimumFractionDigits: 2 },
                locale
              )} USDC`}
            </span>
          </span>
        </LoanBoxHeading>
      )}
      <LoanActions
        canPutUp={walletAmount > 0}
        className="mt-2.5"
        contractAddress={contractAddress}
        isPending={isFetching}
        market={market}
        position={position}
      />
    </div>
  );
};

export default StockLoanBox;
