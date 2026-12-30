import type { ReactNode } from "react";
import { ACTION_TILE } from "@/components/Shared/MoneySheet/actionTile";
import { TextBars } from "@/components/Shared/Shimmer/TextBars";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

/**
 * What stands in for the loan's parts until the terms are here, each as tall as
 * the real one, so nothing below them moves when they arrive.
 */

/** What the terms look like until they are read; only their width matters. */
const TYPICAL_SHARE = 0.43;
const TYPICAL_RATE = 0.037;
const TYPICAL_LIMIT = 0.74;

/** Words not known yet, exactly as long as they will be. */
const UnreadWords = ({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span
    aria-hidden
    className={cn(
      "shimmer select-none rounded box-decoration-clone text-transparent",
      className
    )}
  >
    {children}
  </span>
);

/** "Up to 0.74 USDC", beside the title of a holder's box. */
export const LoanLimitSkeleton = () => {
  const { locale, t } = useLocale();

  return (
    <UnreadWords className="font-semibold text-sm tabular-nums">
      {formatTranslation(t("stockLoan.upTo"), {
        value: `${formatLoanLimit(TYPICAL_LIMIT, locale)} USDC`
      })}
    </UnreadWords>
  );
};

/** What the stock brings in, for whoever does not hold it. */
export const LoanShareSkeleton = () => {
  const { locale, t } = useLocale();

  return (
    <UnreadWords className="text-pretty text-xs">
      {formatTranslation(t("stockLoan.noteBody"), {
        percent: formatLocaleNumber(TYPICAL_SHARE, { style: "percent" }, locale)
      })}
    </UnreadWords>
  );
};

/** The three buttons. */
export const LoanActionsSkeleton = ({
  className,
  isHolder
}: {
  className?: string;
  /** Has something to put up; the last button then says something else. */
  isHolder: boolean;
}) => {
  const { locale, t } = useLocale();
  const tiles = [
    { label: t("stockLoan.putUp"), note: t("stockLoan.keepsShares") },
    {
      label: t("stockLoan.borrowTab"),
      note: formatTranslation(t("stockLoan.cardRate"), {
        percent: formatLocaleNumber(
          TYPICAL_RATE,
          { maximumFractionDigits: 1, style: "percent" },
          locale
        )
      })
    },
    {
      label: t("stockLoan.repayTab"),
      note: t(isHolder ? "stockLoan.noDebt" : "stockLoan.noDueDate")
    }
  ];

  return (
    <div aria-hidden className={cn("@container", className)}>
      <div className={ACTION_TILE.grid}>
        {tiles.map(({ label, note }) => (
          <div
            className={cn(
              ACTION_TILE.root,
              "shimmer border-transparent dark:border-transparent"
            )}
            key={label}
          >
            <span className={ACTION_TILE.sign} />
            <span className={cn(ACTION_TILE.label, "invisible")}>{label}</span>
            <span className={cn(ACTION_TILE.note, "invisible")}>{note}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const LoanSafetySkeleton = () => (
  <Skeleton className="h-31.5 w-full rounded-well" />
);

/** The line that opens "How it works". */
export const LoanHowLineSkeleton = () => (
  <div className="flex h-11 items-center px-1">
    <Skeleton className="h-4 w-28 rounded" />
  </div>
);

/** The same line at the foot of the card, under a rule of its own. */
export const LoanHowSkeleton = () => (
  <div className="mt-3 flex h-12.25 items-center border-border-subtle border-t">
    <Skeleton className="h-4 w-28 rounded" />
  </div>
);

/** The row about earning on USDC, at the card's foot. */
export const EarnRowSkeleton = () => {
  const { locale, t } = useLocale();

  return (
    <div className="flex min-h-15 items-center gap-3 border-border-subtle border-t px-4 py-2.5 text-sm sm:px-5">
      <Skeleton className="size-8 shrink-0 rounded-full" />
      <span className="min-w-0 flex-1 font-semibold">
        <UnreadWords>{t("stockLoan.lendOffer")}</UnreadWords>
      </span>
      <UnreadWords className="shrink-0 font-semibold tabular-nums">
        {formatTranslation(t("stockLoan.lendRate"), {
          percent: formatLocaleNumber(
            TYPICAL_RATE,
            { maximumFractionDigits: 1, style: "percent" },
            locale
          )
        })}
      </UnreadWords>
      <span className="size-icon-sm shrink-0" />
    </div>
  );
};

/**
 * The whole card. `listed` counts the reader's stocks that could be put up: none
 * and it is the invitation, more than one and each is named under the figure.
 */
export const LoanCardSkeleton = ({ listed }: { listed: number }) => {
  const { locale, t } = useLocale();

  return (
    <div aria-busy="true" className={cn(SURFACE_CARD_CLASS, "@container")}>
      <div className="px-4 pt-4 pb-1 sm:px-5 sm:pt-5">
        <p className="text-balance font-bold text-2xl tracking-tight">
          <UnreadWords>{t("stockLoan.offer")}</UnreadWords>
        </p>
        {listed > 0 ? (
          <>
            <p className="mt-2 text-sm">
              <UnreadWords>{t("stockLoan.cardFigure")}</UnreadWords>
            </p>
            <p className="mt-0.5 font-bold text-4xl tracking-tight">
              <UnreadWords>
                {formatLoanLimit(TYPICAL_LIMIT, locale)}
              </UnreadWords>
            </p>
            {listed > 1 ? (
              <Skeleton className="mt-2.5 h-6 w-48 rounded" />
            ) : null}
          </>
        ) : (
          <>
            <TextBars className="mt-1.5 max-w-prose text-pretty text-sm">
              {formatTranslation(t("stockLoan.cardInvite"), {
                percent: formatLocaleNumber(
                  TYPICAL_SHARE,
                  { style: "percent" },
                  locale
                )
              })}
            </TextBars>
            <Skeleton className="mt-4 h-12 w-full rounded-control" />
          </>
        )}
        <LoanActionsSkeleton className="mt-4" isHolder={listed > 0} />
        <LoanHowSkeleton />
      </div>
      <EarnRowSkeleton />
    </div>
  );
};
