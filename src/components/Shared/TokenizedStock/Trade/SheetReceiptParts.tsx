import type { ReactNode } from "react";
import SuccessCheck from "@/components/Shared/Transitions/SuccessCheck";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { SHEET_WELL_CLASS } from "@/helpers/surfaceLayers";
import "@/components/Shared/MoneySheet/money.css";

/** The pieces of a sheet's last screen, shared by trades and loans. */

const LABEL_CLASS = "text-text-secondary text-xs";

/**
 * Both actions share one width and one type scale. `lg` is the size the app's
 * dialogs use for a decision row, which clears the touch-target floor on phones;
 * the type is pulled a step down from that size so the longer labels this pair
 * carries — "View transaction", "İşlemi görüntüle" — stay on one line.
 */
export const RECEIPT_ACTION_CLASS =
  "min-w-0 flex-1 px-3 text-xs sm:px-4 sm:text-sm";

export const RECEIPT_CARD_CLASS = cn(
  "mt-4 divide-y divide-border-subtle",
  SHEET_WELL_CLASS,
  "px-3.5"
);

/**
 * Done, at a glance: whose money moved, with a check on it, and the one number
 * the order was about. What it took is context, in the card underneath.
 */
export const ReceiptHeader = ({
  amount,
  iconUrl,
  symbol,
  title
}: {
  amount: string;
  iconUrl: string | null;
  symbol: string;
  title: string;
}) => (
  <div className="flex flex-col items-center pt-2 text-center">
    <span aria-hidden className="relative">
      <StockLogo
        className={cn(
          "size-16 ring-1 ring-border-subtle",
          // A coin is round; a company's mark is a square.
          symbol.startsWith("$") ? "rounded-control" : "rounded-full"
        )}
        iconUrl={iconUrl}
        isEager
        name={symbol.replace(/^\$/, "")}
        pixels={64}
      />
      {/* The wrapper takes the badge's place and pop: `SuccessCheck` animates
          a transform of its own. */}
      <span className="money-badge-in absolute -right-1.5 -bottom-1.5 flex size-7 items-center justify-center rounded-full bg-success-500 text-white ring-[3px] ring-surface-float-modal">
        <SuccessCheck show />
      </span>
    </span>
    <p className="mt-4 font-semibold text-sm text-text-secondary">{title}</p>
    <p className="mt-1 max-w-full truncate font-bold text-3xl text-text-primary tabular-nums tracking-tight">
      {amount}{" "}
      <span className="font-semibold text-lg text-text-secondary">
        {symbol}
      </span>
    </p>
  </div>
);

/** A supporting number under the result. */
export const DetailRow = ({
  amount,
  label,
  symbol
}: {
  amount: ReactNode;
  label: string;
  symbol?: string;
}) => (
  <div className="flex items-baseline justify-between gap-3 py-2">
    <dt className={LABEL_CLASS}>{label}</dt>
    <dd className="min-w-0 text-right font-medium text-sm text-text-primary tabular-nums">
      {amount}
      {symbol ? (
        <span className="ml-1 font-normal text-text-secondary">{symbol}</span>
      ) : null}
    </dd>
  </div>
);
