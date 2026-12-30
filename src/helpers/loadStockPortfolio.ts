type StockPortfolioModule =
  typeof import("@/components/Stock/StockPortfolioCard");

let loadedModule: StockPortfolioModule | null = null;

/** Only a holder needs it, and it carries the ring, results and share cards. */
export const loadStockPortfolio = (): Promise<StockPortfolioModule> =>
  import("@/components/Stock/StockPortfolioCard").then((module) => {
    loadedModule = module;
    return module;
  });

/** The card once its chunk has arrived; see `getLoadedStockWhatIf` for why. */
export const getLoadedStockPortfolio = ():
  | StockPortfolioModule["default"]
  | null => loadedModule?.default ?? null;
