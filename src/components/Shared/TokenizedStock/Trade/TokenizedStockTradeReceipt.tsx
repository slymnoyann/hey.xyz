import {
  ArrowTopRightOnSquareIcon,
  ArrowUpOnSquareIcon,
  BanknotesIcon,
  ChevronRightIcon
} from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import ShareImage from "@/components/Shared/ShareImage/ShareImage";
import Button from "@/components/Shared/UI/Button";
import { ETHEREUM_COLOR, USDC_COLOR } from "@/data/bridgeNetworkColors";
import cn from "@/helpers/cn";
import getTransactionExplorerUrl from "@/helpers/getTransactionExplorerUrl";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockUnitPrice } from "@/helpers/intl/formatStockCurrency";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";
import { MIN_LOAN_USDC } from "@/helpers/stockLoan/offers";
import { BASE_CHAIN_ID } from "@/helpers/tokenizedStockTrade/chain";
import {
  buildStockTradeShareText,
  type StockTradeReceipt
} from "@/helpers/tokenizedStockTrade/tradeReceipt";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  DetailRow,
  RECEIPT_ACTION_CLASS,
  RECEIPT_CARD_CLASS,
  ReceiptHeader
} from "./SheetReceiptParts";

interface TokenizedStockTradeReceiptProps {
  cashIconUrl: string;
  iconUrl?: string | null;
  /** Most USDC the shares just bought could be borrowed against; 0 for none. */
  loanUsd: number;
  /** The company. */
  name: string;
  /** Leaves for the loan sheet, with these shares picked. */
  onBorrow: () => void;
  /** Closes the trade modal, which has to go before the composer opens. */
  onClose: () => void;
  receipt: StockTradeReceipt;
}

/**
 * How much of a leg to show. Six decimals covers a share whose price is small
 * enough that a few dollars buys a fraction of one.
 */
const AMOUNT_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 6 };

const CASH_COLORS: Record<StockTradeReceipt["cashAsset"], string> = {
  eth: ETHEREUM_COLOR,
  usdc: USDC_COLOR
};

/** The order as a picture. English, like all that Hey shares. */
const drawStockTradeCard = async ({
  cashIconUrl,
  name,
  receipt
}: {
  cashIconUrl: string;
  name: string;
  receipt: StockTradeReceipt;
}): Promise<Blob> => {
  const [{ renderMoneyShareCard }, { stockBrandColor }] = await Promise.all([
    import("@/helpers/moneyShareCard"),
    import("@/helpers/tokenizedStockTrade/brandDonutColors")
  ]);
  const bareSymbol = receipt.symbol.replace(/^\$/, "");
  const isBuy = receipt.side === "buy";
  const amount = (value: number, isCash: boolean) =>
    formatLocaleNumber(
      value,
      isCash && receipt.cashAsset === "usdc"
        ? { maximumFractionDigits: 2 }
        : { maximumSignificantDigits: 4 },
      "en"
    );
  const cash = {
    amount: `${amount(receipt.cashAmount, true)} ${receipt.cashSymbol}`,
    caption: isBuy ? "Paid" : "Received",
    color: CASH_COLORS[receipt.cashAsset],
    logo: cashIconUrl,
    name: receipt.cashSymbol
  };
  const stock = {
    amount: `${amount(receipt.tokenAmount, false)} ${receipt.symbol}`,
    caption: name,
    color: stockBrandColor(bareSymbol, true) ?? "gray",
    // Served by us: the catalog's own host does not let a canvas read it.
    logo: `/stock-logo/${bareSymbol}.png`,
    name
  };

  return renderMoneyShareCard({
    from: isBuy ? cash : stock,
    headline: isBuy ? "Bought" : "Sold",
    link: "hey.xyz/stock",
    note:
      receipt.unitPriceUsd === null
        ? "Stocks on Base"
        : `${formatStockUnitPrice(receipt.unitPriceUsd, "en")} a share`,
    to: isBuy ? stock : cash
  });
};

/**
 * What the user sees the moment an order fills.
 *
 * It replaces the confirmation toast rather than joining it: the toast said the
 * trade worked and then took the hash with it, and this keeps the two things a
 * filled order is actually good for — the explorer receipt, and something worth
 * saying.
 */
const TokenizedStockTradeReceipt = ({
  cashIconUrl,
  iconUrl,
  loanUsd,
  name,
  onBorrow,
  onClose,
  receipt
}: TokenizedStockTradeReceiptProps) => {
  const { locale, t } = useLocale();
  // As it stood when the order filled: a row that came or went later would move
  // the buttons under the reader's thumb.
  const [offerUsd] = useState(loanUsd >= MIN_LOAN_USDC ? loanUsd : null);
  const [isSharing, setIsSharing] = useState(false);
  const isBuy = receipt.side === "buy";
  const explorerUrl = getTransactionExplorerUrl(receipt.hash, BASE_CHAIN_ID);
  const unitPrice =
    receipt.unitPriceUsd === null
      ? null
      : formatStockUnitPrice(receipt.unitPriceUsd, locale);

  /**
   * The user pays with cash on a buy and with the token on a sell, so both rows
   * swap places with the side rather than the markup being written twice.
   */
  const resultAmount = formatLocaleNumber(
    isBuy ? receipt.tokenAmount : receipt.cashAmount,
    AMOUNT_FORMAT,
    locale
  );
  const resultSymbol = isBuy ? receipt.symbol : receipt.cashSymbol;
  const paidAmount = formatLocaleNumber(
    isBuy ? receipt.cashAmount : receipt.tokenAmount,
    AMOUNT_FORMAT,
    locale
  );
  const paidSymbol = isBuy ? receipt.cashSymbol : receipt.symbol;

  const handleViewTransaction = () => {
    if (!explorerUrl) {
      return;
    }

    window.open(explorerUrl, "_blank", "noopener,noreferrer");
  };

  const render = useCallback(
    () => drawStockTradeCard({ cashIconUrl, name, receipt }),
    [cashIconUrl, name, receipt]
  );

  // In the same sheet: what was just bought, as a picture and with its words.
  if (isSharing) {
    return (
      <div className="motion-fade-in">
        <ShareImage
          aspectClassName="aspect-video"
          fileName={`hey-${isBuy ? "bought" : "sold"}-${receipt.symbol.replace(/^\$/, "")}.png`}
          onClose={onClose}
          postText={buildStockTradeShareText(receipt)}
          render={render}
        />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5">
      <ReceiptHeader
        amount={resultAmount}
        iconUrl={isBuy ? (iconUrl ?? null) : cashIconUrl}
        symbol={resultSymbol}
        title={t("tokenizedStock.trade.receiptTitle")}
      />

      <dl className={RECEIPT_CARD_CLASS}>
        <DetailRow
          amount={paidAmount}
          label={t("tokenizedStock.trade.youPay")}
          symbol={paidSymbol}
        />
        {unitPrice === null ? null : (
          <DetailRow
            amount={unitPrice}
            label={t("tokenizedStock.trade.unitPriceLabel")}
          />
        )}
      </dl>

      {offerUsd === null ? null : (
        <button
          className={cn(
            "mt-2.5 flex min-h-14 w-full items-center gap-3 rounded-well border border-border-default px-3.5 py-2 text-left transition-colors duration-150 ease-standard hover:bg-surface-hover",
            FOCUS_RING_CLASS
          )}
          onClick={onBorrow}
          type="button"
        >
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: USDC_COLOR }}
          >
            <BanknotesIcon className="size-icon-md" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-sm text-text-primary">
              {t("stockLoan.offer")}
            </span>
            <span className="block text-text-secondary text-xs tabular-nums">
              {formatTranslation(t("stockLoan.upTo"), {
                value: `${formatLoanLimit(offerUsd, locale)} USDC`
              })}
            </span>
          </span>
          <ChevronRightIcon
            aria-hidden
            className="size-icon-sm shrink-0 text-text-tertiary"
          />
        </button>
      )}

      <div className="mt-4 flex gap-2.5">
        <Button
          className={RECEIPT_ACTION_CLASS}
          disabled={explorerUrl === null}
          icon={<ArrowTopRightOnSquareIcon className="size-icon-sm" />}
          onClick={handleViewTransaction}
          outline
          size="lg"
        >
          {t("tokenizedStock.trade.viewTransaction")}
        </Button>
        <Button
          className={RECEIPT_ACTION_CLASS}
          icon={<ArrowUpOnSquareIcon className="size-icon-sm" />}
          onClick={() => setIsSharing(true)}
          size="lg"
        >
          {t("tokenizedStock.trade.shareTrade")}
        </Button>
      </div>
    </div>
  );
};

export default TokenizedStockTradeReceipt;
