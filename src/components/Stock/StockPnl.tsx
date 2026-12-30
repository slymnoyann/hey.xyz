import { InformationCircleIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useMemo,
  useState
} from "react";
import {
  formatSignedPercent,
  StockSparkline
} from "@/components/Stock/StockChange";
import { SITE_URL, TRANSFORMS } from "@/data/constants";
import { isActivePremiumTier, PREMIUM_TIER_BADGE_URLS } from "@/data/premium";
import cn from "@/helpers/cn";
import getAvatar from "@/helpers/getAvatar";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import {
  stockHoldingAmountToNumber,
  summarizePortfolioHoldings
} from "@/helpers/tokenizedStockTrade/holdings";
import type {
  StockPnlCardData,
  StockPnlCardTile
} from "@/helpers/tokenizedStockTrade/pnlShareCard";
import { buildStockPnlShareText } from "@/helpers/tokenizedStockTrade/portfolioShare";
import {
  buildStockPnlShareStats,
  buildStockPortfolioPnl,
  buildStockPositionPnl,
  type StockPnlBook
} from "@/helpers/tokenizedStockTrade/stockPnl";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";
import useStockPnl from "@/hooks/useStockPnl";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/** Only for a reader who shares; the rows import this file for everyone. */
const StockPnlShareDialog = lazy(
  () => import("@/components/Stock/StockPnlShareDialog")
);

const trendClass = (value: number) =>
  value > 0
    ? "text-success-text"
    : value < 0
      ? "text-danger-text"
      : "text-text-secondary";

const useSignedUsd = () => {
  const { locale } = useLocale();

  return useCallback(
    (value: number) =>
      `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatStockCurrency(
        Math.abs(value),
        locale,
        { maximumFractionDigits: 2, minimumFractionDigits: 2 }
      )}`,
    [locale]
  );
};

/**
 * Net PnL for the portfolio card: open (held shares against average cost)
 * plus realized (profit already taken on sells). Hidden until the wallet's
 * history has at least one priced trade.
 */
/**
 * The wallet's overall result. The percentage is the one the shared card
 * prints: net PnL over everything put in, sold shares included. Dividing by
 * the held cost alone overstated it after a sale.
 */
const useStockPortfolioReturn = (
  holdings: StockHoldingRow[]
): { percent: number | null; usd: number } | null => {
  const { currentAccount } = useAccountStore();
  const { data } = useStockPnl(currentAccount?.owner);

  return useMemo(() => {
    const pnl = data ? buildStockPortfolioPnl(holdings, data.positions) : null;

    return data && pnl
      ? {
          percent: buildStockPnlShareStats(holdings, data.positions, pnl)
            .returnPercent,
          usd: pnl.netUsd
        }
      : null;
  }, [data, holdings]);
};

export const StockPortfolioPnlLine = ({
  curve7d,
  dayChange,
  holdings,
  isShareOpen: controlledShareOpen,
  onShareOpenChange
}: {
  curve7d?: { changePercent: number | null; points: number[] };
  dayChange?: { changePercent: number; changeUsd: number } | null;
  holdings: StockHoldingRow[];
  isShareOpen?: boolean;
  onShareOpenChange?: (open: boolean) => void;
}) => {
  const { locale, t } = useLocale();
  const signedUsd = useSignedUsd();
  const { currentAccount } = useAccountStore();
  const { data, isPending } = useStockPnl(currentAccount?.owner);
  const netPercent = useStockPortfolioReturn(holdings)?.percent ?? null;
  const [isHintOpen, setIsHintOpen] = useState(false);
  const [internalShareOpen, setInternalShareOpen] = useState(false);
  const isShareOpen = controlledShareOpen ?? internalShareOpen;
  const [wasShareOpened, setWasShareOpened] = useState(false);

  if (isShareOpen && !wasShareOpened) {
    setWasShareOpened(true);
  }

  const setIsShareOpen = onShareOpenChange ?? setInternalShareOpen;
  const pnl = useMemo(
    () => (data ? buildStockPortfolioPnl(holdings, data.positions) : null),
    [data, holdings]
  );
  const summary = useMemo(
    () => summarizePortfolioHoldings(holdings),
    [holdings]
  );
  const username = currentAccount?.username?.localName ?? null;
  /**
   * The shared card. Memoized so the dialog renders it once per opening and
   * not on every parent render.
   */
  const { expiry, tier } = usePremiumTier(currentAccount?.address);
  /**
   * The seal is drawn from the same-origin copy in /premium: the hosted one
   * on static.hey.xyz sends no CORS header, and drawing it would taint the
   * canvas so the PNG could not be produced.
   */
  const badgeUrl =
    isActivePremiumTier(tier) && isPremiumSubscriptionActive(expiry)
      ? `/premium/${PREMIUM_TIER_BADGE_URLS[tier].split("/").pop()}`
      : null;
  /**
   * The shared card. Always English and in US number format: it is posted to
   * a feed read in every language. Memoized so the dialog renders it once per
   * opening and not on every parent render.
   */
  const shareCards = useMemo<{
    percentOnly: StockPnlCardData | null;
    postTexts: { percentOnly: string; withAmounts: string };
    withAmounts: StockPnlCardData;
  } | null>(() => {
    if (!pnl || !data) {
      return null;
    }

    const stats = buildStockPnlShareStats(holdings, data.positions, pnl);
    const usd = (value: number) =>
      formatStockCurrency(Math.abs(value), "en", {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
      });
    const sign = (value: number) => (value > 0 ? "+" : value < 0 ? "−" : "");
    const signed = (value: number) => `${sign(value)}${usd(value)}`;
    const percent = (value: number) => {
      const digits = Math.abs(value) >= 100 ? 0 : 2;
      return `${sign(value)}${new Intl.NumberFormat("en-US", {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits
      }).format(Math.abs(value))}%`;
    };
    const tone = (value: number) =>
      value > 0 ? "positive" : value < 0 ? "negative" : "neutral";
    const bestTile = (showAmounts: boolean): StockPnlCardTile =>
      stats.best
        ? {
            caption: `$${stats.best.symbol}`,
            label: "Best performer",
            tone: tone(stats.best.percent),
            value: percent(stats.best.percent)
          }
        : showAmounts
          ? { label: "Portfolio", value: usd(summary.totalValueUsd) }
          : { label: "Best performer", value: "—" };
    const common = {
      avatarUrl: currentAccount
        ? getAvatar(currentAccount, TRANSFORMS.AVATAR_BIG)
        : null,
      badgeUrl,
      dateLabel: new Intl.DateTimeFormat("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric"
      }).format(new Date()),
      handle: username ? `@${username}` : null,
      title: "Tokenized stocks on Base",
      url: username ? `${SITE_URL}/u/${username}` : `${SITE_URL}/stock`
    };
    const returnPercent = stats.returnPercent;
    const optionalPercent = (value: number | null) =>
      value === null ? undefined : percent(value);

    // Trading apps lead with the return: it reads the same on $50 and $50k.
    const withAmounts: StockPnlCardData = {
      ...common,
      eyebrow: returnPercent === null ? "Net PnL" : "Total return",
      headline:
        returnPercent === null ? signed(pnl.netUsd) : percent(returnPercent),
      headlineTone: tone(returnPercent ?? pnl.netUsd),
      subline:
        returnPercent === null
          ? `Portfolio ${usd(summary.totalValueUsd)}`
          : `${signed(pnl.netUsd)} PnL  ·  Portfolio ${usd(summary.totalValueUsd)}`,
      tiles: [
        {
          caption: optionalPercent(stats.unrealizedPercent),
          label: "Unrealized",
          tone: tone(pnl.unrealizedUsd),
          value: signed(pnl.unrealizedUsd)
        },
        {
          caption: optionalPercent(stats.realizedPercent),
          label: "Realized",
          tone: tone(pnl.realizedUsd),
          value: signed(pnl.realizedUsd)
        },
        bestTile(true)
      ]
    };

    // The same card with no dollar figure on it, to share results privately.
    const percentOnly: StockPnlCardData | null =
      returnPercent === null
        ? null
        : {
            ...common,
            eyebrow: "Total return",
            headline: percent(returnPercent),
            headlineTone: tone(returnPercent),
            subline: null,
            tiles: [
              {
                label: "Unrealized",
                tone: tone(pnl.unrealizedUsd),
                value: optionalPercent(stats.unrealizedPercent) ?? "—"
              },
              {
                label: "Realized",
                tone: tone(pnl.realizedUsd),
                value: optionalPercent(stats.realizedPercent) ?? "—"
              },
              bestTile(false)
            ]
          };

    const best = stats.best;
    const shareSource = {
      best: best && {
        name:
          holdings.find(({ token }) => token.symbol === best.symbol)?.token
            .name ?? best.symbol,
        percent: best.percent
      },
      netUsd: pnl.netUsd,
      returnPercent
    };

    return {
      percentOnly,
      postTexts: {
        percentOnly: buildStockPnlShareText(shareSource, false),
        withAmounts: buildStockPnlShareText(shareSource, true)
      },
      withAmounts
    };
  }, [badgeUrl, currentAccount, data, holdings, pnl, summary, username]);
  // "Reading" means a history is being read for the first time or is still
  // resuming, not that stored books are loading: those show from the
  // browser's copy at once.
  const isSyncing =
    Boolean(currentAccount?.owner) &&
    ((data === undefined && isPending) ||
      (data !== undefined &&
        data !== null &&
        !data.complete &&
        !data.scanError));

  const hasDay = Boolean(dayChange);
  const has7d = Boolean(curve7d && curve7d.points.length >= 2);
  const change7dUsd =
    has7d && curve7d
      ? curve7d.points[curve7d.points.length - 1] - curve7d.points[0]
      : null;

  if (!pnl && !hasDay && !has7d) {
    return isSyncing ? (
      <p className="min-w-0 flex-1 text-text-tertiary text-xs">
        {t("stock.browse.pnlSyncing")}
      </p>
    ) : null;
  }

  const pillToneClass = (value: number): string =>
    value > 0
      ? "bg-success-500/12 text-success-text"
      : value < 0
        ? "bg-danger-600/10 text-danger-text"
        : "bg-fill-control text-text-secondary";

  const colCount = (hasDay ? 1 : 0) + (has7d ? 1 : 0) + (pnl ? 1 : 0);
  const gridColsClass =
    colCount === 3
      ? "grid-cols-3"
      : colCount === 2
        ? "grid-cols-2"
        : "grid-cols-1";

  return (
    <div className="min-w-0 flex-1 space-y-2 text-xs">
      <div
        className={cn(
          "grid divide-x divide-border-subtle overflow-hidden rounded-well border border-border-subtle bg-surface-inset sm:flex",
          gridColsClass
        )}
      >
        {dayChange ? (
          <div className="flex min-w-0 flex-auto items-center justify-between gap-2 px-2.5 py-2 sm:px-3">
            <div className="min-w-0">
              <span className="block truncate font-medium text-text-tertiary text-xs leading-none">
                {t("stock.browse.dayChange")}
              </span>
              <div className="mt-1 flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
                <span
                  className={cn(
                    "stock-amount font-semibold text-sm tabular-nums leading-none",
                    trendClass(dayChange.changeUsd)
                  )}
                >
                  {signedUsd(dayChange.changeUsd)}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-1.5 py-0.5 font-semibold text-xs tabular-nums leading-none",
                    pillToneClass(dayChange.changePercent)
                  )}
                >
                  {formatSignedPercent(dayChange.changePercent, locale)}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {has7d && curve7d ? (
          <div className="flex min-w-0 flex-auto items-center justify-between gap-2 px-2.5 py-2 sm:px-3">
            <div className="min-w-0">
              <span className="block truncate font-medium text-text-tertiary text-xs leading-none">
                {t("stock.browse.portfolio7d")}
              </span>
              <div className="mt-1 flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
                <span
                  className={cn(
                    "stock-amount font-semibold text-sm tabular-nums leading-none",
                    trendClass(change7dUsd ?? 0)
                  )}
                >
                  {change7dUsd !== null ? signedUsd(change7dUsd) : "—"}
                </span>
                {curve7d.changePercent !== null ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-1.5 py-0.5 font-semibold text-xs tabular-nums leading-none",
                      pillToneClass(curve7d.changePercent)
                    )}
                  >
                    {formatSignedPercent(curve7d.changePercent, locale)}
                  </span>
                ) : null}
              </div>
            </div>
            <StockSparkline
              className="hidden sm:block"
              height={28}
              points={curve7d.points}
              showBaseline={false}
              width={56}
            />
          </div>
        ) : null}

        {pnl ? (
          <div className="flex min-w-0 flex-auto items-center justify-between gap-2 px-2.5 py-2 sm:px-3">
            <div className="min-w-0">
              <span className="block truncate font-medium text-text-tertiary text-xs leading-none">
                <span className="sm:hidden">
                  {t("stock.browse.rowPnlLabel")}
                </span>
                <span className="hidden sm:inline">
                  {t("stock.browse.pnlNet")}
                </span>
              </span>
              <div className="mt-1 flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
                <span
                  className={cn(
                    "stock-amount value-swap font-semibold text-sm tabular-nums leading-none",
                    trendClass(pnl.netUsd)
                  )}
                  key={signedUsd(pnl.netUsd)}
                >
                  {signedUsd(pnl.netUsd)}
                </span>
                {netPercent !== null ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-1.5 py-0.5 font-semibold text-xs tabular-nums leading-none",
                      pillToneClass(netPercent)
                    )}
                  >
                    {formatSignedPercent(netPercent, locale)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
      {!pnl && isSyncing ? (
        <p className="text-text-tertiary text-xs">
          {t("stock.browse.pnlSyncing")}
        </p>
      ) : null}
      {pnl && pnl.untrackedCount > 0 ? (
        <>
          <button
            aria-expanded={isHintOpen}
            className={cn(
              "inline-flex items-center gap-0.5 rounded text-text-tertiary underline decoration-dotted underline-offset-2 transition-colors duration-150 ease-standard hover:text-text-secondary",
              FOCUS_RING_CLASS
            )}
            onClick={() => setIsHintOpen((open) => !open)}
            type="button"
          >
            {formatTranslation(t("stock.browse.pnlUntracked"), {
              count: formatLocaleNumber(pnl.untrackedCount, {}, locale)
            })}
            <InformationCircleIcon
              aria-hidden
              className="size-icon-xs shrink-0"
            />
          </button>
          {isHintOpen ? (
            <p className="max-w-sm text-text-secondary">
              {t("stock.browse.pnlPartial")}
            </p>
          ) : null}
        </>
      ) : null}
      {isSyncing ? (
        <p className="text-text-tertiary">{t("stock.browse.pnlSyncing")}</p>
      ) : null}
      {pnl && shareCards && wasShareOpened ? (
        <Suspense fallback={null}>
          <StockPnlShareDialog
            cards={shareCards}
            onClose={() => setIsShareOpen(false)}
            open={isShareOpen}
            postTexts={shareCards.postTexts}
          />
        </Suspense>
      ) : null}
    </div>
  );
};

/** Average cost and open PnL for one holding on its detail page. */
export const StockPositionPnlLine = ({
  holding
}: {
  holding: {
    balance: bigint;
    decimals: number;
    price: number | null;
    token: { contractAddress: string };
  };
}) => {
  const { locale, t } = useLocale();
  const signedUsd = useSignedUsd();
  const { currentAccount } = useAccountStore();
  const { data } = useStockPnl(currentAccount?.owner);
  const book = data?.positions[holding.token.contractAddress.toLowerCase()];
  const pnl = buildStockPositionPnl(holding, book);

  if (pnl.averageCostUsd === null && !(pnl.realizedUsd !== 0)) {
    return null;
  }

  return (
    <span className="flex flex-wrap items-center justify-end gap-x-2 text-xs tabular-nums">
      {pnl.averageCostUsd === null ? null : (
        <span className="text-text-secondary">
          {formatTranslation(t("stock.browse.avgCost"), {
            value: formatStockCurrency(pnl.averageCostUsd, locale, {
              maximumFractionDigits: 2,
              minimumFractionDigits: 2
            })
          })}
        </span>
      )}
      {pnl.unrealizedUsd === null ? null : (
        <span className={cn("font-medium", trendClass(pnl.unrealizedUsd))}>
          <span className="stock-amount">{signedUsd(pnl.unrealizedUsd)}</span>
          {pnl.unrealizedPercent === null
            ? ""
            : ` (${formatSignedPercent(pnl.unrealizedPercent, locale)})`}
        </span>
      )}
      {pnl.realizedUsd === 0 ? null : (
        <span className="text-text-tertiary">
          {t("stock.browse.pnlRealized")}{" "}
          <span className="stock-amount">{signedUsd(pnl.realizedUsd)}</span>
        </span>
      )}
    </span>
  );
};

/**
 * Cost basis and open PnL for one position row. Only the held shares with a
 * tracked cost are priced; a row with none gets null rather than a zero that
 * would read as "broke even".
 */
/**
 * The wallet's trade books keyed by lowercase contract, read once for a whole
 * list. Each row used to subscribe to the PnL query itself: hundreds of
 * observers for one answer on the "All stocks" tab.
 */
export const useStockPnlBooks = ():
  | Record<string, StockPnlBook>
  | undefined => {
  const { currentAccount } = useAccountStore();
  const { data } = useStockPnl(currentAccount?.owner);

  return data?.positions;
};

export const useStockRowPnl = (
  holding: {
    balance: bigint;
    decimals: number;
    price: number | null;
    token: { contractAddress: string };
  },
  book: StockPnlBook | undefined
): { cost: string; pnl: ReactNode } | null => {
  const { locale, t } = useLocale();
  const signedUsd = useSignedUsd();
  const pnl = buildStockPositionPnl(holding, book);

  if (pnl.averageCostUsd === null || pnl.unrealizedUsd === null) {
    return null;
  }

  const heldQty = stockHoldingAmountToNumber(holding);
  const costUsd = Math.max(0, heldQty - pnl.untrackedQty) * pnl.averageCostUsd;

  return {
    cost: formatTranslation(t("stock.browse.costBasis"), {
      value: formatStockCurrency(costUsd, locale, {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
      })
    }),
    pnl: (
      <span
        className={cn(
          "font-medium tabular-nums",
          trendClass(pnl.unrealizedUsd)
        )}
      >
        <span className="stock-amount">{signedUsd(pnl.unrealizedUsd)}</span>
        {/* A phone's column holds one figure, and only money cannot be taken
            for today's change. */}
        {pnl.unrealizedPercent === null ? null : (
          <span className="hidden sm:inline">
            {` (${formatSignedPercent(pnl.unrealizedPercent, locale)})`}
          </span>
        )}
      </span>
    )
  };
};
