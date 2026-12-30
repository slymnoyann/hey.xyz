import { type ReactNode, useState } from "react";
import type { Address } from "viem";
import { useAccount } from "wagmi";
import LoanBorrowForm from "@/components/Shared/TokenizedStock/Loan/LoanBorrowForm";
import LoanCollateralForm from "@/components/Shared/TokenizedStock/Loan/LoanCollateralForm";
import LoanNeedsStock from "@/components/Shared/TokenizedStock/Loan/LoanNeedsStock";
import LoanReceipt, {
  type LoanReceiptData
} from "@/components/Shared/TokenizedStock/Loan/LoanReceipt";
import LoanRepayForm from "@/components/Shared/TokenizedStock/Loan/LoanRepayForm";
import type { LoanChoice } from "@/components/Shared/TokenizedStock/Loan/LoanStockSelect";
import type { LoanFormProps } from "@/components/Shared/TokenizedStock/Loan/loanForm";
import StockLendForm from "@/components/Shared/TokenizedStock/Loan/StockLendForm";
import SheetProgress from "@/components/Shared/TokenizedStock/Trade/SheetProgress";
import TokenizedStockTradeSkeleton from "@/components/Shared/TokenizedStock/Trade/TokenizedStockTradeSkeleton";
import { SheetTabs } from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import { hapticSelection } from "@/helpers/haptics";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import { isLoanOffered, stockLoanOffers } from "@/helpers/stockLoan/offers";
import type { StockLoanPosition } from "@/helpers/stockLoan/position";
import type { LoanStepKey } from "@/helpers/stockLoan/transactions";
import { STOCK_TRADE_GAS_RESERVE_WEI } from "@/helpers/tokenizedStockTrade/chain";
import { useLocale } from "@/hooks/useLocale";
import useOwnerWalletHydration from "@/hooks/useOwnerWalletHydration";
import useSignedSteps, { SECOND_REFRESH_MS } from "@/hooks/useSignedSteps";
import {
  useStockLoanMarket,
  useStockLoanPosition,
  useStockLoanWallet
} from "@/hooks/useStockLoan";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import {
  type StockLoanTab,
  useStockLoanModalStore
} from "@/store/non-persisted/modal/useStockLoanModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const SheetMessage = ({
  action,
  children,
  onAction
}: {
  action: string;
  children: ReactNode;
  onAction: () => void;
}) => (
  <div className="space-y-3 p-4 text-center sm:p-5">
    <p className="text-sm text-text-secondary">{children}</p>
    <Button className="w-full" onClick={onAction}>
      {action}
    </Button>
  </div>
);

/** The wallet's stocks a loan could rest on, with what each would bring in. */
const loanChoices = (
  market: StockLoanMarket | null,
  wallet: Record<string, bigint>,
  position: StockLoanPosition
): LoanChoice[] =>
  stockLoanOffers(
    Object.values(market?.stocks ?? {}).map((stock) => ({
      balance: wallet[stock.contractAddress] ?? 0n,
      collateral: 0n,
      stock,
      token: stock
    })),
    market,
    position
  ).offers.map(({ holding, limitUsd }) => ({
    limitUsd,
    stock: holding.stock
  }));

interface StockLoanPanelProps {
  contractAddress: string | null;
  mode: "lend" | "loan";
  onClose: () => void;
  presetAmount: string | null;
  /** The step asked for; null leaves it to what the wallet has. */
  tab: StockLoanTab | null;
}

/**
 * The loan sheet's body: which form fits what the wallet has, and the walk
 * through its signatures.
 */
const StockLoanPanel = ({
  contractAddress,
  mode,
  onClose,
  presetAmount,
  tab: askedTab
}: StockLoanPanelProps) => {
  const { t } = useLocale();
  const { address, isConnected, isConnecting, isReconnecting } = useAccount();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { openLoan, showTab } = useStockLoanModalStore();
  const isWalletHydrating = useOwnerWalletHydration(
    currentAccount?.owner as Address | undefined
  );
  const signed = useSignedSteps();
  const [receipt, setReceipt] = useState<LoanReceiptData | null>(null);
  const [chosenStock, setChosenStock] = useState(contractAddress);
  /** Put up a moment ago, and maybe not in Base's answer yet. */
  const [arriving, setArriving] = useState<{
    contractAddress: string;
    since: number;
  } | null>(null);
  const positionQuery = useStockLoanPosition(address);
  const marketQuery = useStockLoanMarket(true);
  const market = marketQuery.data ?? null;
  const walletQuery = useStockLoanWallet(address, market);

  if (receipt) {
    return (
      <LoanReceipt
        onBorrow={() => {
          hapticSelection();
          setReceipt(null);
          setChosenStock(null);
          openLoan({ tab: "borrow" });
        }}
        onClose={onClose}
        receipt={receipt}
      />
    );
  }

  const stepLabels: Record<"done" | LoanStepKey, string> = {
    approve: t("stockLoan.stepApprove"),
    borrow: t("stockLoan.stepBorrow"),
    collateral: t("stockLoan.stepCollateral"),
    done: t("stockLoan.stepDone"),
    lend: t("stockLoan.stepLend"),
    repay: t("stockLoan.stepRepay"),
    unlend: t("stockLoan.stepUnlend"),
    withdraw: t("stockLoan.stepWithdraw")
  };

  if (signed.run) {
    const { index, phase, steps } = signed.run;
    const label = stepLabels[steps[index].key];

    return (
      <SheetProgress
        continueLabel={label}
        heading={label}
        isHandoff={phase === "ready"}
        labels={stepLabels}
        onContinue={signed.continueRun}
        steps={[...steps.map((step) => step.key), "done" as const].map(
          (key, position) => ({
            key,
            state:
              position < index
                ? ("done" as const)
                : position === index
                  ? ("active" as const)
                  : ("pending" as const)
          })
        )}
      />
    );
  }

  if (!isConnected || !address) {
    if (isWalletHydrating || isConnecting || isReconnecting) {
      return <TokenizedStockTradeSkeleton />;
    }

    return (
      <SheetMessage
        action={t("tokenizedStock.trade.connectWallet")}
        onAction={() => {
          hapticSelection();
          onClose();
          setShowAuthModal(true, "login");
        }}
      >
        {t("stockLoan.connect")}
      </SheetMessage>
    );
  }

  const position = positionQuery.data;

  if (
    positionQuery.isPending ||
    marketQuery.isPending ||
    (market && walletQuery.isPending)
  ) {
    return <TokenizedStockTradeSkeleton />;
  }

  if (!position) {
    return (
      <SheetMessage
        action={t("common.retry")}
        onAction={() => void positionQuery.refetch()}
      >
        {t("stockLoan.readError")}
      </SheetMessage>
    );
  }

  const formProps: LoanFormProps = {
    address,
    isGasMissing: position.ethWei < STOCK_TRADE_GAS_RESERVE_WEI,
    isPreparing: signed.isPreparing,
    onRun: (build, buildReceipt) =>
      void signed.start(address, build, (hash) => {
        const next = buildReceipt(hash);
        setReceipt(next);
        setArriving(
          next.nextStock
            ? { contractAddress: next.nextStock, since: Date.now() }
            : null
        );
      }),
    position
  };
  const unavailable = (
    <SheetMessage
      action={t("common.retry")}
      onAction={() => void marketQuery.refetch()}
    >
      {t("stockLoan.marketUnavailable")}
    </SheetMessage>
  );

  if (mode === "lend") {
    return market ? (
      <div className="space-y-3 p-4 sm:p-5">
        <StockLendForm {...formProps} market={market} />
      </div>
    ) : (
      unavailable
    );
  }

  const wallet = walletQuery.data ?? {};
  const choices = loanChoices(market, wallet, position);
  const hasDebt = position.debt > 0n;
  const hasCollateral = Object.keys(position.collateral).length > 0;
  /** A new loan is only offered where the tokens may be; an open one stays. */
  const canBorrow = Boolean(market?.isRegionAllowed);
  /** In the order of the page's buttons, which is the order they happen in. */
  const tabs: StockLoanTab[] = [
    ...(hasDebt || hasCollateral || choices.length > 0
      ? (["collateral"] as const)
      : []),
    ...(canBorrow ? (["borrow"] as const) : []),
    ...(hasDebt ? (["repay"] as const) : [])
  ];
  const usualTab = hasDebt ? "repay" : canBorrow ? "borrow" : (tabs[0] ?? null);
  const tab = askedTab && tabs.includes(askedTab) ? askedTab : usualTab;

  if (!tab) {
    return unavailable;
  }

  // "Up to 0" would read as an answer. Paying back needs no wallet balances.
  if (tab !== "repay" && walletQuery.isError) {
    return (
      <SheetMessage
        action={t("common.retry")}
        onAction={() => void walletQuery.refetch()}
      >
        {t("stock.error")}
      </SheetMessage>
    );
  }

  /** Put up, says the receipt, and Base has not caught up with it. */
  const isArriving = Boolean(
    arriving && !position.collateral[arriving.contractAddress]
  );

  // The sheet was left on its success screen, so the loan goes on from there.
  if (
    tab === "borrow" &&
    arriving &&
    isArriving &&
    positionQuery.dataUpdatedAt < arriving.since + SECOND_REFRESH_MS
  ) {
    return <TokenizedStockTradeSkeleton />;
  }

  // Without a choice made: what brings in the most, unless something is put up.
  const stock =
    (chosenStock ? market?.stocks[chosenStock] : null) ??
    (hasCollateral ? null : (choices[0]?.stock ?? null));
  const walletUnits = stock ? (wallet[stock.contractAddress] ?? 0n) : 0n;

  // Nothing put up, and nothing of what was asked for to put up: an empty form
  // would say "up to 0" and leave it at that.
  if (
    isLoanOffered(market) &&
    !hasCollateral &&
    !isArriving &&
    !choices.some((choice) => choice.stock === stock)
  ) {
    return (
      <LoanNeedsStock
        hasSome={walletUnits > 0n}
        market={market}
        onClose={onClose}
        onUse={(other) => {
          setChosenStock(other);
          openLoan({ contractAddress: other, tab });
        }}
        other={choices[0]?.stock ?? null}
        stock={stock?.isSuppliable ? stock : null}
      />
    );
  }

  const tabLabels: Record<StockLoanTab, string> = {
    borrow: t("stockLoan.borrowTab"),
    collateral: t("stockLoan.collateralTab"),
    repay: t("stockLoan.repayTab")
  };

  return (
    <div className="space-y-3 p-4 sm:p-5">
      {tabs.length > 1 ? (
        <SheetTabs
          active={tab}
          legend={t("stockLoan.tabsAria")}
          onChange={(next) => {
            hapticSelection();
            showTab(next);
          }}
          options={tabs.map((key) => ({ key, label: tabLabels[key] }))}
        />
      ) : null}
      {tab === "repay" ? (
        <LoanRepayForm
          {...formProps}
          market={market}
          presetAmount={presetAmount}
        />
      ) : market ? (
        tab === "borrow" ? (
          <LoanBorrowForm
            {...formProps}
            choices={choices}
            // Shares that just moved to Aave must not stay in the field, nor one
            // stock's amount in another's.
            key={`${stock?.contractAddress}-${walletUnits}`}
            market={market}
            onChoose={setChosenStock}
            stock={stock}
            walletUnits={walletUnits}
          />
        ) : (
          <LoanCollateralForm
            {...formProps}
            choices={choices}
            market={market}
            start={
              contractAddress ? { amount: presetAmount, contractAddress } : null
            }
            wallet={wallet}
          />
        )
      ) : (
        unavailable
      )}
    </div>
  );
};

export default StockLoanPanel;
