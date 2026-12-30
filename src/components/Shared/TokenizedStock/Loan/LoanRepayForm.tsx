import { useState } from "react";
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
import {
  type LoanFormProps,
  minUnits,
  namedCollateral,
  parseAmountUnits,
  shareOfUnits
} from "@/components/Shared/TokenizedStock/Loan/loanForm";
import useLoanFormat from "@/components/Shared/TokenizedStock/Loan/useLoanFormat";
import {
  AssetChip,
  FundingLink,
  SheetDisclaimer,
  USDC_ICON_URL
} from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import Toggle from "@/components/Shared/UI/Toggle";
import { hapticSelection } from "@/helpers/haptics";
import { loanHealth } from "@/helpers/stockLoan/loanMath";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import {
  loanPowerUsd,
  USDC_UNIT_DECIMALS,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import {
  buildRepaySteps,
  buildWithdrawStep,
  payoffBalance
} from "@/helpers/stockLoan/transactions";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

const ALL = "all";

interface LoanRepayFormProps extends LoanFormProps {
  /** Null while Aave's terms are out of reach; paying back still works. */
  market: StockLoanMarket | null;
  presetAmount: string | null;
}

/** Paying the loan back, in part or whole, with the shares coming along. */
const LoanRepayForm = ({
  address,
  isGasMissing,
  isPreparing,
  market,
  onRun,
  position,
  presetAmount
}: LoanRepayFormProps) => {
  const { t } = useLocale();
  const format = useLoanFormat();
  const { debt, usdcBalance } = position;
  const canPayOff = usdcBalance >= payoffBalance(debt);
  /** `ALL` rather than a figure: interest keeps moving the exact debt. */
  const [amount, setAmount] = useState(
    () =>
      presetAmount ??
      (canPayOff
        ? ALL
        : shareOfUnits(minUnits(usdcBalance, debt), 100, USDC_UNIT_DECIMALS))
  );
  const [takesBack, setTakesBack] = useState(true);

  const typedUnits =
    amount === ALL ? debt : parseAmountUnits(amount, USDC_UNIT_DECIMALS);
  const isPayoff = amount === ALL || typedUnits >= debt;
  const payUnits = isPayoff ? debt : typedUnits;
  const pay = usdcUnitsToNumber(payUnits);
  const left = usdcUnitsToNumber(debt - payUnits);
  const isShort = isPayoff ? !canPayOff : payUnits > usdcBalance;
  const collateral = namedCollateral(position, market);
  const exits = Object.entries(position.collateral).map(
    ([token, { reserveId }]) => ({ amount: null, reserveId, token })
  );
  const payLabel = format.amount(Math.ceil(pay * 100) / 100);

  const handleSubmit = () =>
    onRun(
      async () => {
        const steps = await buildRepaySteps({
          amount: payUnits,
          debt,
          isPayoff,
          owner: address
        });

        return isPayoff && takesBack && exits.length > 0
          ? [...steps, buildWithdrawStep(address, exits, position.collateral)]
          : steps;
      },
      (hash) => ({
        details: [
          {
            label: t("stockLoan.loanLeft"),
            value: `${format.amount(left)} USDC`
          },
          ...(isPayoff && takesBack && collateral.length > 0
            ? [
                {
                  label: t("stockLoan.returned"),
                  value: collateral
                    .map(
                      (item) =>
                        `${format.amount(item.amount, 4)} ${item.symbol}`
                    )
                    .join(", ")
                }
              ]
            : [])
        ],
        hash,
        result: {
          amount: payLabel,
          iconUrl: USDC_ICON_URL,
          symbol: "USDC"
        },
        title: t(isPayoff ? "stockLoan.repaidAll" : "stockLoan.repaid")
      })
    );

  return (
    <>
      <QuickAmounts
        ariaLabel={t("tokenizedStock.trade.quickAmountsAria")}
        onSelect={(value) => {
          hapticSelection();
          setAmount(value);
        }}
        options={[
          ...QUICK_AMOUNT_PERCENTS.map((percent) => ({
            label: format.share(percent),
            value: shareOfUnits(debt, percent, USDC_UNIT_DECIMALS)
          })),
          { label: t("tokenizedStock.trade.maxButton"), value: ALL }
        ]}
        value={amount}
      />

      <div className={AMOUNT_WELL_CLASS}>
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-text-secondary">{t("stockLoan.youPay")}</span>
          <span className="min-w-0 truncate text-text-tertiary tabular-nums">
            {formatTranslation(t("tokenizedStock.trade.balanceLabel"), {
              symbol: "USDC",
              value: format.amount(usdcUnitsToNumber(usdcBalance))
            })}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <AmountInput
            ariaLabel={t("stockLoan.youPay")}
            onChange={(value) =>
              setAmount(sanitizeAmountInput(value, USDC_UNIT_DECIMALS))
            }
            value={
              amount === ALL ? (Math.ceil(pay * 100) / 100).toFixed(2) : amount
            }
          />
          <AssetChip iconUrl={USDC_ICON_URL} symbol="USDC" />
        </div>
      </div>

      {!isPayoff && payUnits > 0n && collateral.length > 0 ? (
        <LoanSafety
          collateral={collateral}
          health={loanHealth(loanPowerUsd(position), left)}
        />
      ) : null}

      <SheetDetailRow label={t("stockLoan.loanLeft")}>
        <span className="font-medium text-text-primary tabular-nums">
          {`${format.amount(left)} USDC`}
        </span>
      </SheetDetailRow>

      {isPayoff && exits.length > 0 ? (
        <div className="flex items-center justify-between gap-3 px-3.25">
          <span className="min-w-0">
            <span className="block font-medium text-sm text-text-primary">
              {t("stockLoan.takeBack")}
            </span>
            <span className="block text-text-secondary text-xs">
              {t("stockLoan.takeBackHint")}
            </span>
          </span>
          <Toggle
            ariaLabel={t("stockLoan.takeBack")}
            on={takesBack}
            setOn={setTakesBack}
          />
        </div>
      ) : null}

      {isShort ? (
        <TradeNotice>
          {formatTranslation(t("tokenizedStock.trade.insufficientToken"), {
            symbol: "USDC"
          })}{" "}
          <FundingLink />
        </TradeNotice>
      ) : null}
      {isGasMissing ? (
        <TradeNotice>
          {t("tokenizedStock.trade.insufficientGas")} <FundingLink needsEth />
        </TradeNotice>
      ) : null}

      <Button
        className="w-full"
        disabled={!(payUnits > 0n) || isShort || isGasMissing}
        loading={isPreparing}
        onClick={handleSubmit}
        size="lg"
      >
        {isPayoff
          ? t("stockLoan.payOff")
          : pay > 0
            ? formatTranslation(t("stockLoan.payAmount"), { amount: payLabel })
            : t("stockLoan.payIdle")}
      </Button>

      <SheetDisclaimer lead={t("stockLoan.powered")} />
    </>
  );
};

export default LoanRepayForm;
