type StockWhatIfModule = typeof import("@/components/Stock/WhatIf/StockWhatIf");

let loadedModule: StockWhatIfModule | null = null;

/** Its own chunk: a reader who holds stocks never meets it on the list. */
export const loadStockWhatIf = (): Promise<StockWhatIfModule> =>
  import("@/components/Stock/WhatIf/StockWhatIf").then((module) => {
    loadedModule = module;
    return module;
  });

/**
 * The card once its chunk has arrived. `React.lazy` still suspends on its first
 * render with the chunk cached, and React then holds the result back for up to
 * 300 ms: the page's largest figure came that much later than the list below it.
 */
export const getLoadedStockWhatIf = (): StockWhatIfModule["default"] | null =>
  loadedModule?.default ?? null;
