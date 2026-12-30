import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { mergeCollateral } from "@/helpers/stockLoan/position";
import {
  recallStockHolding,
  rememberStockHolding
} from "@/helpers/stockWalletMemory";
import { TOKENIZED_STOCK_STALE_MS } from "@/helpers/tokenizedStocks";
import type { StockHolding } from "@/helpers/tokenizedStockTrade/holdings";
import { useShownStockLoanPosition } from "@/hooks/useStockLoan";

const OWNER_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

interface StockPositionToken {
  contractAddress: string;
  iconUrl: string | null;
  name: string;
  symbol: string;
}

/**
 * What the owner has of one tokenized stock, for its detail page: the wallet's
 * balance plus the part Aave holds as collateral.
 *
 * A visit from the stock list already has every balance in the holdings query,
 * so that answer is reused; a cold visit shows what this browser last read and
 * asks for just this one contract instead of the whole catalog. Null without a
 * wallet, undefined until its first answer.
 */
const useStockPosition = (
  owner: string | null | undefined,
  token: StockPositionToken | null
) => {
  const queryClient = useQueryClient();
  const isValidOwner = Boolean(owner && OWNER_ADDRESS_PATTERN.test(owner));
  const contractKey = token?.contractAddress.toLowerCase() ?? "";

  const { data: loan } = useShownStockLoanPosition(
    isValidOwner && token ? owner : null
  );
  const remembered = useMemo(
    () =>
      isValidOwner && token ? recallStockHolding(owner, token) : undefined,
    [isValidOwner, owner, token]
  );
  const { data: holding, isLoading } = useQuery({
    enabled: isValidOwner && Boolean(token),
    initialData: () => {
      for (const [, rows] of queryClient.getQueriesData<StockHolding[]>({
        queryKey: ["stock-holdings", owner]
      })) {
        const match = rows?.find(
          (row) => row.token.contractAddress.toLowerCase() === contractKey
        );

        if (match) {
          return match;
        }
      }

      return undefined;
    },
    placeholderData: remembered,
    queryFn: async (): Promise<StockHolding | null> => {
      const { readStockHoldings } = await import(
        "@/helpers/tokenizedStockTrade/holdingsRead"
      );
      const rows = await readStockHoldings({
        owner: owner ?? "",
        tokens: token ? [token] : []
      });

      if (rows[0]) {
        rememberStockHolding(owner ?? "", rows[0]);
      }

      return rows[0] ?? null;
    },
    queryKey: ["stock-position", owner, contractKey],
    refetchOnWindowFocus: false,
    retry: 1,
    staleTime: TOKENIZED_STOCK_STALE_MS
  });

  return useMemo(
    () =>
      holding
        ? mergeCollateral([holding], loan)[0]
        : isLoading
          ? undefined
          : null,
    [holding, isLoading, loan]
  );
};

export default useStockPosition;
