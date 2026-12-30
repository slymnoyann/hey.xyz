import {
  keepPreviousData,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import { useCallback, useEffect, useMemo } from "react";
import {
  findContentCashtags,
  findStockCashtags
} from "@/helpers/resolveStockCashtag";
import {
  fetchAndKeepStockCatalog,
  mergeResolvedStockTokens,
  persistStockCatalog,
  persistStockResolution,
  readPersistedStockCatalog,
  resolveKnownStockCashtags
} from "@/helpers/tokenizedStockIndexCache";
import {
  buildTokenizedStockSymbolIndex,
  fetchTokenizedStock,
  fetchTokenizedStockPickerCatalog,
  fetchTokenizedStockSymbols,
  STOCK_DEFAULT_RANGE,
  type StockRange,
  shouldRetryTokenizedStock,
  TOKENIZED_STOCK_CATALOG_STALE_MS,
  TOKENIZED_STOCK_STALE_MS,
  type TokenizedStockCatalog,
  tokenizedStockCatalogQueryKey,
  tokenizedStockCatalogStaleTime,
  tokenizedStockPickerCatalogQueryKey,
  tokenizedStockQueryKey,
  tokenizedStockStaleTime,
  tokenizedStockSymbolsQueryKey
} from "@/helpers/tokenizedStocks";

/**
 * The token catalog doubles as the client-side membership test: a cashtag only
 * renders a card when it resolves here, so crypto cashtags like `$ETH` never
 * trigger a per-post network request.
 */
export const useTokenizedStockCatalog = (enabled = true) =>
  useQuery({
    enabled,
    gcTime: TOKENIZED_STOCK_CATALOG_STALE_MS,
    queryFn: ({ signal }) => fetchAndKeepStockCatalog(signal),
    queryKey: tokenizedStockCatalogQueryKey(),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: shouldRetryTokenizedStock,
    staleTime: tokenizedStockCatalogStaleTime
  });

/**
 * Fast catalog for the composer stock picker:
 * 1. Hydrates synchronously from either the full `/stocks` query cache or the
 *    persisted localStorage catalog snapshot (0ms on repeat visits).
 * 2. Refreshes against `/stocks?fast=1`, which skips the server's 10s upstream
 *    Relay/LI.FI walk for unpriced wrappers.
 */
export const useTokenizedStockPickerCatalog = (enabled = true) => {
  const queryClient = useQueryClient();
  const fullCatalog = queryClient.getQueryData<TokenizedStockCatalog | null>(
    tokenizedStockCatalogQueryKey()
  );
  const persisted = useMemo(
    () => (fullCatalog?.tokens.length ? null : readPersistedStockCatalog()),
    [fullCatalog]
  );

  const initialData = fullCatalog?.tokens.length
    ? fullCatalog
    : (persisted?.catalog ?? undefined);
  const initialDataUpdatedAt = fullCatalog?.tokens.length
    ? queryClient.getQueryState(tokenizedStockCatalogQueryKey())?.dataUpdatedAt
    : persisted?.updatedAt;

  return useQuery({
    enabled,
    gcTime: TOKENIZED_STOCK_CATALOG_STALE_MS,
    initialData,
    initialDataUpdatedAt,
    queryFn: async ({ signal }) => {
      const catalog = await fetchTokenizedStockPickerCatalog(signal);
      persistStockCatalog(catalog);
      return catalog;
    },
    queryKey: tokenizedStockPickerCatalogQueryKey(),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: shouldRetryTokenizedStock,
    staleTime: tokenizedStockCatalogStaleTime
  });
};

export const usePrefetchTokenizedStockPickerCatalog = () => {
  const queryClient = useQueryClient();

  return useCallback(() => {
    const existingFull = queryClient.getQueryData<TokenizedStockCatalog | null>(
      tokenizedStockCatalogQueryKey()
    );

    if (existingFull?.tokens.length) {
      persistStockCatalog(existingFull);
      return;
    }

    void queryClient.prefetchQuery({
      queryFn: async ({ signal }) => {
        const catalog = await fetchTokenizedStockPickerCatalog(signal);
        persistStockCatalog(catalog);
        return catalog;
      },
      queryKey: tokenizedStockPickerCatalogQueryKey(),
      staleTime: TOKENIZED_STOCK_CATALOG_STALE_MS
    });
  }, [queryClient]);
};

/**
 * Resolves the cashtags a post actually contains.
 *
 * Answers are taken from the persisted index first, so a cashtag this browser
 * has already resolved — or already learned is not a stock — is known during the
 * first render and its card is part of the post from the start. Only cashtags
 * with no stored answer cost a request, and that request asks about those
 * symbols alone instead of walking the whole market.
 */
export const useTokenizedStockSymbols = (cashtags: readonly string[]) => {
  const queryClient = useQueryClient();
  const asked = useMemo(() => resolveKnownStockCashtags(cashtags), [cashtags]);
  const fingerprint = asked.unresolved.join(",");

  const query = useQuery({
    enabled: fingerprint.length > 0,
    gcTime: TOKENIZED_STOCK_CATALOG_STALE_MS,
    /**
     * The composer preview calls this on every keystroke, so a cashtag being
     * typed asks about `A`, `AM`, `AMD`, `AMDC` in turn. Keeping the previous
     * answer on screen means the card does not blink out between those steps;
     * the extra requests are cheap because the server caches the listing.
     */
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      fetchTokenizedStockSymbols(asked.unresolved, signal),
    queryKey: tokenizedStockSymbolsQueryKey(fingerprint),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: shouldRetryTokenizedStock,
    staleTime: tokenizedStockCatalogStaleTime
  });

  /**
   * Every answer is remembered, the negative ones included: most cashtags on
   * this app are crypto, and re-asking about `$ETH` on every feed is a round
   * trip for an answer that never changes.
   */
  useEffect(() => {
    if (!query.data || asked.unresolved.length === 0) {
      return;
    }

    persistStockResolution({
      asked: asked.unresolved,
      tokens: query.data.tokens
    });
  }, [asked.unresolved, query.data]);

  /**
   * The symbols response bundles the default-range detail for each matched
   * token, so seed it into the detail query the card mounts. This makes the
   * chart a single round trip: the card's `useTokenizedStock` reads this cache
   * entry instead of issuing a second request once it scrolls into view.
   */
  useEffect(() => {
    const stocks = query.data?.stocks;

    if (!stocks) {
      return;
    }

    for (const [symbol, stock] of Object.entries(stocks)) {
      if (stock) {
        queryClient.setQueryData(
          tokenizedStockQueryKey(symbol, STOCK_DEFAULT_RANGE),
          stock
        );
      }
    }
  }, [query.data, queryClient]);

  const data = useMemo(
    () => mergeResolvedStockTokens(asked.tokens, query.data?.tokens ?? []),
    [asked.tokens, query.data]
  );

  return {
    data,
    /** The lookup for the unresolved cashtags failed after its retries. */
    isError: asked.unresolved.length > 0 && query.isError,
    /**
     * Unresolved cashtags still in flight. A disabled query (nothing to ask)
     * is not pending: its answer is already the cached token list.
     */
    isPending:
      asked.unresolved.length > 0 &&
      (query.isPending || query.isPlaceholderData) &&
      !query.isError,
    refetch: query.refetch
  };
};

/**
 * True while a tokenized-stock card is showing, or its cashtags are still
 * being confirmed. Callers hide the link preview for that whole window so the
 * chart and the preview never stack.
 */
export const useHasTokenizedStockCard = (
  content: string,
  {
    /**
     * What an unconfirmed cashtag counts as. The composer keeps the preview
     * hidden while the author types a cashtag (true). A feed post shows its
     * preview meanwhile (false): hiding it left an empty slot that the preview
     * filled ~1s later — a ~300px jump when the row had just scrolled in. The
     * chart, if it is one, still replaces the preview in the same render, so
     * the two never stack.
     */
    pendingCountsAsStock = true
  }: { pendingCountsAsStock?: boolean } = {}
): boolean => {
  const cashtags = useMemo(() => findContentCashtags(content), [content]);
  const { data: matchedTokens, isPending } = useTokenizedStockSymbols(cashtags);

  return useMemo(() => {
    if (cashtags.length === 0) {
      return false;
    }

    if (isPending) {
      return pendingCountsAsStock;
    }

    const symbols = buildTokenizedStockSymbolIndex(
      matchedTokens ? { ranges: [], tokens: matchedTokens } : null
    );

    return findStockCashtags(content, symbols).length > 0;
  }, [
    cashtags.length,
    content,
    isPending,
    matchedTokens,
    pendingCountsAsStock
  ]);
};

const useTokenizedStock = (symbol: string | null, range: StockRange) =>
  useQuery({
    enabled: Boolean(symbol),
    gcTime: TOKENIZED_STOCK_CATALOG_STALE_MS,
    // Switching ranges keeps the previous price and chart on screen instead of
    // collapsing the card back to a skeleton.
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) => fetchTokenizedStock(symbol ?? "", range, signal),
    queryKey: tokenizedStockQueryKey(symbol ?? "", range),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: shouldRetryTokenizedStock,
    staleTime: tokenizedStockStaleTime
  });

/**
 * Warms one range so the range buttons can swap the chart on click instead of
 * after a round trip. Only tokens with a chart reach the buttons, and those are
 * always priced, so the mounted query's staleTime is the priced one; sharing it
 * keeps the warm entry from being treated as stale and refetched immediately.
 */
export const usePrefetchTokenizedStock = () => {
  const queryClient = useQueryClient();

  return useCallback(
    (symbol: string, range: StockRange) => {
      if (!symbol) {
        return;
      }

      void queryClient.prefetchQuery({
        queryFn: ({ signal }) => fetchTokenizedStock(symbol, range, signal),
        queryKey: tokenizedStockQueryKey(symbol, range),
        staleTime: TOKENIZED_STOCK_STALE_MS
      });
    },
    [queryClient]
  );
};

export default useTokenizedStock;
