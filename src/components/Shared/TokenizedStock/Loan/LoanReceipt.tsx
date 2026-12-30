import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import type { Hex } from "viem";
import {
  DetailRow,
  RECEIPT_ACTION_CLASS,
  RECEIPT_CARD_CLASS,
  ReceiptHeader
} from "@/components/Shared/TokenizedStock/Trade/SheetReceiptParts";
import Button from "@/components/Shared/UI/Button";
import getTransactionExplorerUrl from "@/helpers/getTransactionExplorerUrl";
import { BASE_CHAIN_ID } from "@/helpers/tokenizedStockTrade/chain";
import { useLocale } from "@/hooks/useLocale";

export interface LoanReceiptData {
  details: { label: string; value: ReactNode }[];
  hash: Hex | null;
  /** The stock just put up, when borrowing against it is what comes next. */
  nextStock?: string;
  result: { amount: string; iconUrl: string; symbol: string };
  title: string;
}

/**
 * The last screen of a loan step. The trade receipt offers to share; a debt is
 * nobody else's business, so this one only closes.
 */
const LoanReceipt = ({
  onBorrow,
  onClose,
  receipt
}: {
  /** Goes on to the amount, in the same sheet. */
  onBorrow: () => void;
  onClose: () => void;
  receipt: LoanReceiptData;
}) => {
  const { t } = useLocale();
  const explorerUrl = receipt.hash
    ? getTransactionExplorerUrl(receipt.hash, BASE_CHAIN_ID)
    : null;

  return (
    <div className="p-4 sm:p-5">
      <ReceiptHeader {...receipt.result} title={receipt.title} />
      <dl className={RECEIPT_CARD_CLASS}>
        {receipt.details.map((detail) => (
          <DetailRow
            amount={detail.value}
            key={detail.label}
            label={detail.label}
          />
        ))}
      </dl>
      <div className="mt-4 flex gap-2.5">
        <Button
          className={RECEIPT_ACTION_CLASS}
          disabled={!explorerUrl}
          icon={<ArrowTopRightOnSquareIcon className="size-icon-sm" />}
          onClick={() => {
            if (explorerUrl) {
              window.open(explorerUrl, "_blank", "noopener,noreferrer");
            }
          }}
          outline
          size="lg"
        >
          {t("tokenizedStock.trade.viewTransaction")}
        </Button>
        <Button
          className={RECEIPT_ACTION_CLASS}
          onClick={receipt.nextStock ? onBorrow : onClose}
          size="lg"
        >
          {t(receipt.nextStock ? "stockLoan.borrowTab" : "stockLoan.done")}
        </Button>
      </div>
    </div>
  );
};

export default LoanReceipt;
