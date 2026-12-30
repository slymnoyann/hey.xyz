import { ChevronDownIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { LOAN_ICONS } from "@/components/Stock/Loan/loanSigns";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import "@/components/Shared/MoneySheet/money.css";
import "@/components/Stock/stock.css";

const STEPS: {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  key: TranslationKey;
  titleKey: TranslationKey;
}[] = [
  {
    Icon: LOAN_ICONS.collateral,
    key: "stockLoan.howCollateral",
    titleKey: "stockLoan.putUp"
  },
  {
    Icon: LOAN_ICONS.borrow,
    key: "stockLoan.howUsdc",
    titleKey: "stockLoan.borrowTab"
  },
  {
    Icon: LOAN_ICONS.repay,
    key: "stockLoan.howRepay",
    titleKey: "stockLoan.repayTab"
  },
  {
    Icon: ShieldCheckIcon,
    key: "stockLoan.howRisk",
    titleKey: "stockLoan.safety"
  }
];

/**
 * What borrowing against a stock comes down to, one tap away: what happens to
 * the shares, what it costs, how it ends, and when some of them are sold.
 */
const LoanHowItWorks = ({
  children,
  className,
  isTall = false,
  market
}: {
  /** The line to tap. */
  children: ReactNode;
  /** Its distance from the edges, for the line and what it opens. */
  className?: string;
  /** The line has two of its own. */
  isTall?: boolean;
  market: StockLoanMarket;
}) => {
  const { locale, t } = useLocale();
  const percent = formatLocaleNumber(
    market.borrowApy / 100,
    { maximumFractionDigits: 1, style: "percent" },
    locale
  );

  return (
    <details className="money-details group/how">
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center gap-3 text-sm [&::-webkit-details-marker]:hidden",
          isTall ? "min-h-16 py-2.5" : "min-h-11",
          FOCUS_RING_CLASS,
          className
        )}
        onClick={hapticSelection}
      >
        <span className="min-w-0 flex-1">{children}</span>
        <ChevronDownIcon
          aria-hidden
          className="size-icon-sm shrink-0 text-text-tertiary transition-transform duration-200 ease-standard group-open/how:rotate-180"
        />
      </summary>
      <ul className={cn("space-y-3 pt-1 pb-3", className)}>
        {STEPS.map(({ Icon, key, titleKey }) => (
          <li className="flex items-start gap-3" key={key}>
            <span
              aria-hidden
              className="stock-loan-sign flex size-8 shrink-0 items-center justify-center rounded-full"
            >
              <Icon className="size-icon-sm" />
            </span>
            <span className="min-w-0 text-sm">
              <span className="block font-semibold text-text-primary">
                {t(titleKey)}
              </span>
              <span className="mt-0.5 block text-pretty text-text-secondary">
                {formatTranslation(t(key), { percent })}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
};

export default LoanHowItWorks;
