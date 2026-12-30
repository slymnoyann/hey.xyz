import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface State {
  /** What the reader owns is blurred on the stock pages; percentages stay. */
  areAmountsHidden: boolean;
  toggleAmounts: () => void;
}

const { useStore: useStockPrivacyStore } = createPersistedTrackedStore<State>(
  (set, get) => ({
    areAmountsHidden: false,
    toggleAmounts: () => set({ areAmountsHidden: !get().areAmountsHidden })
  }),
  { name: Localstorage.StockPrivacyStore }
);

export { useStockPrivacyStore };
