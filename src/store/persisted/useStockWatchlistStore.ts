import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

/** Watched tokens by lowercase contract address; newest first. */
const STOCK_WATCHLIST_LIMIT = 200;

interface State {
  contracts: string[];
  toggleContract: (contractAddress: string) => void;
}

const { useStore: useStockWatchlistStore } = createPersistedTrackedStore<State>(
  (set) => ({
    contracts: [],
    toggleContract: (contractAddress) =>
      set((state) => {
        const key = contractAddress.toLowerCase();

        if (state.contracts.includes(key)) {
          return {
            contracts: state.contracts.filter((entry) => entry !== key)
          };
        }

        return {
          contracts: [key, ...state.contracts].slice(0, STOCK_WATCHLIST_LIMIT)
        };
      })
  }),
  { name: Localstorage.StockWatchlistStore }
);

export { useStockWatchlistStore };
