import { lazy, Suspense, useRef } from "react";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import TokenizedStockTradeSkeleton from "@/components/Shared/TokenizedStock/Trade/TokenizedStockTradeSkeleton";
import Modal from "@/components/Shared/UI/Modal";
import { useLocale } from "@/hooks/useLocale";
import { useStockLoanPosition } from "@/hooks/useStockLoan";
import { useStockLoanModalStore } from "@/store/non-persisted/modal/useStockLoanModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/**
 * Split below the shell like the trade sheet: the modal paints at once while
 * the wallet stack and `viem` load.
 */
const StockLoanPanel = lazy(
  () => import("@/components/Shared/TokenizedStock/Loan/StockLoanPanel")
);

/**
 * The loan sheet. Mounted once for the whole app, since the stock page, the
 * portfolio and the sell sheet all lead here.
 */
const StockLoanDialog = () => {
  const { t } = useLocale();
  const { close, contractAddress, mode, presetAmount, show, tab } =
    useStockLoanModalStore();
  const { currentAccount } = useAccountStore();
  const { data: position } = useStockLoanPosition(currentAccount?.owner);
  const loading = <TokenizedStockTradeSkeleton />;
  /**
   * What there was when the sheet opened: putting shares up or closing the loan
   * changes it under the last screen, and the title must not follow.
   */
  const beforeRef = useRef<{ collateral: boolean; loan: boolean } | null>(null);

  if (beforeRef.current === null && position) {
    beforeRef.current = {
      collateral: Object.keys(position.collateral).length > 0,
      loan: position.debt > 0n
    };
  }

  return (
    <Modal
      onClose={close}
      show={show}
      size="xs"
      title={t(
        mode === "lend"
          ? "stockLoan.lendOffer"
          : beforeRef.current?.loan
            ? "stockLoan.loan"
            : tab === "collateral"
              ? beforeRef.current?.collateral
                ? "stockLoan.manageCollateral"
                : "stockLoan.putUp"
              : "stockLoan.offer"
      )}
    >
      <Web3Gate fallback={loading}>
        <Suspense fallback={loading}>
          <StockLoanPanel
            contractAddress={contractAddress}
            mode={mode}
            onClose={close}
            presetAmount={presetAmount}
            tab={tab}
          />
        </Suspense>
      </Web3Gate>
    </Modal>
  );
};

export default StockLoanDialog;
