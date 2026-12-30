import { ChevronLeftIcon } from "@heroicons/react/24/outline";
import { type ReactNode, useState } from "react";
import { formatUnits } from "viem";
import {
  AMOUNT_WELL_CLASS,
  AmountInput,
  QUICK_AMOUNT_PERCENTS,
  QuickAmounts,
  SheetDetailRow,
  sanitizeAmountInput,
  TradeNotice
} from "@/components/Shared/MoneySheet/AmountParts";
import LoanSafety from "@/components/Shared/TokenizedStock/Loan/LoanSafety";
import LoanStockSelect, {
  type LoanChoice
} from "@/components/Shared/TokenizedStock/Loan/LoanStockSelect";
import {
  collateralAfter,
  type LoanFormProps,
  minUnits,
  parseAmountUnits,
  shareOfUnits,
  toUnits
} from "@/components/Shared/TokenizedStock/Loan/loanForm";
import useLoanFormat from "@/components/Shared/TokenizedStock/Loan/useLoanFormat";
import {
  AssetChip,
  FundingLink,
  SheetDisclaimer
} from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";
import {
  borrowPowerUsd,
  loanHealth,
  removableAmount,
  safeBorrowLimit
} from "@/helpers/stockLoan/loanMath";
import type {
  StockLoanMarket,
  StockLoanStock
} from "@/helpers/stockLoan/market";
import { MIN_LOAN_USDC } from "@/helpers/stockLoan/offers";
import {
  loanPowerUsd,
  STOCK_UNIT_DECIMALS,
  stockUnitsToNumber,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import {
  buildCollateralSteps,
  buildWithdrawStep
} from "@/helpers/stockLoan/transactions";
import { SHEET_WELL_CLASS } from "@/helpers/surfaceLayers";
import {
  buildStockIconUrl,
  formatStockSymbol
} from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

interface Move {
  kind: "add" | "remove";
  /** Most units this move can take. */
  maxUnits: bigint;
  stock: StockLoanStock;
}

const ROW_CLASS = "flex w-full items-center gap-2.5 px-3 py-2.5 text-left";

/** One stock; the whole line is the button where there is something to do. */
const CollateralRow = ({
  action,
  hint,
  note,
  onSelect,
  symbol
}: {
  action: string | null;
  hint: ReactNode;
  note: string;
  onSelect: () => void;
  symbol: string;
}) => {
  const content = (
    <>
      <StockLogo
        className="size-9 rounded-well ring-1 ring-border-subtle"
        iconUrl={buildStockIconUrl(symbol)}
        isEager
        name={symbol.replace(/^\$/, "")}
        pixels={36}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-pretty text-sm text-text-secondary">
          <span className="font-semibold text-text-primary">{symbol}</span>
          {` · ${note}`}
        </span>
        <span className="block text-pretty text-text-secondary text-xs">
          {hint}
        </span>
      </span>
      {action ? (
        <span className="inline-flex h-8 min-w-13 shrink-0 items-center justify-center rounded-full border border-border-default bg-surface-raised px-3 font-semibold text-sm text-text-primary dark:border-border-strong">
          {action}
        </span>
      ) : null}
    </>
  );

  return (
    <li>
      {action ? (
        <button
          className={cn(
            ROW_CLASS,
            "rounded-well transition-colors duration-150 ease-standard hover:bg-surface-hover",
            FOCUS_RING_CLASS
          )}
          onClick={onSelect}
          type="button"
        >
          {content}
        </button>
      ) : (
        <div className={ROW_CLASS}>{content}</div>
      )}
    </li>
  );
};

interface LoanCollateralFormProps extends LoanFormProps {
  /** What the wallet could put up, the best first. */
  choices: readonly LoanChoice[];
  market: StockLoanMarket;
  /** The stock the opener is about, and the amount if that is worked out too. */
  start: { amount: string | null; contractAddress: string } | null;
  /** Wallet units by lowercase token address. */
  wallet: Record<string, bigint>;
}

/** What backs the loan, and what could: add and remove one stock at a time. */
const LoanCollateralForm = ({
  address,
  choices,
  isGasMissing,
  isPreparing,
  market,
  onRun,
  position,
  start,
  wallet
}: LoanCollateralFormProps) => {
  const { locale, t } = useLocale();
  const format = useLoanFormat();
  const debt = usdcUnitsToNumber(position.debt);
  const current = collateralAfter(position, market, null, 0);
  /** Where the tokens may not be offered, only an open loan can be topped up. */
  const canAdd = market.isRegionAllowed || debt > 0;
  const hasCollateral = Object.keys(position.collateral).length > 0;

  const addMove = (contractAddress: string): Move | null => {
    const stock = market.stocks[contractAddress];
    const units =
      canAdd && stock?.isSuppliable
        ? minUnits(
            wallet[contractAddress] ?? 0n,
            toUnits(stock.capLeft, STOCK_UNIT_DECIMALS)
          )
        : 0n;

    return stock && units > 0n ? { kind: "add", maxUnits: units, stock } : null;
  };

  const removeMove = (contractAddress: string): Move | null => {
    const stock = market.stocks[contractAddress];
    const held = position.collateral[contractAddress];

    if (!stock || !held || stock.isPaused) {
      return null;
    }

    const entry = current.find(
      (item) => item.contractAddress === contractAddress
    );
    const units =
      entry && debt > 0
        ? minUnits(
            held.amount,
            toUnits(removableAmount(current, debt, entry), STOCK_UNIT_DECIMALS)
          )
        : held.amount;

    return units > 0n ? { kind: "remove", maxUnits: units, stock } : null;
  };

  const [move, setMove] = useState<Move | null>(() => {
    if (start && (start.amount !== null || !hasCollateral)) {
      return addMove(start.contractAddress);
    }

    // With nothing put up there is nothing to manage: straight to the amount,
    // where the stock can still be changed.
    return !hasCollateral && choices.length > 0
      ? addMove(choices[0].stock.contractAddress)
      : null;
  });
  const [amount, setAmount] = useState(() => {
    if (!move) {
      return "";
    }

    return start?.amount &&
      parseAmountUnits(start.amount, STOCK_UNIT_DECIMALS) <= move.maxUnits
      ? start.amount
      : formatUnits(move.maxUnits, STOCK_UNIT_DECIMALS);
  });

  const openMove = (next: Move | null) => {
    hapticSelection();
    setMove(next);
    setAmount(next ? formatUnits(next.maxUnits, STOCK_UNIT_DECIMALS) : "");
  };

  if (move) {
    const { kind, maxUnits, stock } = move;
    const symbol = formatStockSymbol(stock.symbol);
    const units = parseAmountUnits(amount, STOCK_UNIT_DECIMALS);
    const count = stockUnitsToNumber(units);
    const held = position.collateral[stock.contractAddress]?.amount ?? 0n;
    const isEverything = kind === "remove" && units >= held;
    const isTooMuch = units > maxUnits;
    const after = collateralAfter(
      position,
      market,
      stock.contractAddress,
      kind === "add" ? count : -count
    );
    const amountLabel = format.amount(count, 4);
    /** Nothing is owed yet, so what matters is what this makes possible. */
    const isFirst = kind === "add" && debt === 0;
    const moveLabelKey =
      kind === "remove"
        ? "stockLoan.remove"
        : hasCollateral
          ? "stockLoan.add"
          : "stockLoan.collateral";
    const limitAfter = safeBorrowLimit({
      availableUsdc: market.isBorrowable ? market.availableUsdc : 0,
      collateral: after,
      debt
    });
    const powerAfter =
      kind === "add"
        ? loanPowerUsd(position) +
          borrowPowerUsd(after) -
          borrowPowerUsd(current)
        : borrowPowerUsd(after);

    return (
      <>
        {hasCollateral ? (
          <button
            className={cn(
              "-my-1.5 -ml-1 inline-flex min-h-11 items-center gap-1 rounded-full pr-3 pl-1 font-semibold text-sm text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary",
              FOCUS_RING_CLASS
            )}
            onClick={() => openMove(null)}
            type="button"
          >
            <ChevronLeftIcon aria-hidden className="size-icon-sm" />
            {t("lifi.back")}
          </button>
        ) : null}
        <QuickAmounts
          ariaLabel={t("tokenizedStock.trade.quickAmountsAria")}
          onSelect={(value) => {
            hapticSelection();
            setAmount(value);
          }}
          options={[
            ...QUICK_AMOUNT_PERCENTS.map((percent) => ({
              label: format.share(percent),
              value: shareOfUnits(maxUnits, percent, STOCK_UNIT_DECIMALS)
            })),
            {
              label: t("tokenizedStock.trade.maxButton"),
              value: formatUnits(maxUnits, STOCK_UNIT_DECIMALS)
            }
          ]}
          value={amount}
        />
        <div className={AMOUNT_WELL_CLASS}>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-text-secondary">{t(moveLabelKey)}</span>
            <span className="min-w-0 truncate text-text-tertiary tabular-nums">
              {formatTranslation(t("stockLoan.upTo"), {
                value: `${format.limit(stockUnitsToNumber(maxUnits))} ${symbol}`
              })}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <AmountInput
              ariaLabel={t(moveLabelKey)}
              onChange={(value) =>
                setAmount(sanitizeAmountInput(value, STOCK_UNIT_DECIMALS))
              }
              value={amount}
            />
            {isFirst && !hasCollateral && choices.length > 1 ? (
              <LoanStockSelect
                choices={choices}
                chosen={stock.contractAddress}
                onChoose={(contractAddress) =>
                  openMove(addMove(contractAddress))
                }
              />
            ) : (
              <AssetChip
                iconUrl={buildStockIconUrl(stock.symbol)}
                symbol={symbol}
              />
            )}
          </div>
        </div>
        {debt > 0 && after.length > 0 && !isTooMuch ? (
          <LoanSafety
            collateral={after}
            health={loanHealth(powerAfter, debt)}
          />
        ) : null}
        {isFirst ? (
          <SheetDetailRow label={t("stockLoan.cardFigure")}>
            <span className="font-medium text-text-primary tabular-nums">
              {`${format.amount(isTooMuch ? 0 : limitAfter)} USDC`}
            </span>
          </SheetDetailRow>
        ) : null}
        {isTooMuch ? (
          <TradeNotice>
            {formatTranslation(t("stockLoan.upTo"), {
              value: `${format.limit(stockUnitsToNumber(maxUnits))} ${symbol}`
            })}
          </TradeNotice>
        ) : null}
        {isGasMissing ? (
          <TradeNotice>
            {t("tokenizedStock.trade.insufficientGas")} <FundingLink needsEth />
          </TradeNotice>
        ) : null}
        <Button
          className="w-full"
          disabled={!(units > 0n) || isTooMuch || isGasMissing}
          loading={isPreparing}
          onClick={() =>
            onRun(
              async () =>
                kind === "add"
                  ? buildCollateralSteps({
                      amount: units,
                      owner: address,
                      reserveId: stock.reserveId,
                      token: stock.contractAddress as `0x${string}`
                    })
                  : [
                      buildWithdrawStep(
                        address,
                        [
                          {
                            amount: isEverything ? null : units,
                            reserveId: stock.reserveId,
                            token: stock.contractAddress
                          }
                        ],
                        position.collateral
                      )
                    ],
              (hash) => ({
                details:
                  debt > 0
                    ? [
                        {
                          label: t("stockLoan.loanLeft"),
                          value: `${format.amount(debt)} USDC`
                        }
                      ]
                    : isFirst && limitAfter > 0
                      ? [
                          {
                            label: t("stockLoan.cardFigure"),
                            value: `${format.amount(limitAfter)} USDC`
                          }
                        ]
                      : [],
                hash,
                // With the shares in place, borrowing is one amount away.
                nextStock:
                  isFirst && limitAfter >= MIN_LOAN_USDC
                    ? stock.contractAddress
                    : undefined,
                result: {
                  amount: amountLabel,
                  iconUrl: buildStockIconUrl(symbol),
                  symbol
                },
                title: t(
                  kind === "add"
                    ? "stockLoan.collateralAdded"
                    : "stockLoan.collateralRemoved"
                )
              })
            )
          }
          size="lg"
        >
          {formatTranslation(
            t(
              kind === "add" ? "stockLoan.addAmount" : "stockLoan.removeAmount"
            ),
            { amount: amountLabel, symbol }
          )}
        </Button>
        <SheetDisclaimer
          lead={
            isFirst
              ? `${t("stockLoan.collateralKept")} ${t("stockLoan.powered")}`
              : t("stockLoan.powered")
          }
        />
      </>
    );
  }

  const heldRows = Object.entries(position.collateral).flatMap(
    ([contractAddress, held]) => {
      const stock = market.stocks[contractAddress];

      return stock ? [{ contractAddress, held, stock }] : [];
    }
  );
  const addableRows = Object.values(market.stocks).filter(
    (stock) => canAdd && (wallet[stock.contractAddress] ?? 0n) > 0n
  );

  return (
    <>
      {debt > 0 && current.length > 0 ? (
        <LoanSafety collateral={current} health={position.health} />
      ) : null}
      {heldRows.length + addableRows.length > 0 ? (
        <ul
          className={cn(
            SHEET_WELL_CLASS,
            "mx-0 list-none divide-y divide-border-subtle p-0"
          )}
        >
          {heldRows.map(({ contractAddress, held, stock }) => {
            const next = removeMove(contractAddress);

            return (
              <CollateralRow
                action={next ? t("stockLoan.remove") : null}
                hint={
                  held.isCollateral
                    ? formatTranslation(t("stockLoan.removable"), {
                        amount: format.limit(
                          stockUnitsToNumber(next?.maxUnits ?? 0n)
                        )
                      })
                    : t("stockLoan.notCollateral")
                }
                key={`held-${contractAddress}`}
                note={formatTranslation(t("stockLoan.collateralNote"), {
                  amount: format.amount(stockUnitsToNumber(held.amount), 4)
                })}
                onSelect={() => openMove(next)}
                symbol={formatStockSymbol(stock.symbol)}
              />
            );
          })}
          {addableRows.map((stock) => {
            const next = addMove(stock.contractAddress);
            const limitUsd = choices.find(
              (choice) => choice.stock.contractAddress === stock.contractAddress
            )?.limitUsd;

            return (
              <CollateralRow
                action={next ? t("stockLoan.add") : null}
                hint={
                  next
                    ? debt > 0 || limitUsd === undefined
                      ? t("stockLoan.addHint")
                      : formatTranslation(t("stockLoan.upTo"), {
                          value: `${formatLoanLimit(limitUsd, locale)} USDC`
                        })
                    : t(
                        stock.isPaused
                          ? "stockLoan.lockedPaused"
                          : "stockLoan.lockedFull"
                      )
                }
                key={`wallet-${stock.contractAddress}`}
                note={formatTranslation(t("stockLoan.inWallet"), {
                  amount: format.amount(
                    stockUnitsToNumber(wallet[stock.contractAddress] ?? 0n),
                    4
                  )
                })}
                onSelect={() => openMove(next)}
                symbol={formatStockSymbol(stock.symbol)}
              />
            );
          })}
        </ul>
      ) : (
        <p className="px-1 py-3 text-sm text-text-secondary">
          {t("stockLoan.nothingToAdd")}
        </p>
      )}
      <SheetDisclaimer lead={t("stockLoan.collateralKept")} />
    </>
  );
};

export default LoanCollateralForm;
