import { createTrackedStore } from "@/store/createTrackedStore";

interface StockBuyState {
  /** Lowercase address of the stock somebody just said they want to buy. */
  asked: string | null;
  /**
   * From a sheet that cannot go on without the stock: its page, open or on its
   * way, answers with its own "Buy" sheet, which knows the price and whether it
   * can be traded.
   */
  askToBuy: (contractAddress: string) => void;
  /** The page has seen it, whatever came of it. */
  settle: () => void;
}

const { useStore: useStockBuyStore } = createTrackedStore<StockBuyState>(
  (set) => ({
    asked: null,
    askToBuy: (contractAddress) =>
      set({ asked: contractAddress.toLowerCase() }),
    settle: () => set({ asked: null })
  })
);

export { useStockBuyStore };
