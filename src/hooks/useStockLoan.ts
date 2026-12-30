import { type QueryClient, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  type LoanState,
  loanCushion,
  loanStateOf,
  safeBorrowLimit
} from "@/helpers/stockLoan/loanMath";
import {
  AAVE_STOCKS_RESERVE_TOKENS,
  fetchStockLoanMarket,
  STOCK_LOAN_MARKET_STALE_MS,
  type StockLoanMarket
} from "@/helpers/stockLoan/market";
import { MIN_POOL_USDC } from "@/helpers/stockLoan/offers";
import {
  loanCollateralOf,
  type StockLoanPosition,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import {
  recallStockLoan,
  recallStockLoanTerms,
  rememberStockLoan,
  rememberStockLoanTerms
} from "@/helpers/stockWalletMemory";

const OWNER_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const POSITION_STALE_MS = 60_000;

const STOCK_LOAN_QUERY_KEY = "stock-loan";
const STOCK_LOAN_MARKET_QUERY_KEY = "stock-loan-market";
export const STOCK_LOAN_WALLET_QUERY_KEY = "stock-loan-wallet";

const stockLoanPositionQuery = (owner: string | null | undefined) => ({
  enabled: Boolean(owner && OWNER_ADDRESS_PATTERN.test(owner)),
  queryFn: async (): Promise<StockLoanPosition> => {
    const { readStockLoanPosition } = await import(
      "@/helpers/stockLoan/positionRead"
    );
    const position = await readStockLoanPosition(owner ?? "");
    rememberStockLoan(owner ?? "", position);

    return position;
  },
  queryKey: [STOCK_LOAN_QUERY_KEY, owner?.toLowerCase()],
  refetchOnWindowFocus: false,
  retry: 1,
  staleTime: POSITION_STALE_MS
});

/**
 * The wallet's collateral, debt and lent USDC, read from Base. For everything
 * that leads to a signature; a page shows `useShownStockLoanPosition`.
 */
export const useStockLoanPosition = (owner: string | null | undefined) =>
  useQuery(stockLoanPositionQuery(owner));

/** The same for a page: what Base said last time, until it answers again. */
export const useShownStockLoanPosition = (owner: string | null | undefined) => {
  const remembered = useMemo(() => recallStockLoan(owner), [owner]);

  return useQuery({
    ...stockLoanPositionQuery(owner),
    placeholderData: remembered
  });
};

/** Aave's current terms. Asked only where a loan could be shown. */
export const useStockLoanMarket = (enabled: boolean) =>
  useQuery({
    enabled,
    queryFn: async ({ signal }) => {
      const market = await fetchStockLoanMarket(signal);
      rememberStockLoanTerms(market);

      return market;
    },
    queryKey: [STOCK_LOAN_MARKET_QUERY_KEY],
    // Without the terms there is no button to a loan anywhere, so a lost answer
    // is asked for again rather than left at that until the next visit.
    refetchOnWindowFocus: ({ state }) => state.status === "error",
    retry: 2,
    staleTime: STOCK_LOAN_MARKET_STALE_MS
  });

/**
 * Wallet units of every stock Aave takes, by lowercase address: what could
 * still be put up. Read apart from the page's own balances, which on a stock's
 * page hold that one stock only.
 */
export const useStockLoanWallet = (
  owner: string | null | undefined,
  market: StockLoanMarket | null
) => {
  const stocks = Object.values(market?.stocks ?? {});
  const fingerprint = stocks
    .map((stock) => stock.contractAddress)
    .sort()
    .join(",");

  return useQuery({
    enabled: Boolean(owner) && stocks.length > 0,
    queryFn: async (): Promise<Record<string, bigint>> => {
      const { readStockHoldings } = await import(
        "@/helpers/tokenizedStockTrade/holdingsRead"
      );
      const holdings = await readStockHoldings({
        owner: owner ?? "",
        tokens: stocks.map(({ contractAddress, symbol }) => ({
          contractAddress,
          iconUrl: null,
          name: symbol,
          symbol
        }))
      });

      return Object.fromEntries(
        holdings.map(({ balance, token }) => [
          token.contractAddress.toLowerCase(),
          balance
        ])
      );
    },
    queryKey: [STOCK_LOAN_WALLET_QUERY_KEY, owner?.toLowerCase(), fingerprint],
    refetchOnWindowFocus: false,
    retry: 1,
    staleTime: POSITION_STALE_MS
  });
};

/** Everything a loan step changes: balances, the loan itself and the profit. */
export const invalidateStockLoan = (queryClient: QueryClient): void => {
  for (const key of [
    STOCK_LOAN_QUERY_KEY,
    STOCK_LOAN_MARKET_QUERY_KEY,
    "stock-holdings",
    STOCK_LOAN_WALLET_QUERY_KEY,
    "stock-pnl",
    "stock-position"
  ]) {
    void queryClient.invalidateQueries({ queryKey: [key] });
  }
};

export interface StockLoanView {
  cushion: number;
  debtUsd: number;
  state: LoanState;
}

/** An open loan as the pages print it, or null without debt. */
export const viewStockLoan = (
  position: StockLoanPosition | null | undefined
): StockLoanView | null => {
  if (!position || position.debt <= 0n) {
    return null;
  }

  const cushion = loanCushion(position.health);

  return {
    cushion,
    debtUsd: usdcUnitsToNumber(position.debt),
    state: loanStateOf(cushion)
  };
};

export type StockLoanEntry =
  | { kind: "collateral" }
  | { kind: "loan"; view: StockLoanView }
  | { kind: "locked"; reason: "empty" | "full" | "paused" }
  | { kind: "offer"; limitUsd: number };

/**
 * What stands under "Your position" for one stock. Null keeps it
 * away: not a stock Aave takes, nothing held, a region it may not be offered
 * in, or terms that could not be read.
 */
export const resolveStockLoanEntry = ({
  contractAddress,
  market,
  position,
  walletAmount
}: {
  contractAddress: string;
  market: StockLoanMarket | null | undefined;
  position: StockLoanPosition | null | undefined;
  /** Token units in the wallet, not yet on Aave. */
  walletAmount: number;
}): StockLoanEntry | null => {
  const key = contractAddress.toLowerCase();
  const view = viewStockLoan(position);
  const isCollateral = Boolean(position?.collateral[key]);

  // An open loan always stays reachable, whatever Aave or the region says now.
  if (view) {
    return isCollateral || AAVE_STOCKS_RESERVE_TOKENS.includes(key)
      ? { kind: "loan", view }
      : null;
  }

  // Shares left there without a loan can always be taken back out.
  const collateralOnly: StockLoanEntry | null = isCollateral
    ? { kind: "collateral" }
    : null;
  const stock = market?.stocks[key];

  if (!market || !stock || !market.isRegionAllowed) {
    return collateralOnly;
  }

  if (!(walletAmount > 0) && !isCollateral) {
    return null;
  }

  if (stock.isPaused || !market.isBorrowable) {
    return collateralOnly ?? { kind: "locked", reason: "paused" };
  }

  const addable = stock.isSuppliable
    ? Math.min(walletAmount, stock.capLeft)
    : 0;

  if (!isCollateral && !(addable > 0)) {
    return { kind: "locked", reason: "full" };
  }

  if (market.availableUsdc < MIN_POOL_USDC) {
    return collateralOnly ?? { kind: "locked", reason: "empty" };
  }

  // However little that is, the buttons stay: a holder who finds none cannot
  // tell a small position from a feature that is missing.
  return {
    kind: "offer",
    limitUsd: safeBorrowLimit({
      availableUsdc: market.availableUsdc,
      collateral: [
        ...loanCollateralOf(position, market),
        { ...stock, amount: addable }
      ],
      debt: 0
    })
  };
};

/**
 * The same for one stock's page, with the two reads it needs. "pending" keeps its
 * place until both have answered, unless Aave offered nothing here last time.
 */
export const useStockLoanEntry = (
  owner: string | null | undefined,
  contractAddress: string,
  walletAmount: number | null
): StockLoanEntry | { kind: "pending" } | null => {
  const { data: position, isLoading: isPositionLoading } =
    useShownStockLoanPosition(owner);
  const isListed = AAVE_STOCKS_RESERVE_TOKENS.includes(
    contractAddress.toLowerCase()
  );
  const holds =
    (walletAmount ?? 0) > 0 ||
    Boolean(position?.collateral[contractAddress.toLowerCase()]);
  const { data: market, isLoading: isMarketLoading } = useStockLoanMarket(
    Boolean(owner) && isListed && holds
  );

  return useMemo(() => {
    if (walletAmount === null) {
      return null;
    }

    const { canBorrow, isKnown } = recallStockLoanTerms();
    const isWaiting =
      isListed &&
      (isPositionLoading || isMarketLoading) &&
      (canBorrow || !isKnown);

    // A loan that could not be read is the sheet's to report. The shares in the
    // wallet are known, and so is what they bring in.
    return (
      (isPositionLoading
        ? null
        : resolveStockLoanEntry({
            contractAddress,
            market,
            position,
            walletAmount
          })) ?? (isWaiting ? { kind: "pending" } : null)
    );
  }, [
    contractAddress,
    isListed,
    isMarketLoading,
    isPositionLoading,
    market,
    position,
    walletAmount
  ]);
};
