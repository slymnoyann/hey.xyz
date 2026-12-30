import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { mergeCollateral } from "@/helpers/stockLoan/position";
import {
  recallStockHoldings,
  rememberStockHoldings
} from "@/helpers/stockWalletMemory";
import { fetchAndKeepStockCatalog } from "@/helpers/tokenizedStockIndexCache";
import {
  TOKENIZED_STOCK_STALE_MS,
  tokenizedStockCatalogQueryKey
} from "@/helpers/tokenizedStocks";
import {
  buildCatalogOnlyHoldings,
  normalizeStockMultiplier,
  type StockHolding
} from "@/helpers/tokenizedStockTrade/holdings";
import { useShownStockLoanPosition } from "@/hooks/useStockLoan";
import { useTokenizedStockCatalog } from "@/hooks/useTokenizedStock";

/** Same shape as `EVM_ADDRESS_PATTERN` in chain.ts, without importing `viem`. */
const OWNER_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

/** A balance row plus the catalog's current price for the same token. */
export interface StockHoldingRow extends StockHolding {
  /** Part of `balance` that Aave holds as collateral; it cannot be sold. */
  collateral: bigint;
  /** 24-hour change in percent, from the server's price snapshots. */
  change24h: number | null;
  /** Pool liquidity on Base in USD; null until the server has read it. */
  liquidityUsd: number | null;
  /** Token units to shares; 1 until a split or reinvested dividend. */
  multiplier: number;
  price: number | null;
  /** Relay has not answered this contract yet. A settled null is false. */
  pricePending: boolean;
  /** Daily prices for the last week, oldest first; empty without history. */
  spark7d: number[];
  /** Has any pool liquidity on Base. */
  tradable: boolean;
  /** TRANSFER is paused on the contract, so no trade can settle. */
  transferPaused: boolean;
}

interface StockHoldingsState {
  /**
   * The wallet read failed after its retry. The rows are then the catalog at
   * zero, which looks exactly like an empty wallet, so the page has to say so.
   */
  balancesError: boolean;
  /** A wallet is connected and its balances have not arrived yet. */
  balancesPending: boolean;
  /** The wallet was read but Aave was not: collateral is missing from it. */
  collateralError: boolean;
  data: StockHoldingRow[] | undefined;
  isError: boolean;
  isLoading: boolean;
  refetchBalances: () => void;
  refetchCatalog: () => void;
}

/**
 * Reads the wallet's tokenized stock balances on Base for every catalog token,
 * so the caller can list the whole tradable set and not only what is held.
 *
 * The balance read is keyed on the token *addresses* only, while prices are
 * joined on afterwards: folding prices into the query would re-run a Base RPC
 * multicall every time a NAV ticked.
 *
 * Without an owner (a visitor) the balances are what is missing, not the
 * catalog: the rows come back at zero so the page can still list and price
 * every stock instead of hiding behind a sign-in wall.
 *
 * A signed-in wallet paints what this browser last read of it, or those same
 * catalog rows the first time. The Base multicall replaces them when it lands,
 * so the list is not a skeleton for the whole round trip.
 */
const useStockHoldings = (
  owner: string | null | undefined
): StockHoldingsState => {
  const catalogQuery = useTokenizedStockCatalog();
  const queryClient = useQueryClient();
  const tokens = catalogQuery.data?.tokens;
  const catalogFingerprint = useMemo(
    () => (tokens ?? []).map((token) => token.contractAddress).join(","),
    [tokens]
  );
  const hasTokens = (tokens?.length ?? 0) > 0;
  const isValidOwner = Boolean(owner && OWNER_ADDRESS_PATTERN.test(owner));

  /**
   * The catalog carries the NAV these rows are valued with, so a copy older than
   * the server's own price window is worth re-asking for: re-entry after that
   * window refetches, a cold mount is skipped because its load is already in
   * flight and cannot be older than the server's answer.
   */
  const catalogIsPending = catalogQuery.isPending;
  const catalogDataUpdatedAt = catalogQuery.dataUpdatedAt;
  const hasPendingPriceOrLiquidity = useMemo(
    () =>
      (tokens ?? []).some(
        (token) => token.pricePending === true || token.liquidityUsd == null
      ),
    [tokens]
  );
  const didRefetchPendingCatalog = useRef(false);

  /**
   * A pending price or missing liquidity means the server was still filling
   * the snapshot (e.g. another worker held the lock). One follow-up bypassing
   * the 15s HTTP cache settles the full tradable list without a manual reload.
   */
  useEffect(() => {
    if (
      !hasPendingPriceOrLiquidity ||
      didRefetchPendingCatalog.current ||
      catalogIsPending
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      didRefetchPendingCatalog.current = true;
      void queryClient.fetchQuery({
        queryFn: ({ signal }) => fetchAndKeepStockCatalog(signal, "no-store"),
        queryKey: tokenizedStockCatalogQueryKey(),
        staleTime: 0
      });
    }, 1200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [catalogIsPending, hasPendingPriceOrLiquidity, queryClient]);

  useEffect(() => {
    if (catalogIsPending) {
      return;
    }

    if (Date.now() - catalogDataUpdatedAt < TOKENIZED_STOCK_STALE_MS) {
      return;
    }

    void queryClient.refetchQueries({
      queryKey: tokenizedStockCatalogQueryKey(),
      type: "active"
    });
  }, [catalogDataUpdatedAt, catalogIsPending, queryClient]);

  // What this browser last read, at today's prices, until Base answers.
  const remembered = useMemo(
    () =>
      isValidOwner && tokens ? recallStockHoldings(owner, tokens) : undefined,
    [isValidOwner, owner, tokens]
  );
  const holdingsQuery = useQuery({
    enabled: isValidOwner && hasTokens,
    placeholderData: remembered,
    queryFn: async () => {
      const { readStockHoldings } = await import(
        "@/helpers/tokenizedStockTrade/holdingsRead"
      );

      const holdings = await readStockHoldings({
        owner: owner ?? "",
        tokens: (tokens ?? []).map((token) => ({
          contractAddress: token.contractAddress,
          iconUrl: token.iconUrl,
          name: token.name,
          symbol: token.symbol
        }))
      });
      rememberStockHoldings(owner ?? "", holdings);

      return holdings;
    },
    queryKey: ["stock-holdings", owner, catalogFingerprint],
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: 1,
    staleTime: TOKENIZED_STOCK_STALE_MS
  });
  const loanQuery = useShownStockLoanPosition(isValidOwner ? owner : null);

  // The catalog address casing is not guaranteed to match the balance read's,
  // so the join key is lowercased on both sides.
  const priceByAddress = useMemo(() => {
    const prices = new Map<
      string,
      {
        change24h: number | null;
        liquidityUsd: number | null;
        multiplier: number;
        pending: boolean;
        price: number | null;
        spark7d: number[];
        tradable: boolean;
        transferPaused: boolean;
      }
    >();

    for (const token of tokens ?? []) {
      prices.set(token.contractAddress.toLowerCase(), {
        change24h: token.change24h ?? null,
        liquidityUsd: token.liquidityUsd ?? null,
        multiplier: normalizeStockMultiplier(token.multiplier),
        pending: token.pricePending === true,
        price: token.price,
        spark7d: token.spark7d ?? [],
        tradable: token.tradable === true,
        transferPaused: token.transferPaused === true
      });
    }

    return prices;
  }, [tokens]);

  const catalogOnlyRows = useMemo(
    () => (tokens ? buildCatalogOnlyHoldings(tokens) : undefined),
    [tokens]
  );
  const walletRows =
    isValidOwner && holdingsQuery.data ? holdingsQuery.data : catalogOnlyRows;
  // Shares put up on Aave have left the wallet but not their owner.
  const holdingsRows = useMemo(
    () =>
      walletRows ? mergeCollateral(walletRows, loanQuery.data) : undefined,
    [loanQuery.data, walletRows]
  );

  const data = useMemo(
    () =>
      holdingsRows?.map((holding) => {
        const quote = priceByAddress.get(
          holding.token.contractAddress.toLowerCase()
        );

        return {
          ...holding,
          change24h: quote?.change24h ?? null,
          liquidityUsd: quote?.liquidityUsd ?? null,
          multiplier: quote?.multiplier ?? 1,
          price: quote?.price ?? null,
          pricePending: quote?.pending ?? false,
          spark7d: quote?.spark7d ?? [],
          tradable: quote?.tradable ?? false,
          transferPaused: quote?.transferPaused ?? false
        };
      }),
    [holdingsRows, priceByAddress]
  );

  const { refetch: refetchHoldings } = holdingsQuery;
  const { refetch: refetchLoan } = loanQuery;

  return {
    balancesError: isValidOwner && holdingsQuery.isError && !holdingsQuery.data,
    // Both reads, so the total never appears without the collateral and then
    // jumps by it.
    balancesPending:
      isValidOwner &&
      !holdingsQuery.isError &&
      (!holdingsQuery.data || loanQuery.isPending),
    collateralError: isValidOwner && loanQuery.isError && !loanQuery.data,
    data,
    isError: catalogQuery.isError,
    isLoading: catalogQuery.isPending,
    refetchBalances: () => {
      void refetchHoldings();
      void refetchLoan();
    },
    refetchCatalog: () => {
      void catalogQuery.refetch();
    }
  };
};

export default useStockHoldings;
