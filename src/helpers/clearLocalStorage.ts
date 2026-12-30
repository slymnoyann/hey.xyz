import { Localstorage } from "@/data/storage";

/** A wallet's trade books, stored under one key per wallet by `useStockPnl`. */
export const STOCK_PNL_STORAGE_PREFIX = "stock-pnl.v1:";

const clearLocalStorage = (): void => {
  const storesToClear = Object.values(Localstorage).filter(
    (store) => store !== Localstorage.SearchStore
  );
  const books = Object.keys(localStorage).filter((key) =>
    key.startsWith(STOCK_PNL_STORAGE_PREFIX)
  );

  for (const store of [...storesToClear, ...books]) {
    localStorage.removeItem(store);
  }
};

export default clearLocalStorage;
