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
import {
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
  SheetTabs,
  USDC_ICON_URL
} from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import { hapticSelection } from "@/helpers/haptics";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import {
  USDC_UNIT_DECIMALS,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import {
  buildLendSteps,
  buildUnlendStep
} from "@/helpers/stockLoan/transactions";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

type LendTab = "lend" | "unlend";

interface StockLendFormProps extends LoanFormProps {
  market: StockLoanMarket;
}

/** Lending USDC to the people who borrow against their stocks. */
const StockLendForm = ({
  address,
  isGasMissing,
  isPreparing,
  market,
  onRun,
  position
}: StockLendFormProps) => {
  const { t } = useLocale();
  const format = useLoanFormat();
  const { lent, usdcBalance } = position;
  const [tab, setTab] = useState<LendTab>("lend");
  const [amount, setAmount] = useState("");
  const isLending = tab === "lend";
  const poolUnits = toUnits(market.availableUsdc, USDC_UNIT_DECIMALS);
  const balance = isLending ? usdcBalance : lent;
  const maxUnits = isLending
    ? minUnits(usdcBalance, toUnits(market.lendRoomUsdc, USDC_UNIT_DECIMALS))
    : minUnits(lent, poolUnits);
  const units = parseAmountUnits(amount, USDC_UNIT_DECIMALS);
  const isTooMuch = units > maxUnits;
  const isEverything = !isLending && units >= lent;
  const amountLabel = format.amount(usdcUnitsToNumber(units));
  const label = t(isLending ? "stockLoan.youDeposit" : "stockLoan.youWithdraw");
  const isOpen = isLending ? market.isLendable && market.isRegionAllowed : true;

  const handleTab = (next: LendTab) => {
    hapticSelection();
    setTab(next);
    setAmount("");
  };

  return (
    <>
      {lent > 0n ? (
        <SheetTabs
          active={tab}
          legend={t("stockLoan.lendOffer")}
          onChange={handleTab}
          options={[
            { key: "lend", label: t("stockLoan.lendTab") },
            { key: "unlend", label: t("stockLoan.unlendTab") }
          ]}
        />
      ) : null}
      <QuickAmounts
        ariaLabel={t("tokenizedStock.trade.quickAmountsAria")}
        disabled={!(maxUnits > 0n)}
        onSelect={(value) => {
          hapticSelection();
          setAmount(value);
        }}
        options={[
          ...QUICK_AMOUNT_PERCENTS.map((percent) => ({
            label: format.share(percent),
            value: shareOfUnits(maxUnits, percent, USDC_UNIT_DECIMALS)
          })),
          {
            label: t("tokenizedStock.trade.maxButton"),
            value: shareOfUnits(maxUnits, 100, USDC_UNIT_DECIMALS)
          }
        ]}
        value={amount}
      />
      <div className={AMOUNT_WELL_CLASS}>
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-text-secondary">{label}</span>
          <span className="min-w-0 truncate text-text-tertiary tabular-nums">
            {formatTranslation(t("tokenizedStock.trade.balanceLabel"), {
              symbol: "USDC",
              value: format.amount(usdcUnitsToNumber(balance))
            })}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <AmountInput
            ariaLabel={label}
            onChange={(value) =>
              setAmount(sanitizeAmountInput(value, USDC_UNIT_DECIMALS))
            }
            value={amount}
          />
          <AssetChip iconUrl={USDC_ICON_URL} symbol="USDC" />
        </div>
      </div>
      <div>
        <SheetDetailRow label={t("stockLoan.yearlyYield")}>
          <span className="font-medium text-text-primary tabular-nums">
            {format.rate(market.supplyApy)}
          </span>
        </SheetDetailRow>
        <SheetDetailRow label={t("stockLoan.freeInPool")}>
          <span className="font-medium text-text-primary tabular-nums">
            {`${format.amount(market.availableUsdc, 0)} USDC`}
          </span>
        </SheetDetailRow>
      </div>
      <TradeNotice tone="info">{t("stockLoan.lendNote")}</TradeNotice>
      {isTooMuch ? (
        <TradeNotice>
          {formatTranslation(t("stockLoan.upTo"), {
            value: `${format.amount(usdcUnitsToNumber(maxUnits))} USDC`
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
        disabled={!(units > 0n) || isTooMuch || isGasMissing || !isOpen}
        loading={isPreparing}
        onClick={() =>
          onRun(
            async () =>
              isLending
                ? buildLendSteps(address, units, lent)
                : [buildUnlendStep(address, isEverything ? null : units, lent)],
            (hash) => ({
              details: isLending
                ? [
                    {
                      label: t("stockLoan.yearlyYield"),
                      value: format.rate(market.supplyApy)
                    }
                  ]
                : [],
              hash,
              result: {
                amount: amountLabel,
                iconUrl: USDC_ICON_URL,
                symbol: "USDC"
              },
              title: t(
                isLending ? "stockLoan.lendDone" : "stockLoan.unlendDone"
              )
            })
          )
        }
        size="lg"
      >
        {units > 0n
          ? formatTranslation(
              t(isLending ? "stockLoan.lendAmount" : "stockLoan.unlendAmount"),
              { amount: amountLabel }
            )
          : t(isLending ? "stockLoan.stepLend" : "stockLoan.stepUnlend")}
      </Button>
      <SheetDisclaimer lead={t("stockLoan.lendPowered")} />
    </>
  );
};

export default StockLendForm;
