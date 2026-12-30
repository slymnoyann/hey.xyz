import { useQuery } from "@tanstack/react-query";
import {
  fetchStockCorporateActions,
  STOCK_CORPORATE_ACTIONS_STALE_MS,
  stockCorporateActionsQueryKey
} from "@/helpers/tokenizedStockCorporateActions";
import { shouldRetryTokenizedStock } from "@/helpers/tokenizedStocks";

/** Recent dividends and splits for one stock, newest first. */
const useStockCorporateActions = (symbol: string | null | undefined) =>
  useQuery({
    enabled: Boolean(symbol),
    gcTime: STOCK_CORPORATE_ACTIONS_STALE_MS,
    queryFn: ({ signal }) =>
      fetchStockCorporateActions(symbol as string, signal),
    queryKey: stockCorporateActionsQueryKey(symbol ?? ""),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: shouldRetryTokenizedStock,
    staleTime: STOCK_CORPORATE_ACTIONS_STALE_MS
  });

export default useStockCorporateActions;
