import { createTrackedStore } from "@/store/createTrackedStore";

export type StockLoanTab = "borrow" | "collateral" | "repay";

interface StockLoanModalState {
  /** The stock the reader came from; null when opened from the portfolio. */
  contractAddress: string | null;
  /** The loan, or lending USDC to the same market. */
  mode: "lend" | "loan";
  /** An amount the opener already worked out ("pay 406 USDC"). */
  presetAmount: string | null;
  show: boolean;
  tab: StockLoanTab | null;
  close: () => void;
  openLend: () => void;
  openLoan: (options?: {
    contractAddress?: string;
    presetAmount?: string;
    tab?: StockLoanTab;
  }) => void;
  /** Another step of the same sheet; an amount was meant for the first one. */
  showTab: (tab: StockLoanTab) => void;
}

const { useStore: useStockLoanModalStore } =
  createTrackedStore<StockLoanModalState>((set) => ({
    close: () => set({ show: false }),
    contractAddress: null,
    mode: "loan",
    openLend: () =>
      set({
        contractAddress: null,
        mode: "lend",
        presetAmount: null,
        show: true,
        tab: null
      }),
    openLoan: (options) =>
      set({
        contractAddress: options?.contractAddress?.toLowerCase() ?? null,
        mode: "loan",
        presetAmount: options?.presetAmount ?? null,
        show: true,
        tab: options?.tab ?? null
      }),
    presetAmount: null,
    show: false,
    showTab: (tab) => set({ presetAmount: null, tab }),
    tab: null
  }));

export { useStockLoanModalStore };
