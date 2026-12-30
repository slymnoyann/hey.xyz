import { lazy, Suspense } from "react";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import Modal from "@/components/Shared/UI/Modal";
import type { StockTradeSide } from "@/helpers/tokenizedStockTrade/swap";
import StockSheetTitle from "./StockSheetTitle";
import TokenizedStockTradeSkeleton from "./TokenizedStockTradeSkeleton";

/**
 * The panel that signs transactions is split one level deeper so the modal shell
 * can paint immediately while WalletConnect and `viem` mount (docs/perf-js.md).
 */
const TokenizedStockTradePanel = lazy(
  () =>
    import("@/components/Shared/TokenizedStock/Trade/TokenizedStockTradePanel")
);

const TradeLoading = () => <TokenizedStockTradeSkeleton />;

interface TokenizedStockTradeDialogProps {
  contractAddress: string;
  hasLiquidity?: boolean;
  iconUrl?: string | null;
  initialSide: StockTradeSide;
  /** The company, for the head of the sheet. */
  name: string;
  onClose: () => void;
  open: boolean;
  /** Published per-share price, forwarded to the panel's receive row. */
  priceUsd: number | null;
  symbol: string;
}

const TokenizedStockTradeDialog = ({
  contractAddress,
  hasLiquidity = true,
  iconUrl,
  initialSide,
  name,
  onClose,
  open,
  priceUsd,
  symbol
}: TokenizedStockTradeDialogProps) => {
  return (
    <Modal
      onClose={onClose}
      show={open}
      size="xs"
      title={
        <StockSheetTitle
          iconUrl={iconUrl}
          name={name}
          priceUsd={priceUsd}
          symbol={symbol}
        />
      }
    >
      <Web3Gate fallback={<TradeLoading />}>
        <Suspense fallback={<TradeLoading />}>
          <TokenizedStockTradePanel
            contractAddress={contractAddress}
            hasLiquidity={hasLiquidity}
            iconUrl={iconUrl}
            initialSide={initialSide}
            key={initialSide}
            name={name}
            onClose={onClose}
            priceUsd={priceUsd}
            symbol={symbol}
          />
        </Suspense>
      </Web3Gate>
    </Modal>
  );
};

export default TokenizedStockTradeDialog;
