import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { Address, Hex, WalletClient } from "viem";
import { useAccount, useConfig } from "wagmi";
import {
  AMOUNT_WELL_CLASS,
  AmountFigure,
  AmountInput,
  focusWellInput,
  QUICK_AMOUNT_PERCENTS,
  QuickAmounts,
  SheetDetailRow,
  SwapSidesButton,
  sanitizeAmountInput,
  TradeNotice,
  WellSeam,
  WellValue
} from "@/components/Shared/MoneySheet/AmountParts";
import Button from "@/components/Shared/UI/Button";
import { useIsDialogLeaving } from "@/components/Shared/UI/DialogPresence";
import { WALLET_ERRORS } from "@/data/errors";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { formatStockPercent } from "@/helpers/intl/formatStockPercent";
import isUserRejectedError from "@/helpers/isUserRejectedError";
import { QUOTE_ONLY_ADDRESS } from "@/helpers/quoteOnlyAddress";
import { AAVE_STOCKS_RESERVE_TOKENS } from "@/helpers/stockLoan/market";
import { singleOfferUsd } from "@/helpers/stockLoan/offers";
import { stockUnitsToNumber } from "@/helpers/stockLoan/position";
import {
  DAILY_HP_CLAIM_QUERY_KEY,
  reportDailyHpStockTradeWithRetry
} from "@/helpers/supabase/dailyHpClaim";
import {
  formatStockSymbol,
  STOCK_ADD_ETH_PATH,
  STOCK_ADD_USDC_PATH
} from "@/helpers/tokenizedStocks";
import {
  BASE_CHAIN_ID,
  BASE_ETH_SYMBOL,
  BASE_USDC_SYMBOL,
  STOCK_TRADE_GAS_RESERVE_WEI
} from "@/helpers/tokenizedStockTrade/chain";
import {
  STOCK_TOKEN_DEFAULT_DECIMALS,
  type StockHolding
} from "@/helpers/tokenizedStockTrade/holdings";
import type { RelayStepTransaction } from "@/helpers/tokenizedStockTrade/relayTradeApi";
import {
  quoteBestStockSwap,
  type StockTradeQuote
} from "@/helpers/tokenizedStockTrade/stockTradeQuotes";
import {
  coversStockTradeAmount,
  findRecentStockTradeTxHash,
  formatStockTradeMaxAmount,
  parseStockTradeAmount,
  readErc20Allowance,
  readStockTradeBalances,
  resolveStockTradeCashDecimals,
  resolveStockTradeExecutionPriceUsd,
  resolveStockTradePriceImpactBps,
  type StockTradeBalances,
  type StockTradeCashAsset,
  type StockTradeSide,
  sendBaseStockTransaction,
  stockTradeAmountToNumber,
  waitForBaseStockTrade
} from "@/helpers/tokenizedStockTrade/swap";
import {
  awaitStepWithOnChainFallback,
  extractApproveSpender,
  isTradeBalanceSettled
} from "@/helpers/tokenizedStockTrade/tradeExecution";
import {
  buildStockTradeSteps,
  stockTradeStepForPhase
} from "@/helpers/tokenizedStockTrade/tradeProgress";
import type { StockTradeReceipt } from "@/helpers/tokenizedStockTrade/tradeReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import useHandleWrongNetwork from "@/hooks/useHandleWrongNetwork";
import { useLocale } from "@/hooks/useLocale";
import useOwnerWalletHydration from "@/hooks/useOwnerWalletHydration";
import {
  STOCK_LOAN_WALLET_QUERY_KEY,
  useStockLoanMarket,
  useStockLoanPosition
} from "@/hooks/useStockLoan";
import { clearStoredStockPnl } from "@/hooks/useStockPnl";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useStockLoanModalStore } from "@/store/non-persisted/modal/useStockLoanModalStore";
import useWalletRequestStore, {
  dropWalletRequest
} from "@/store/non-persisted/wallet/useWalletRequestStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import AssetSelect from "./AssetSelect";
import TokenizedStockTradeProgress from "./TokenizedStockTradeProgress";
import TokenizedStockTradeReceipt from "./TokenizedStockTradeReceipt";
import {
  AssetChip,
  SheetDisclaimer,
  SheetTabs,
  USDC_ICON_URL
} from "./TradeSheetParts";

const QUOTE_DEBOUNCE_MS = 350;
const SWAP_QUOTE_MAX_AGE_MS = 45_000;

/** What to try without a balance to take a share of. */
const PRESET_AMOUNTS = {
  eth: [0.01, 0.05, 0.1, 0.5],
  shares: [1, 2, 5, 10],
  usdc: [20, 50, 100, 500]
} as const;

/** Six figures that matter, as the field takes them: "0.723613". */
const toAmountText = (units: number, maxDecimals: number): string => {
  if (!(Number.isFinite(units) && units > 0)) {
    return "";
  }

  const digits = Math.min(
    maxDecimals,
    12,
    Math.max(2, 5 - Math.floor(Math.log10(units)))
  );
  const scale = 10 ** digits;

  return (Math.floor(units * scale) / scale)
    .toFixed(digits)
    .replace(/\.?0+$/, "");
};

/**
 * `preparing` covers the wallet handshake and the executable quote fetch before
 * the trade knows which of the two signed steps it takes. `approved` holds the
 * swap step after an ERC-20 approval lands so the user can tap once with a
 * fresh gesture to trigger the second wallet redirect cleanly on mobile & web.
 */
type TradePhase = "approved" | "approving" | "idle" | "preparing" | "swapping";

interface PendingSwapContext {
  amountIn: bigint;
  cashAsset: StockTradeCashAsset;
  executionQuote: StockTradeQuote;
  includesApproval: boolean;
  preTradeTokenBalance: bigint | null;
  quotedAt: number;
  side: StockTradeSide;
  swapStep: RelayStepTransaction;
  walletClient: WalletClient;
}

/**
 * The cash assets carry their own marks rather than falling back to a bare
 * symbol. They are local files so the panel costs no third-party request to
 * paint, which matters because this is the one row a user reads before signing.
 */
const CASH_ASSET_ICONS: Record<StockTradeCashAsset, string> = {
  eth: "/tokens/eth.svg",
  usdc: USDC_ICON_URL
};

/** Provider names are brands: never translated. */
const STOCK_QUOTE_SOURCE_NAMES: Record<StockTradeQuote["source"], string> = {
  kyberswap: "KyberSwap",
  lifi: "LI.FI",
  paraswap: "ParaSwap",
  relay: "Relay",
  uniswap: "Uniswap",
  zerox: "0x"
};

/**
 * The price impact is the one number on the sheet that argues against the
 * trade, so it is coloured rather than printed in the body colour: a hair of
 * drift is noise, one percent is worth reading, and past a few percent the fill
 * is expensive.
 *
 * Read as a magnitude: the impact is signed, and a wrapper trading under the
 * share it tracks is as much worth reading about as one trading over it.
 */
const PRICE_IMPACT_WARNING_BPS = 100;
const PRICE_IMPACT_DANGER_BPS = 300;
/**
 * Past this, the gap is the pool, not slippage: BMNRc's Base pool paid about
 * $35 a share for a position the portfolio values at its $230 NAV. The sheet
 * then says why its number and the portfolio's disagree.
 */
const SHALLOW_POOL_NOTICE_BPS = 1000;

type PriceImpactTone = "danger" | "neutral" | "warning";

const PRICE_IMPACT_TONE_CLASS: Record<PriceImpactTone, string> = {
  danger: "text-danger-text",
  neutral: "text-text-primary",
  warning: "text-warning-text"
};

const cutTo = (value: number, digits: number): number => {
  const scale = 10 ** digits;

  return Math.floor(value * scale + 1e-6) / scale;
};

const resolvePriceImpactTone = (
  priceImpactBps: number | null
): PriceImpactTone => {
  if (priceImpactBps === null) {
    return "neutral";
  }

  const magnitude = Math.abs(priceImpactBps);

  if (magnitude >= PRICE_IMPACT_DANGER_BPS) {
    return "danger";
  }

  return magnitude >= PRICE_IMPACT_WARNING_BPS ? "warning" : "neutral";
};

interface CashAssetChipProps {
  onChange: (cashAsset: StockTradeCashAsset) => void;
  options: {
    icon: string;
    label: string;
    selected: boolean;
    value: StockTradeCashAsset;
  }[];
}

/**
 * The cash side of the pair, and always a picker: Relay settles native ETH
 * itself, wrapping it inside its own route, so both assets route for every
 * token there is no longer a token with only one to choose.
 */
const CashAssetChip = ({ onChange, options }: CashAssetChipProps) => {
  const { t } = useLocale();

  return (
    <AssetSelect
      ariaLabel={t("tokenizedStock.trade.cashAssetAria")}
      onChange={(value) => onChange(value as StockTradeCashAsset)}
      options={options}
      optionsClassName="w-44"
    />
  );
};

interface TokenizedStockTradePanelProps {
  contractAddress: string;
  /** False when Base has no indexed liquidity pool for this token yet. */
  hasLiquidity?: boolean;
  /** Catalog artwork for the stock side of the pair; USDC has none. */
  iconUrl?: string | null;
  initialSide: StockTradeSide;
  /** The company, for a shared receipt. */
  name: string;
  onClose: () => void;
  /**
   * The published per-share price, which is what restates the received amount
   * in dollars. Null for a token the catalog cannot price, and the receive row
   * then keeps its bare number rather than inventing a value.
   */
  priceUsd: number | null;
  symbol: string;
}

const TokenizedStockTradePanel = ({
  contractAddress,
  hasLiquidity = true,
  iconUrl,
  initialSide,
  name,
  onClose,
  priceUsd,
  symbol
}: TokenizedStockTradePanelProps) => {
  const { locale, t } = useLocale();
  const { address, isConnected, isConnecting, isReconnecting } = useAccount();
  const navigate = useNavigate();
  const config = useConfig();
  const handleWrongNetwork = useHandleWrongNetwork();
  const { setShowAuthModal } = useAuthModalStore();
  const { currentAccount } = useAccountStore();
  const { openLoan } = useStockLoanModalStore();
  const { data: loanPosition } = useStockLoanPosition(address);
  const queryClient = useQueryClient();

  const token = contractAddress as Address;
  const displaySymbol = formatStockSymbol(symbol);
  const ownerAddress = currentAccount?.owner as Address | undefined;
  const isWalletHydrating = useOwnerWalletHydration(ownerAddress);
  /** A member's wallet may be back in a moment; a visitor has none to wait for. */
  const isWalletWaiting =
    !address &&
    Boolean(ownerAddress) &&
    (isWalletHydrating || isConnecting || isReconnecting);

  const [side, setSide] = useState<StockTradeSide>(initialSide);
  /**
   * What the wallet settles in. USDC stays the default: it is the asset the
   * pools quote in, so it is the only one that can fill in a single hop, and it
   * is what a user arriving from the card is most likely to hold.
   */
  const [cashAsset, setCashAsset] = useState<StockTradeCashAsset>("usdc");
  const [amountInput, setAmountInput] = useState("");
  const [quote, setQuote] = useState<StockTradeQuote | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  /** What one share cost in the last answer, to go by until the next one. */
  const [lastPrice, setLastPrice] = useState<{
    cashAsset: StockTradeCashAsset;
    perShare: number;
  } | null>(null);
  const [balances, setBalances] = useState<StockTradeBalances | null>(null);
  const [phase, setPhase] = useState<TradePhase>("idle");
  // Asked while the purchase is under way, so its receipt knows from the start
  // whether the new shares could bring in USDC.
  const { data: loanMarket } = useStockLoanMarket(
    side === "buy" &&
      phase !== "idle" &&
      AAVE_STOCKS_RESERVE_TOKENS.includes(contractAddress.toLowerCase())
  );
  /**
   * What a filled order left behind, kept so the modal can outlive the trade
   * instead of closing on it. Both amounts are formatted at the moment they are
   * stored: the quote keeps ticking afterwards, and a receipt that read them
   * back out of live state would reprint the order as something the user never
   * signed.
   */
  const [receipt, setReceipt] = useState<StockTradeReceipt | null>(null);
  /**
   * Whether this attempt has taken an approval. The quote on screen cannot answer
   * this: it names no steps, and the balance refresh at the end of the flow is
   * about to replace it. A stepper that re-derived its list then would drop the
   * step the user just signed.
   */
  const [didApprove, setDidApprove] = useState(false);
  const [pendingSwap, setPendingSwap] = useState<PendingSwapContext | null>(
    null
  );
  const [isContinuingSwap, setIsContinuingSwap] = useState(false);
  const tradeAbortRef = useRef<AbortController | null>(null);

  const isSheetLeaving = useIsDialogLeaving();

  // Closing the sheet is the way out of a trade, so it has to be a real one: at
  // the tap, not once the sheet has finished leaving.
  useEffect(() => {
    if (isSheetLeaving) {
      return;
    }

    return () => {
      if (tradeAbortRef.current) {
        tradeAbortRef.current.abort();
        dropWalletRequest();
      }
    };
  }, [isSheetLeaving]);

  // They all have eight. Going by eighteen until the wallet was read, and for
  // good when that read failed, made a dollar's worth out of a million shares.
  const tokenDecimals = balances?.tokenDecimals ?? STOCK_TOKEN_DEFAULT_DECIMALS;
  const cashDecimals = resolveStockTradeCashDecimals(cashAsset);
  const cashSymbol = cashAsset === "eth" ? BASE_ETH_SYMBOL : BASE_USDC_SYMBOL;
  const payDecimals = side === "buy" ? cashDecimals : tokenDecimals;
  const receiveDecimals = side === "buy" ? tokenDecimals : cashDecimals;
  const paySymbol = side === "buy" ? cashSymbol : displaySymbol;
  const receiveSymbol = side === "buy" ? displaySymbol : cashSymbol;
  /** Only the stock leg of the pair carries artwork; the cash side shows a symbol. */
  const payAssetIconUrl = side === "buy" ? null : iconUrl;
  const receiveAssetIconUrl = side === "buy" ? iconUrl : null;
  /** The cash leg, whichever row it currently sits on, and so the one that picks. */
  const isPayLegCash = side === "buy";
  const otherSide: StockTradeSide = side === "buy" ? "sell" : "buy";
  const switchSideAriaLabel = formatTranslation(
    otherSide === "buy"
      ? t("tokenizedStock.trade.buyAria")
      : t("tokenizedStock.trade.sellAria"),
    { symbol: displaySymbol }
  );

  const amountIn = useMemo(
    () => parseStockTradeAmount(amountInput, payDecimals),
    [amountInput, payDecimals]
  );

  /** Shares Aave holds for this wallet: owned, but not in reach of a sale. */
  const lockedShares = stockUnitsToNumber(
    loanPosition?.collateral[contractAddress.toLowerCase()]?.amount ?? 0n
  );

  const refreshBalances = useCallback(async () => {
    if (!address) {
      return;
    }

    try {
      setBalances(await readStockTradeBalances({ owner: address, token }));
    } catch {
      // A throttled read must not block the trade: the wallet still enforces it.
    }
  }, [address, token]);

  useEffect(() => {
    void refreshBalances();
  }, [refreshBalances]);

  useEffect(() => {
    if (!amountIn) {
      setQuote(null);
      setIsQuoting(false);
      return;
    }

    let isCancelled = false;
    setIsQuoting(true);

    const timeoutId = setTimeout(() => {
      const resolveQuote = async () => {
        /**
         * Relay routes across venues, versions and hops, so a ticker like
         * `$WENc` is priced through a `USDC -> WETH -> share` path even though
         * no direct USDC pool of its own is deep enough.
         *
         * This is the preview, not the trade: the amount changes on every
         * keystroke, so it asks for an indicative quote — priced, without
         * calldata. Relay's own guidance is to spend executable quotes only on a
         * committed trade, which `handleTrade` does.
         */
        const bestQuote = await quoteBestStockSwap({
          // A price needs an address, not a signature: a visitor sees it too.
          account: address ?? QUOTE_ONLY_ADDRESS,
          amountIn,
          cashAsset,
          indicative: true,
          payDecimals,
          receiveDecimals,
          side,
          token
        });

        if (isCancelled) {
          return;
        }

        setQuote(bestQuote);

        const paid = stockTradeAmountToNumber(amountIn, payDecimals);
        const received = bestQuote
          ? stockTradeAmountToNumber(bestQuote.amountOut, receiveDecimals)
          : 0;

        if (paid > 0 && received > 0) {
          setLastPrice({
            cashAsset,
            perShare: side === "buy" ? paid / received : received / paid
          });
        }
      };

      resolveQuote()
        .catch(() => {
          if (!isCancelled) {
            setQuote(null);
          }
        })
        .finally(() => {
          if (!isCancelled) {
            setIsQuoting(false);
          }
        });
    }, QUOTE_DEBOUNCE_MS);

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
    };
  }, [address, amountIn, cashAsset, side, token]);

  const isQuoteFresh = quote !== null && quote.amountIn === amountIn;
  /**
   * What comes back. Until the pools have answered it goes by the last price
   * they gave, or the published one: the figure follows the typing and then
   * settles, instead of turning into a grey block at every key.
   */
  const isEstimating = amountIn !== null && !isQuoteFresh && isQuoting;
  const receiveAmount = (() => {
    if (amountIn === null) {
      return null;
    }

    if (isQuoteFresh && quote) {
      return stockTradeAmountToNumber(quote.amountOut, receiveDecimals);
    }

    const perShare =
      lastPrice?.cashAsset === cashAsset
        ? lastPrice.perShare
        : cashAsset === "usdc"
          ? priceUsd
          : null;

    if (!(isEstimating && perShare)) {
      return null;
    }

    const paid = stockTradeAmountToNumber(amountIn, payDecimals);

    return side === "buy" ? paid / perShare : paid * perShare;
  })();
  /**
   * ETH also pays the network fee, so what a trade may spend is the balance less
   * the reserve. Handing the raw balance to "Max" would build an order the wallet
   * could not send.
   */
  const availableEthWei =
    balances === null
      ? null
      : balances.ethWei > STOCK_TRADE_GAS_RESERVE_WEI
        ? balances.ethWei - STOCK_TRADE_GAS_RESERVE_WEI
        : 0n;
  const payBalance =
    side === "buy"
      ? cashAsset === "eth"
        ? availableEthWei
        : (balances?.usdcBalance ?? null)
      : (balances?.tokenBalance ?? null);
  const hasEnoughPay = coversStockTradeAmount(payBalance, amountIn);
  const hasGasForTrade =
    balances === null || balances.ethWei >= STOCK_TRADE_GAS_RESERVE_WEI;
  const isTradeBusy = phase !== "idle";
  const canTrade =
    isConnected &&
    Boolean(address) &&
    amountIn !== null &&
    isQuoteFresh &&
    !isQuoting &&
    hasEnoughPay &&
    hasGasForTrade &&
    !isTradeBusy;

  const handleSideChange = (nextSide: StockTradeSide) => {
    if (nextSide === side) {
      return;
    }

    hapticSelection();
    setSide(nextSide);
    setQuote(null);
    // Paying in ETH allows eighteen decimals where a share allows eight.
    const nextDecimals = nextSide === "buy" ? cashDecimals : tokenDecimals;
    // The amount goes over with its coin: $250 worth stays $250 worth, and does
    // not become 250 shares.
    setAmountInput((previous) =>
      receiveAmount === null
        ? sanitizeAmountInput(previous, nextDecimals)
        : toAmountText(receiveAmount, nextDecimals)
    );
  };

  const handleCashAssetChange = (nextCashAsset: StockTradeCashAsset) => {
    if (nextCashAsset === cashAsset) {
      return;
    }

    hapticSelection();
    setCashAsset(nextCashAsset);
    setQuote(null);
    /**
     * The typed amount is capped to the decimals of whatever it is denominated
     * in, so switching assets has to re-cut it: "1.2345678" is a valid ETH
     * amount but not a valid USDC one.
     */
    setAmountInput((previous) =>
      sanitizeAmountInput(
        previous,
        resolveStockTradeCashDecimals(nextCashAsset)
      )
    );
  };

  const cashAssetOptions = useMemo(
    () => [
      {
        icon: CASH_ASSET_ICONS.usdc,
        label: BASE_USDC_SYMBOL,
        selected: cashAsset === "usdc",
        value: "usdc" as StockTradeCashAsset
      },
      {
        icon: CASH_ASSET_ICONS.eth,
        label: BASE_ETH_SYMBOL,
        selected: cashAsset === "eth",
        value: "eth" as StockTradeCashAsset
      }
    ],
    [cashAsset]
  );

  /**
   * Shares of the balance for whoever has one, round sums for everyone else: a
   * visitor cannot take a quarter of nothing. Until a wallet has been read its
   * chips stay on screen, disabled, so the row does not jump in once it has.
   */
  const isBalanceKnown = payBalance !== null;
  const hasPresets = address ? payBalance === 0n : !isWalletWaiting;
  const quickAmounts = useMemo(() => {
    if (hasPresets) {
      const amounts =
        side === "sell" ? PRESET_AMOUNTS.shares : PRESET_AMOUNTS[cashAsset];

      return amounts.map((value) => ({
        label: formatLocaleNumber(
          value,
          side === "buy" && cashAsset === "usdc"
            ? {
                currency: "USD",
                maximumFractionDigits: 0,
                style: "currency"
              }
            : {},
          locale
        ),
        value: String(value)
      }));
    }

    const balance = payBalance ?? 0n;

    return [
      ...QUICK_AMOUNT_PERCENTS.map((percent) => ({
        label: formatLocaleNumber(percent / 100, { style: "percent" }, locale),
        value: formatStockTradeMaxAmount(
          (balance * BigInt(percent)) / 100n,
          payDecimals
        )
      })),
      {
        label: t("tokenizedStock.trade.maxButton"),
        value: formatStockTradeMaxAmount(balance, payDecimals)
      }
    ];
  }, [cashAsset, hasPresets, locale, payBalance, payDecimals, side, t]);

  const handleQuickAmountClick = (value: string) => {
    hapticSelection();
    setAmountInput(value);
  };

  const handleManageCollateral = () => {
    hapticSelection();
    onClose();
    openLoan({ contractAddress, tab: "collateral" });
  };

  const handleConnectClick = () => {
    hapticSelection();
    onClose();
    setShowAuthModal(true, "login");
  };

  /** To our own bridge, with what is missing already picked. */
  const handleAddFunds = (needsEth: boolean) => {
    hapticSelection();
    onClose();
    navigate(needsEth ? STOCK_ADD_ETH_PATH : STOCK_ADD_USDC_PATH);
  };

  const finalizeSettledSwap = useCallback(
    ({
      amountIn: settledAmountIn,
      cashAsset: settledCashAsset,
      executionQuote,
      includesApproval,
      side: settledSide,
      swapHash
    }: {
      amountIn: bigint;
      cashAsset: StockTradeCashAsset;
      executionQuote: StockTradeQuote;
      includesApproval: boolean;
      side: StockTradeSide;
      swapHash: Hex | null;
    }) => {
      useWalletRequestStore.setState({ request: null });

      const lensAddress = currentAccount?.address?.toLowerCase();

      if (lensAddress) {
        void (async () => {
          const effectiveHash =
            swapHash ??
            (address
              ? await findRecentStockTradeTxHash({
                  owner: address,
                  side: settledSide,
                  tokenAddress: contractAddress as Address
                })
              : null);

          if (!effectiveHash) {
            return;
          }

          if (!swapHash) {
            setReceipt((previous) =>
              previous && !previous.hash
                ? { ...previous, hash: effectiveHash }
                : previous
            );
          }

          const status = await reportDailyHpStockTradeWithRetry(effectiveHash);
          queryClient.setQueryData(
            [DAILY_HP_CLAIM_QUERY_KEY, lensAddress],
            status
          );
          void queryClient.invalidateQueries({
            queryKey: [DAILY_HP_CLAIM_QUERY_KEY]
          });
        })().catch(() => {
          // Not signed in to Lens, or the check failed: the trade still stands.
        });
      }

      const settledCashDecimals =
        resolveStockTradeCashDecimals(settledCashAsset);
      const settledCashSymbol =
        settledCashAsset === "eth" ? BASE_ETH_SYMBOL : BASE_USDC_SYMBOL;
      const settledPayDecimals =
        settledSide === "buy" ? settledCashDecimals : tokenDecimals;
      const settledReceiveDecimals =
        settledSide === "buy" ? tokenDecimals : settledCashDecimals;
      const cashLeg =
        settledSide === "buy" ? settledAmountIn : executionQuote.amountOut;
      const tokenLeg =
        settledSide === "buy" ? executionQuote.amountOut : settledAmountIn;
      const executionPriceUsd =
        settledCashAsset === "usdc"
          ? resolveStockTradeExecutionPriceUsd({
              amountIn: settledAmountIn,
              amountOut: executionQuote.amountOut,
              payDecimals: settledPayDecimals,
              receiveDecimals: settledReceiveDecimals,
              side: settledSide
            })
          : null;

      setPendingSwap(null);
      setIsContinuingSwap(false);
      setReceipt({
        cashAmount: stockTradeAmountToNumber(cashLeg, settledCashDecimals),
        cashAsset: settledCashAsset,
        cashSymbol: settledCashSymbol,
        hash: swapHash ?? "",
        includesApproval,
        side: settledSide,
        symbol: displaySymbol,
        tokenAmount: stockTradeAmountToNumber(tokenLeg, tokenDecimals),
        unitPriceUsd: executionPriceUsd
      });
      setPhase("idle");

      const tradedContractLower = contractAddress.toLowerCase();
      queryClient.setQueriesData<StockHolding[]>(
        { queryKey: ["stock-holdings"] },
        (previous) => {
          if (!Array.isArray(previous)) {
            return previous;
          }
          return previous.map((row) => {
            if (
              row.token.contractAddress.toLowerCase() !== tradedContractLower
            ) {
              return row;
            }
            const nextBalance =
              settledSide === "buy"
                ? row.balance + tokenLeg
                : row.balance > tokenLeg
                  ? row.balance - tokenLeg
                  : 0n;
            return { ...row, balance: nextBalance };
          });
        }
      );

      if (address) {
        clearStoredStockPnl(address);
      }
      void queryClient.invalidateQueries({ queryKey: ["stock-holdings"] });
      void queryClient.invalidateQueries({ queryKey: ["stock-position"] });
      void queryClient.invalidateQueries({
        queryKey: [STOCK_LOAN_WALLET_QUERY_KEY]
      });
      void queryClient.invalidateQueries({ queryKey: ["stock-pnl"] });

      window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["stock-holdings"] });
        void queryClient.invalidateQueries({ queryKey: ["stock-position"] });
        void queryClient.invalidateQueries({ queryKey: ["stock-pnl"] });
      }, 4000);

      void refreshBalances();
    },
    [
      address,
      contractAddress,
      currentAccount?.address,
      displaySymbol,
      queryClient,
      refreshBalances,
      tokenDecimals
    ]
  );

  const runSwapStep = useCallback(
    async (context: PendingSwapContext, signal: AbortSignal) => {
      if (!address) {
        throw new Error(WALLET_ERRORS.NO_ACTIVE_CONNECTION);
      }

      setPhase("swapping");

      const { hash } = await awaitStepWithOnChainFallback({
        checkSettledOnChain: async () => {
          if (context.preTradeTokenBalance === null) {
            return false;
          }

          const fresh = await readStockTradeBalances({ owner: address, token });

          return isTradeBalanceSettled({
            postTradeTokenBalance: fresh.tokenBalance,
            preTradeTokenBalance: context.preTradeTokenBalance,
            side: context.side
          });
        },
        sendAndConfirm: async () => {
          const txHash = await sendBaseStockTransaction(context.walletClient, {
            data: context.swapStep.data,
            to: context.swapStep.to,
            value: context.swapStep.value
          });

          await waitForBaseStockTrade(txHash);
          return txHash;
        },
        signal
      });

      finalizeSettledSwap({
        amountIn: context.amountIn,
        cashAsset: context.cashAsset,
        executionQuote: context.executionQuote,
        includesApproval: context.includesApproval,
        side: context.side,
        swapHash: hash
      });
    },
    [address, finalizeSettledSwap, token]
  );

  const handleContinueSwap = async () => {
    if (!pendingSwap || !address || isContinuingSwap) {
      return;
    }

    hapticSelection();
    setIsContinuingSwap(true);
    tradeAbortRef.current?.abort();
    const controller = new AbortController();
    tradeAbortRef.current = controller;

    try {
      let nextContext = pendingSwap;

      // Refresh stale calldata if the user took a while returning from the wallet.
      if (Date.now() - pendingSwap.quotedAt > SWAP_QUOTE_MAX_AGE_MS) {
        const freshQuote = await quoteBestStockSwap({
          account: address,
          amountIn: pendingSwap.amountIn,
          cashAsset: pendingSwap.cashAsset,
          payDecimals,
          receiveDecimals,
          side: pendingSwap.side,
          token
        });
        const freshSwapStep = freshQuote?.steps.at(-1);

        if (freshQuote && freshSwapStep) {
          nextContext = {
            ...pendingSwap,
            executionQuote: freshQuote,
            quotedAt: Date.now(),
            swapStep: freshSwapStep
          };
          setPendingSwap(nextContext);
        }
      }

      await runSwapStep(nextContext, controller.signal);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      console.error("[StockTrade] Swap step failed after approval", error);

      if (isUserRejectedError(error)) {
        // Keep the user on the approved handoff screen so they can retry step 2
        // without repeating the approval.
        setPhase("approved");
        errorToast(error);
      } else {
        toast.error(t("tokenizedStock.trade.approvalDoneSwapFailed"), {
          id: "error"
        });
        setPhase("approved");
      }
    } finally {
      setIsContinuingSwap(false);
    }
  };

  const handleTrade = async () => {
    if (!(address && amountIn && isQuoteFresh && quote)) {
      return;
    }

    hapticSelection();
    setDidApprove(false);
    setPendingSwap(null);
    setPhase("preparing");

    tradeAbortRef.current?.abort();
    const controller = new AbortController();
    tradeAbortRef.current = controller;

    let approvalLanded = false;

    try {
      await handleWrongNetwork({
        chainId: BASE_CHAIN_ID,
        forceOwnerWallet: true
      });

      const walletClient = await getWalletClientWithRetry(config, {
        chainId: BASE_CHAIN_ID
      });

      if (!walletClient?.account) {
        throw new Error(WALLET_ERRORS.NO_ACTIVE_CONNECTION);
      }

      let preTradeTokenBalance = balances?.tokenBalance ?? null;

      if (preTradeTokenBalance === null) {
        const snapshot = await readStockTradeBalances({
          owner: address,
          token
        }).catch(() => null);
        preTradeTokenBalance = snapshot?.tokenBalance ?? null;
      }

      const executionQuote = await quoteBestStockSwap({
        account: address,
        amountIn,
        cashAsset,
        payDecimals,
        receiveDecimals,
        side,
        token
      });

      if (!executionQuote) {
        throw new Error("Missing trade quote");
      }

      if (executionQuote.amountIn !== amountIn) {
        throw new Error("Quote is stale");
      }

      const steps = executionQuote.steps;

      if (steps.length === 0) {
        throw new Error("Missing trade quote");
      }

      const approvalSteps = steps.slice(0, -1);
      const swapStep = steps[steps.length - 1];
      const includesApproval = approvalSteps.length > 0;

      for (const approvalStep of approvalSteps) {
        setPhase("approving");
        setDidApprove(true);

        const spender = extractApproveSpender(approvalStep.data);

        await awaitStepWithOnChainFallback({
          checkSettledOnChain: async () => {
            if (!spender) {
              return false;
            }

            const allowance = await readErc20Allowance({
              owner: address,
              spender,
              token: approvalStep.to
            });

            return allowance >= amountIn;
          },
          sendAndConfirm: async () => {
            const hash = await sendBaseStockTransaction(walletClient, {
              data: approvalStep.data,
              to: approvalStep.to,
              value: approvalStep.value
            });

            await waitForBaseStockTrade(hash);
            return hash;
          },
          signal: controller.signal
        });

        approvalLanded = true;
        useWalletRequestStore.setState({ request: null });
      }

      const swapContext: PendingSwapContext = {
        amountIn,
        cashAsset,
        executionQuote,
        includesApproval,
        preTradeTokenBalance,
        quotedAt: Date.now(),
        side,
        swapStep,
        walletClient
      };

      if (includesApproval) {
        // Pause on step 2 so the user taps once with a fresh gesture; browsers
        // silently block a second wallet deep-link fired after an async wait.
        setPendingSwap(swapContext);
        setPhase("approved");
        return;
      }

      await runSwapStep(swapContext, controller.signal);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      console.error("[StockTrade] Trade failed", error);

      if (approvalLanded && !isUserRejectedError(error)) {
        toast.error(t("tokenizedStock.trade.approvalDoneSwapFailed"), {
          id: "error"
        });
      } else {
        errorToast(error);
      }

      setPhase("idle");
    } finally {
      setIsContinuingSwap(false);
    }
  };

  /**
   * Percent style rather than a bare number: it carries the sign and puts it on
   * the correct side per locale, so an impact of "0.01" reads as "0.01%" in
   * English and "%0,01" in Turkish instead of as a mystery quantity. The sign is
   * kept — a fill that gave up more than it got back has to read as the loss it
   * is, which is exactly the case a row reading "0.01%" was hiding.
   */
  const priceImpactBps = useMemo(
    () =>
      quote === null
        ? null
        : resolveStockTradePriceImpactBps({
            amountIn: quote.amountIn,
            amountOut: quote.amountOut,
            cashAsset,
            navPriceUsd: priceUsd,
            payDecimals,
            receiveDecimals,
            side
          }),
    [cashAsset, payDecimals, priceUsd, quote, receiveDecimals, side]
  );

  const priceImpactPercent =
    priceImpactBps === null
      ? null
      : formatStockPercent(priceImpactBps / 100, locale, { minDigits: 0 });

  const priceImpactTone = resolvePriceImpactTone(priceImpactBps);

  /**
   * The row is only rendered when the price behind it exists. Without a
   * published price there is nothing to measure the fill against, and a row
   * that cannot be measured would have to print either a reassuring "0.00%" or
   * a dash where every other row shows a number — both of which read as "this
   * trade is fine". The same goes for an ETH leg, whose dollars need an ETH rate
   * this app has no feed for.
   */
  const hasPriceImpactBasis =
    cashAsset === "usdc" && priceUsd !== null && priceUsd > 0;

  /**
   * What one share costs in this quote, whichever way the trade goes: "1 USDC =
   * 0.002894 $AAPLc" is right, but no one thinks of a price that way round.
   */
  const unitPriceLabel = useMemo(() => {
    if (!(quote && amountIn) || !isQuoteFresh) {
      return null;
    }

    const received = stockTradeAmountToNumber(quote.amountOut, receiveDecimals);
    const paid = stockTradeAmountToNumber(amountIn, payDecimals);

    if (!(paid > 0) || !(received > 0)) {
      return null;
    }

    return `${formatLocaleNumber(
      side === "buy" ? paid / received : received / paid,
      cashAsset === "usdc"
        ? { maximumFractionDigits: 2, minimumFractionDigits: 2 }
        : { maximumFractionDigits: 6 },
      locale
    )} ${cashSymbol}`;
  }, [
    amountIn,
    cashAsset,
    cashSymbol,
    isQuoteFresh,
    locale,
    payDecimals,
    quote,
    receiveDecimals,
    side
  ]);

  /**
   * The shares restated in dollars, under them on either side of the trade. The
   * line is there before there is an amount: the sheet has one height from the
   * first frame to the quote, so the button never moves from under a finger.
   */
  const stockValueLabel = useMemo(() => {
    if (priceUsd === null) {
      return null;
    }

    const shares =
      side === "buy"
        ? (receiveAmount ?? 0)
        : stockTradeAmountToNumber(amountIn ?? 0n, payDecimals);

    return formatTranslation(t("tokenizedStock.trade.receiveValueUsd"), {
      value: formatStockCurrency(shares * priceUsd, locale, {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
      })
    });
  }, [amountIn, locale, payDecimals, priceUsd, receiveAmount, side, t]);
  const stockValue =
    stockValueLabel === null ? null : <WellValue>{stockValueLabel}</WellValue>;
  const sideLabel = formatTranslation(
    t(side === "buy" ? "tokenizedStock.buy" : "tokenizedStock.sell"),
    { symbol: displaySymbol }
  );

  if (receipt) {
    return (
      <TokenizedStockTradeReceipt
        cashIconUrl={
          CASH_ASSET_ICONS[
            receipt.cashSymbol === BASE_ETH_SYMBOL ? "eth" : "usdc"
          ]
        }
        iconUrl={iconUrl}
        loanUsd={
          receipt.side === "buy" && loanPosition?.debt === 0n
            ? singleOfferUsd(loanMarket, contractAddress, receipt.tokenAmount)
            : 0
        }
        name={name}
        onBorrow={() => {
          hapticSelection();
          onClose();
          openLoan({ contractAddress, tab: "borrow" });
        }}
        onClose={onClose}
        receipt={receipt}
      />
    );
  }

  /**
   * The stepper only takes over once the trade knows which signed step it is on.
   * `preparing` keeps the form so the button can spin through the wallet
   * handshake and the allowance read without promising a step it may not take.
   */
  if (phase === "approving" || phase === "approved" || phase === "swapping") {
    return (
      <TokenizedStockTradeProgress
        actionLabel={sideLabel}
        isContinuing={isContinuingSwap}
        onContinue={() => void handleContinueSwap()}
        phase={phase}
        steps={buildStockTradeSteps({
          activeStep: stockTradeStepForPhase(phase),
          includesApproval: didApprove || phase === "approving"
        })}
      />
    );
  }

  const isTooMuch = !hasEnoughPay;
  /** Dollars have cents; a share or an ETH may be held in crumbs. */
  const payBalanceDigits = isPayLegCash && cashAsset === "usdc" ? 2 : 6;
  const hasNoQuote = amountIn !== null && quote === null && !isQuoting;
  /** The sheet's one button: the trade, or whatever stands before it. */
  const action = ((): {
    isDisabled?: boolean;
    isLoading?: boolean;
    label: string;
    onClick?: () => void;
  } => {
    if (!address) {
      return {
        isLoading: isWalletWaiting,
        label: t("tokenizedStock.trade.connectWallet"),
        onClick: handleConnectClick
      };
    }

    if (isTooMuch && isPayLegCash) {
      return {
        label: formatTranslation(t("tokenizedStock.trade.addFunds"), {
          symbol: paySymbol
        }),
        onClick: () => handleAddFunds(cashAsset === "eth")
      };
    }

    if (isTooMuch) {
      return {
        isDisabled: true,
        label: formatTranslation(t("lifi.insufficientCta"), {
          symbol: paySymbol
        })
      };
    }

    if (!hasGasForTrade) {
      return {
        label: formatTranslation(t("tokenizedStock.trade.addFunds"), {
          symbol: BASE_ETH_SYMBOL
        }),
        onClick: () => handleAddFunds(true)
      };
    }

    return {
      isDisabled: !canTrade,
      isLoading: isTradeBusy,
      label: sideLabel,
      onClick: () => void handleTrade()
    };
  })();

  return (
    <div className="space-y-3 p-4 sm:p-5">
      <SheetTabs
        active={side}
        legend={t("tokenizedStock.trade.sideAria")}
        onChange={handleSideChange}
        options={[
          { key: "buy", label: t("tokenizedStock.trade.buyTab") },
          { key: "sell", label: t("tokenizedStock.trade.sellTab") }
        ]}
      />

      {/**
       * Above the amounts rather than inside the pay well: the direction switch
       * is centred on the seam between the two wells, so neither may grow.
       */}
      <QuickAmounts
        ariaLabel={t("tokenizedStock.trade.quickAmountsAria")}
        className="mt-4"
        disabled={!(hasPresets || isBalanceKnown)}
        onSelect={handleQuickAmountClick}
        options={quickAmounts}
        value={amountInput}
      />

      {/**
       * Adjacent sibling margins collapse, so this must be the larger of the
       * two rather than an addition to the `space-y-3` step; the quick amounts
       * above already open the gap from the side switch.
       */}
      <div className="mt-2.5">
        <div
          className={cn(AMOUNT_WELL_CLASS, "cursor-text")}
          onClick={focusWellInput}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary text-xs">
              {t("tokenizedStock.trade.youPay")}
            </span>
            <span
              className={cn(
                "min-w-0 truncate text-xs tabular-nums transition-colors duration-150 ease-standard",
                isTooMuch ? "text-danger-text" : "text-text-secondary"
              )}
            >
              {address
                ? payBalance === null
                  ? t("tokenizedStock.trade.balanceUnavailable")
                  : formatTranslation(t("tokenizedStock.trade.balanceLabel"), {
                      symbol: paySymbol,
                      value: formatLocaleNumber(
                        // Cut, not rounded: it must not say more than there is.
                        cutTo(
                          stockTradeAmountToNumber(payBalance, payDecimals),
                          payBalanceDigits
                        ),
                        { maximumFractionDigits: payBalanceDigits },
                        locale
                      )
                    })
                : null}
            </span>
          </div>
          {/**
           * `justify-between` mirrors the receive row above: the asset chip is
           * pinned to the right edge there, and matching the two rows keeps the
           * chips in one column instead of relying on the input's own growth.
           */}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <AmountInput
              ariaLabel={t("tokenizedStock.trade.youPay")}
              isInvalid={isTooMuch}
              onChange={(value) =>
                setAmountInput(sanitizeAmountInput(value, payDecimals))
              }
              onEnter={
                action.isDisabled || action.isLoading
                  ? undefined
                  : action.onClick
              }
              value={amountInput}
            />
            {isPayLegCash ? (
              <CashAssetChip
                onChange={handleCashAssetChange}
                options={cashAssetOptions}
              />
            ) : (
              <AssetChip iconUrl={payAssetIconUrl} symbol={paySymbol} />
            )}
          </div>
          {side === "sell" ? stockValue : null}
        </div>
        {/**
         * Sits on the seam between the two amounts and switches the direction,
         * which is what the glyph already promises. Its hit area reaches a few
         * pixels into each well, so the label names the side it switches to.
         */}
        <WellSeam>
          <SwapSidesButton
            ariaLabel={switchSideAriaLabel}
            onClick={() => handleSideChange(otherSide)}
          />
        </WellSeam>

        <div className={AMOUNT_WELL_CLASS}>
          <span className="text-text-secondary text-xs">
            {t("tokenizedStock.trade.youReceive")}
          </span>
          {/**
           * `justify-between` rather than a gap: the amount is not flexible, so
           * without it the asset chip would sit against the number instead of on
           * the right edge, where the pay row's own chip lands.
           */}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <AmountFigure
              isWaiting={isEstimating}
              text={
                receiveAmount === null
                  ? null
                  : formatLocaleNumber(
                      receiveAmount,
                      { maximumFractionDigits: 6 },
                      locale
                    )
              }
            />
            {isPayLegCash ? (
              <AssetChip iconUrl={receiveAssetIconUrl} symbol={receiveSymbol} />
            ) : (
              <CashAssetChip
                onChange={handleCashAssetChange}
                options={cashAssetOptions}
              />
            )}
          </div>
          {side === "buy" ? stockValue : null}
        </div>
      </div>

      {/**
       * Plain rows rather than a disclosure, and all of them from the start with
       * a dash until there is a quote. The price impact is the number that argues
       * against the trade, so it sits in the open, toned by how much the fill
       * costs; only without a published price to measure against is it left out.
       */}
      <div className="min-h-21">
        {hasNoQuote ? (
          <div className="motion-fade-in flex min-h-21 flex-col justify-center">
            <TradeNotice tone="info">
              {hasLiquidity
                ? t("tokenizedStock.trade.quoteFailed")
                : t("tokenizedStock.trade.quoteNoLiquidity")}
            </TradeNotice>
          </div>
        ) : (
          <>
            <SheetDetailRow label={t("tokenizedStock.trade.unitPriceLabel")}>
              <span className="truncate font-medium text-text-primary">
                {unitPriceLabel ?? "—"}
              </span>
            </SheetDetailRow>
            {hasPriceImpactBasis ? (
              <SheetDetailRow
                label={t("tokenizedStock.trade.priceImpactLabel")}
              >
                <span
                  className={cn(
                    "font-medium",
                    PRICE_IMPACT_TONE_CLASS[priceImpactTone]
                  )}
                >
                  {priceImpactPercent ?? "—"}
                </span>
              </SheetDetailRow>
            ) : null}
            <SheetDetailRow label={t("tokenizedStock.trade.bestQuoteLabel")}>
              <span className="font-medium text-text-primary">
                {isQuoteFresh && quote
                  ? STOCK_QUOTE_SOURCE_NAMES[quote.source]
                  : "—"}
              </span>
            </SheetDetailRow>
          </>
        )}
      </div>

      {isQuoteFresh &&
      priceImpactBps !== null &&
      Math.abs(priceImpactBps) >= SHALLOW_POOL_NOTICE_BPS &&
      priceImpactPercent ? (
        <TradeNotice>
          {formatTranslation(t("tokenizedStock.trade.shallowPoolNotice"), {
            percent: priceImpactPercent.replace(/^[-+−]/, "")
          })}
        </TradeNotice>
      ) : null}

      {side === "sell" && lockedShares > 0 ? (
        <TradeNotice tone="locked">
          {formatTranslation(t("stockLoan.sellLocked"), {
            amount: formatLocaleNumber(
              lockedShares,
              { maximumFractionDigits: 4 },
              locale
            )
          })}{" "}
          <button
            className={cn(
              "font-semibold text-text-primary underline",
              FOCUS_RING_CLASS
            )}
            onClick={handleManageCollateral}
            type="button"
          >
            {t("stockLoan.manageCollateral")}
          </button>
        </TradeNotice>
      ) : null}

      {hasGasForTrade ? null : (
        <TradeNotice>{t("tokenizedStock.trade.insufficientGas")}</TradeNotice>
      )}

      <Button
        className="w-full"
        disabled={action.isDisabled}
        loading={action.isLoading}
        onClick={action.onClick}
        size="lg"
      >
        {action.label}
      </Button>

      <SheetDisclaimer />
    </div>
  );
};

export default TokenizedStockTradePanel;
