import { useState } from "react";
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
import LoanSafety, {
  LoanStateLabel
} from "@/components/Shared/TokenizedStock/Loan/LoanSafety";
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
  SheetDisclaimer,
  USDC_ICON_URL
} from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import RangeSlider from "@/components/Shared/UI/RangeSlider";
import { hapticSelection } from "@/helpers/haptics";
import { formatStockPriceStart } from "@/helpers/intl/formatStockDateTime";
import { assertBorrowStillSafe } from "@/helpers/stockLoan/guard";
import {
  borrowPowerUsd,
  loanCushion,
  loanHealth,
  loanRiskPremium,
  safeBorrowLimit
} from "@/helpers/stockLoan/loanMath";
import type {
  StockLoanMarket,
  StockLoanStock
} from "@/helpers/stockLoan/market";
import {
  STOCK_UNIT_DECIMALS,
  stockUnitsToNumber,
  USDC_UNIT_DECIMALS,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import {
  buildBorrowStep,
  buildCollateralSteps
} from "@/helpers/stockLoan/transactions";
import {
  buildStockIconUrl,
  formatStockSymbol
} from "@/helpers/tokenizedStocks";
import { nextStockPriceStart } from "@/helpers/usMarketStatus";
import { useLocale } from "@/hooks/useLocale";
import type { GuardedStep } from "@/hooks/useSignedSteps";
import { formatTranslation } from "@/i18n/formatTranslation";

/** Whole dollars once the limit is large enough for cents not to matter. */
const WHOLE_DOLLAR_LIMIT = 20;

interface LoanBorrowFormProps extends LoanFormProps {
  /** Every stock in the wallet that could back a first loan, the best first. */
  choices: readonly LoanChoice[];
  market: StockLoanMarket;
  onChoose: (contractAddress: string) => void;
  /** The one to put up with this loan, when Aave takes it. */
  stock: StockLoanStock | null;
  /** Units of it still in the wallet. */
  walletUnits: bigint;
}

/**
 * Borrowing USDC. A first loan picks its collateral here too, so one screen
 * answers "how much can I get"; once a loan is open, collateral has its own tab
 * and this one only asks for the amount.
 */
const LoanBorrowForm = ({
  address,
  choices,
  isGasMissing,
  isPreparing,
  market,
  onChoose,
  onRun,
  position,
  stock,
  walletUnits
}: LoanBorrowFormProps) => {
  const { locale, t } = useLocale();
  const format = useLoanFormat();
  const addableUnits =
    stock?.isSuppliable && position.debt === 0n
      ? minUnits(walletUnits, toUnits(stock.capLeft, STOCK_UNIT_DECIMALS))
      : 0n;
  const [addInput, setAddInput] = useState(() =>
    formatUnits(addableUnits, STOCK_UNIT_DECIMALS)
  );
  const [borrowInput, setBorrowInput] = useState("");
  const [priceStart] = useState(() => nextStockPriceStart());

  const addUnits =
    addableUnits > 0n ? parseAmountUnits(addInput, STOCK_UNIT_DECIMALS) : 0n;
  const collateral = collateralAfter(
    position,
    market,
    stock?.contractAddress ?? null,
    stockUnitsToNumber(addUnits)
  );
  const debt = usdcUnitsToNumber(position.debt);
  const exactLimit = safeBorrowLimit({
    availableUsdc: market.isBorrowable ? market.availableUsdc : 0,
    collateral,
    debt
  });
  const isWholeDollars = exactLimit >= WHOLE_DOLLAR_LIMIT;
  const limit = isWholeDollars ? Math.floor(exactLimit) : exactLimit;
  const borrowUnits = parseAmountUnits(borrowInput, USDC_UNIT_DECIMALS);
  const borrow = usdcUnitsToNumber(borrowUnits);
  const debtAfter = debt + borrow;
  const health =
    borrow > 0 ? loanHealth(borrowPowerUsd(collateral), debtAfter) : null;
  const isOverWallet = addUnits > addableUnits;
  const isOverLimit = borrow > limit;
  const symbol = stock ? formatStockSymbol(stock.symbol) : "";
  const rate = market.borrowApy * (1 + loanRiskPremium(collateral, debtAfter));
  const penalty = Math.max(
    0,
    ...collateral.map(
      (item) => market.stocks[item.contractAddress]?.maxPenalty ?? 0
    )
  );
  const canSubmit =
    borrow > 0 &&
    !isOverLimit &&
    !isOverWallet &&
    !isGasMissing &&
    collateral.length > 0;
  const amountLabel = format.amount(borrow);

  const handleSubmit = () =>
    onRun(
      async () => {
        const steps: GuardedStep[] =
          stock && addUnits > 0n
            ? await buildCollateralSteps({
                amount: addUnits,
                owner: address,
                reserveId: stock.reserveId,
                token: stock.contractAddress as `0x${string}`
              })
            : [];

        return [
          ...steps,
          {
            ...buildBorrowStep(address, borrowUnits, position.debt),
            guard: () => assertBorrowStillSafe(address, borrow)
          }
        ];
      },
      (hash) => ({
        details: [
          {
            label: t("stockLoan.collateral"),
            value: collateral
              .map((item) => `${format.amount(item.amount, 4)} ${item.symbol}`)
              .join(", ")
          },
          {
            label: t("stockLoan.safety"),
            value: <LoanStateLabel cushion={loanCushion(health)} />
          },
          { label: t("stockLoan.yearlyInterest"), value: format.rate(rate) }
        ],
        hash,
        result: {
          amount: amountLabel,
          iconUrl: USDC_ICON_URL,
          symbol: "USDC"
        },
        title: t("stockLoan.receivedTitle")
      })
    );

  return (
    <>
      {addableUnits > 0n ? (
        <QuickAmounts
          ariaLabel={t("stockLoan.collateral")}
          onSelect={(value) => {
            hapticSelection();
            setAddInput(value);
          }}
          options={[
            ...QUICK_AMOUNT_PERCENTS.map((percent) => ({
              label: format.share(percent),
              value: shareOfUnits(addableUnits, percent, STOCK_UNIT_DECIMALS)
            })),
            {
              label: t("tokenizedStock.trade.maxButton"),
              value: formatUnits(addableUnits, STOCK_UNIT_DECIMALS)
            }
          ]}
          value={addInput}
        />
      ) : null}

      <div className="space-y-2">
        {addableUnits > 0n ? (
          <div className={AMOUNT_WELL_CLASS}>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-text-secondary">
                {t("stockLoan.collateral")}
              </span>
              <span className="min-w-0 truncate text-text-tertiary tabular-nums">
                {formatTranslation(t("tokenizedStock.trade.balanceLabel"), {
                  symbol,
                  value: format.amount(stockUnitsToNumber(walletUnits), 6)
                })}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <AmountInput
                ariaLabel={t("stockLoan.collateral")}
                onChange={(value) =>
                  setAddInput(sanitizeAmountInput(value, STOCK_UNIT_DECIMALS))
                }
                value={addInput}
              />
              {choices.length > 1 ? (
                <LoanStockSelect
                  choices={choices}
                  chosen={stock?.contractAddress ?? null}
                  onChoose={onChoose}
                />
              ) : (
                <AssetChip
                  iconUrl={stock ? buildStockIconUrl(stock.symbol) : null}
                  symbol={symbol}
                />
              )}
            </div>
          </div>
        ) : null}

        <div className={AMOUNT_WELL_CLASS}>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-text-secondary">
              {t("tokenizedStock.trade.youReceive")}
            </span>
            <span className="min-w-0 truncate text-text-tertiary tabular-nums">
              {formatTranslation(t("stockLoan.upTo"), {
                value: `${format.amount(limit)} USDC`
              })}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <AmountInput
              ariaLabel={t("tokenizedStock.trade.youReceive")}
              onChange={(value) =>
                setBorrowInput(sanitizeAmountInput(value, 2))
              }
              value={borrowInput}
            />
            <AssetChip iconUrl={USDC_ICON_URL} symbol="USDC" />
          </div>
          <RangeSlider
            className="mt-3 mb-1"
            disabled={!(limit > 0)}
            max={Math.max(limit, isWholeDollars ? 1 : 0.01)}
            onValueChange={([value]) =>
              setBorrowInput(value > 0 ? String(value) : "")
            }
            step={isWholeDollars ? 1 : 0.01}
            value={[Math.min(borrow, limit)]}
          />
        </div>
      </div>

      <LoanSafety collateral={collateral} health={health} />

      <div>
        <SheetDetailRow label={t("stockLoan.yearlyInterestVariable")}>
          <span className="font-medium text-text-primary tabular-nums">
            {format.rate(rate)}
          </span>
        </SheetDetailRow>
        <SheetDetailRow label={t("stockLoan.penalty")}>
          <span className="font-medium text-text-primary tabular-nums">
            {formatTranslation(t("stockLoan.upTo"), {
              value: format.rate(penalty * 100)
            })}
          </span>
        </SheetDetailRow>
      </div>

      {priceStart ? (
        <TradeNotice tone="warning">
          {formatTranslation(t("stockLoan.priceFrozen"), {
            time: formatStockPriceStart(priceStart, locale)
          })}
        </TradeNotice>
      ) : null}
      {isOverLimit ? (
        <TradeNotice>
          {formatTranslation(t("stockLoan.overLimit"), {
            value: format.amount(limit)
          })}
        </TradeNotice>
      ) : null}
      {isOverWallet ? (
        <TradeNotice>
          {formatTranslation(t("tokenizedStock.trade.insufficientToken"), {
            symbol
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
        disabled={!canSubmit}
        loading={isPreparing}
        onClick={handleSubmit}
        size="lg"
      >
        {borrow > 0
          ? formatTranslation(t("stockLoan.getUsdc"), { amount: amountLabel })
          : t("stockLoan.getUsdcIdle")}
      </Button>

      <SheetDisclaimer lead={t("stockLoan.powered")} />
    </>
  );
};

export default LoanBorrowForm;
