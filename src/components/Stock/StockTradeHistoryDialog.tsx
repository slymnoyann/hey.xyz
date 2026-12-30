import {
  ArrowDownTrayIcon,
  ArrowTopRightOnSquareIcon
} from "@heroicons/react/24/outline";
import { useMemo } from "react";
import { toast } from "sonner";
import Button, { buttonVariants } from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import { formatSignedPercent } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import { useStockPnlBooks } from "@/components/Stock/StockPnl";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { SHEET_WELL_CLASS } from "@/helpers/surfaceLayers";
import {
  stockHoldingShareCount,
  stockHoldingValueUsd
} from "@/helpers/tokenizedStockTrade/holdings";
import { buildPortfolioPositionsCsv } from "@/helpers/tokenizedStockTrade/portfolioHistory";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { buildStockPositionPnl } from "@/helpers/tokenizedStockTrade/stockPnl";
import { useLocale } from "@/hooks/useLocale";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";
import { formatTranslation } from "@/i18n/formatTranslation";

interface StockTradeHistoryDialogProps {
  holdings: StockHoldingRow[];
  onClose: () => void;
  open: boolean;
  owner?: string | null;
}

/** Every position with its average cost, to look over or take away as a file. */
const StockTradeHistoryDialog = ({
  holdings,
  onClose,
  open,
  owner
}: StockTradeHistoryDialogProps) => {
  const { locale, t } = useLocale();
  const books = useStockPnlBooks();
  const money = (value: number) =>
    formatStockCurrency(value, locale, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    });

  const positions = useMemo(
    () =>
      holdings
        .filter((row) => row.balance > 0n)
        .toSorted(
          (left, right) =>
            (stockHoldingValueUsd(right, right.price) ?? -1) -
            (stockHoldingValueUsd(left, left.price) ?? -1)
        ),
    [holdings]
  );

  const handleDownloadCsv = () => {
    try {
      const csv = buildPortfolioPositionsCsv(positions, books);
      const blob = new Blob([`\uFEFF${csv}`], {
        type: "text/csv;charset=utf-8;"
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `hey-stock-portfolio-${dateStr}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(t("stock.browse.csvExported"));
    } catch {
      toast.error(t("common.errors.somethingWentWrong"));
    }
  };

  return (
    <Modal
      onClose={onClose}
      show={open}
      size="sm"
      title={t("stock.browse.ledgerTitle")}
    >
      <div className="p-4 sm:p-5">
        <ul
          className={cn(
            SHEET_WELL_CLASS,
            "max-h-96 list-none divide-y divide-border-subtle overflow-y-auto overscroll-contain rounded-control border border-border-subtle"
          )}
        >
          {positions.map((row) => {
            const valueUsd = stockHoldingValueUsd(row, row.price);
            const book = books?.[row.token.contractAddress.toLowerCase()];
            const pnl = book ? buildStockPositionPnl(row, book) : null;
            const netPnl =
              pnl && (pnl.unrealizedUsd !== null || pnl.realizedUsd !== 0)
                ? (pnl.unrealizedUsd ?? 0) + pnl.realizedUsd
                : null;

            return (
              <li
                className="flex items-center gap-3 px-3.25 py-2.5 text-sm tabular-nums"
                key={row.token.contractAddress}
              >
                <StockLogo
                  className="size-9 rounded-well ring-1 ring-border-subtle"
                  iconUrl={row.token.iconUrl}
                  isEager
                  name={row.token.name}
                  pixels={36}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-text-primary">
                    {spokenCompanyName(row.token.name)}
                  </span>
                  <span className="mt-0.5 block truncate text-text-secondary text-xs">
                    <span className="stock-amount">
                      {formatTranslation(t("stock.browse.amount"), {
                        amount: formatLocaleNumber(
                          stockHoldingShareCount(row, row.multiplier),
                          { maximumFractionDigits: 4 },
                          locale
                        )
                      })}
                    </span>
                    {pnl?.averageCostUsd == null
                      ? null
                      : ` · ${t("stock.browse.avgCostShort")} ${money(pnl.averageCostUsd)}`}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="stock-amount block font-semibold text-text-primary">
                    {valueUsd === null ? "—" : money(valueUsd)}
                  </span>
                  {netPnl === null ? null : (
                    <span
                      className={cn(
                        "mt-0.5 block font-medium text-xs",
                        netPnl > 0
                          ? "text-success-text"
                          : netPnl < 0
                            ? "text-danger-text"
                            : "text-text-secondary"
                      )}
                    >
                      <span className="stock-amount">
                        {`${netPnl > 0 ? "+" : netPnl < 0 ? "−" : ""}${money(Math.abs(netPnl))}`}
                      </span>
                      {pnl?.unrealizedPercent == null
                        ? null
                        : ` (${formatSignedPercent(pnl.unrealizedPercent, locale)})`}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex gap-2">
          {owner ? (
            <a
              className={cn(
                buttonVariants({ outline: true, size: "lg" }),
                "min-w-0 flex-1 gap-1.5",
                FOCUS_RING_CLASS
              )}
              href={`https://basescan.org/address/${owner}#tokentxns`}
              rel="noopener noreferrer"
              target="_blank"
            >
              <ArrowTopRightOnSquareIcon
                aria-hidden
                className="size-icon-sm shrink-0"
              />
              BaseScan
            </a>
          ) : null}
          <Button
            className="min-w-0 flex-1"
            disabled={positions.length === 0}
            icon={<ArrowDownTrayIcon aria-hidden className="size-icon-sm" />}
            onClick={handleDownloadCsv}
            size="lg"
          >
            {t("stock.browse.exportCsv")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default StockTradeHistoryDialog;
