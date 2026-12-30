import type { QueryClient } from "@tanstack/react-query";
import { appQueryClient } from "@/helpers/appQueryClient";
import { findContentCashtags } from "@/helpers/resolveStockCashtag";
import {
  persistStockResolution,
  resolveKnownStockCashtags
} from "@/helpers/tokenizedStockIndexCache";
import {
  fetchTokenizedStockSymbols,
  STOCK_DEFAULT_RANGE,
  tokenizedStockQueryKey
} from "@/helpers/tokenizedStocks";

/** Symbols asked about per request; a feed page rarely carries more. */
const MAX_SYMBOLS_PER_PREFETCH = 24;

const inFlight = new Set<string>();

/**
 * A post with a cashtag keeps its link preview hidden while
 * `useHasTokenizedStockCard` confirms whether the cashtag is a tokenized stock
 * (the chart replaces the preview). For a row mounted just before the reader
 * reaches it, that window ended on screen: the preview then appeared in one go
 * and pushed the feed down ~300px. Resolving an appended page's cashtags ahead
 * of time — one request, answers persisted in the same index the hook reads
 * first — lets each card know its final shape on its first render.
 */
export const prefetchStockCashtags = async (
  contents: readonly (null | string | undefined)[],
  queryClient: QueryClient = appQueryClient
): Promise<void> => {
  const cashtags = [
    ...new Set(
      contents.flatMap((content) => findContentCashtags(content ?? ""))
    )
  ];
  const unresolved = resolveKnownStockCashtags(cashtags)
    .unresolved.filter((symbol) => !inFlight.has(symbol))
    .slice(0, MAX_SYMBOLS_PER_PREFETCH);

  if (unresolved.length === 0) {
    return;
  }

  for (const symbol of unresolved) {
    inFlight.add(symbol);
  }

  try {
    const { stocks, tokens } = await fetchTokenizedStockSymbols(unresolved);

    persistStockResolution({ asked: unresolved, tokens });

    // The card reads its chart from this entry instead of a second request.
    for (const [symbol, stock] of Object.entries(stocks)) {
      if (stock) {
        queryClient.setQueryData(
          tokenizedStockQueryKey(symbol, STOCK_DEFAULT_RANGE),
          stock
        );
      }
    }
  } catch {
    // Best effort: the card resolves its own cashtags as before.
  } finally {
    for (const symbol of unresolved) {
      inFlight.delete(symbol);
    }
  }
};
