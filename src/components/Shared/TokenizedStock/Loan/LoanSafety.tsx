import type { ReactNode } from "react";
import cn from "@/helpers/cn";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import {
  type LoanCollateral,
  type LoanState,
  loanCushion,
  loanStateOf
} from "@/helpers/stockLoan/loanMath";
import { SHEET_WELL_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

const STATE_FILL_CLASS: Record<LoanState, string> = {
  risk: "bg-danger-600",
  safe: "bg-success-500",
  warn: "bg-warning-500"
};

const STATE_TEXT_CLASS: Record<LoanState, string> = {
  risk: "text-danger-text",
  safe: "text-success-text",
  warn: "text-warning-text"
};

const STATE_LABEL_KEYS = {
  risk: "stockLoan.stateRisk",
  safe: "stockLoan.stateSafe",
  warn: "stockLoan.stateWarn"
} as const;

/** Rounded down: "falls 55%" must never promise more room than there is. */
const useCushionLabel = (cushion: number): string => {
  const { locale } = useLocale();

  return formatLocaleNumber(
    Math.floor(cushion * 100) / 100,
    { maximumFractionDigits: 0, style: "percent" },
    locale
  );
};

/** "Safe · 55%": a word and a figure, so the tone never stands on colour alone. */
export const LoanStateLabel = ({
  className,
  cushion
}: {
  className?: string;
  cushion: number;
}) => {
  const { t } = useLocale();
  const state = loanStateOf(cushion);
  const percent = useCushionLabel(cushion);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-xs tabular-nums",
        STATE_TEXT_CLASS[state],
        className
      )}
    >
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", STATE_FILL_CLASS[state])}
      />
      {`${t(STATE_LABEL_KEYS[state])} · ${percent}`}
    </span>
  );
};

export interface NamedCollateral extends LoanCollateral {
  /** With the `$`, as every sheet prints it. */
  symbol: string;
}

interface LoanSafetyProps {
  /** More to say under the sentence: what would fix it. */
  children?: ReactNode;
  className?: string;
  collateral: readonly NamedCollateral[];
  /** Null before an amount is picked. */
  health: number | null;
  title?: string;
}

/**
 * How far prices can fall before shares are sold.
 *
 * The bar runs from zero to today's price; the mark is where the sale starts,
 * so the coloured stretch is the room left. One collateral is told in its own
 * price. Several fall together or not at all as far as the loan goes, so they
 * are told in what they are worth in total.
 */
const LoanSafety = ({
  children,
  className,
  collateral,
  health,
  title
}: LoanSafetyProps) => {
  const { locale, t } = useLocale();
  const cushion = loanCushion(health);
  const percent = useCushionLabel(cushion);
  const only = collateral.length === 1 ? collateral[0] : null;
  const today = only
    ? only.priceUsd
    : collateral.reduce((sum, item) => sum + item.amount * item.priceUsd, 0);
  const money = (value: number) =>
    formatStockCurrency(value, locale, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    });
  const markPosition = `${health === null ? 0 : (1 - cushion) * 100}%`;
  const fillClass =
    health === null
      ? "bg-text-tertiary/40"
      : STATE_FILL_CLASS[loanStateOf(cushion)];

  return (
    <div className={cn(SHEET_WELL_CLASS, "space-y-2 p-3 text-xs", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-text-secondary">
          {title ?? t("stockLoan.safety")}
        </span>
        {health === null ? (
          <span className="text-text-tertiary">
            {t("stockLoan.pickAmount")}
          </span>
        ) : (
          <LoanStateLabel cushion={cushion} />
        )}
      </div>
      <div aria-hidden className="relative h-3.5">
        <span className="absolute inset-x-0 top-1 h-1.5 rounded-full bg-text-tertiary/25" />
        <span
          className={cn("absolute top-1 right-0 h-1.5 rounded-full", fillClass)}
          style={{ left: markPosition }}
        />
        {health === null ? null : (
          <span
            className="absolute top-0 h-3.5 w-0.5 rounded-full bg-text-primary"
            style={{ left: markPosition }}
          />
        )}
        <span
          className={cn(
            "absolute top-0.5 -right-px size-2.5 rounded-full ring-2 ring-surface-inset",
            fillClass
          )}
        />
      </div>
      <div className="flex justify-between gap-2 text-text-secondary">
        <span>
          {t(
            only || health === null
              ? "stockLoan.salePrice"
              : "stockLoan.saleValue"
          )}{" "}
          <span className="font-semibold text-text-primary tabular-nums">
            {health === null ? "—" : money(today / health)}
          </span>
        </span>
        <span>
          {t("stockLoan.today")}{" "}
          <span className="font-semibold text-text-primary tabular-nums">
            {money(today)}
          </span>
        </span>
      </div>
      {/* Room for the longer sentence from the start: picking an amount must not
          push the button away. */}
      <p className="min-h-8 text-pretty text-text-secondary text-xs">
        {health === null
          ? t("stockLoan.pickHint")
          : only
            ? formatTranslation(t("stockLoan.willSell"), {
                percent,
                symbol: only.symbol
              })
            : formatTranslation(t("stockLoan.willSellAll"), { percent })}
        {children ? <> {children}</> : null}
      </p>
    </div>
  );
};

export default LoanSafety;
