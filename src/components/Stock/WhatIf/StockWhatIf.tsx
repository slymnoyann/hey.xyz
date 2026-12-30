import { ArrowUpOnSquareIcon } from "@heroicons/react/24/outline";
import {
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import Skeleton from "@/components/Shared/Skeleton";
import TokenizedStockTradeLinks from "@/components/Shared/TokenizedStock/TokenizedStockTradeLinks";
import Segments from "@/components/Shared/UI/Segments";
import { formatSignedPercent } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import useWhatIfTravel, {
  type WhatIfFrame
} from "@/components/Stock/WhatIf/useWhatIfTravel";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { formatStockAxisLabel } from "@/helpers/intl/formatStockDateTime";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { centerInRow } from "@/helpers/scroll/centerInRow";
import { buildStockPriceLine, STOCK_LINE_VIEW } from "@/helpers/stockPriceLine";
import {
  formatWhatIfAge,
  formatWhatIfMoney,
  WHAT_IF_AMOUNTS,
  WHAT_IF_DEFAULT_PERIOD,
  WHAT_IF_PERIODS,
  type WhatIfPeriod,
  whatIfMultiple
} from "@/helpers/stockWhatIf";
import {
  formatStockSymbol,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { stockBrandColor } from "@/helpers/tokenizedStockTrade/brandDonutColors";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useIntersectionObserver } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import useTokenizedStock, {
  usePrefetchTokenizedStock
} from "@/hooks/useTokenizedStock";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import "@/components/Stock/stock.css";
import "@/components/Shared/MoneySheet/money.css";

const WhatIfShareDialog = lazy(
  () => import("@/components/Stock/WhatIf/WhatIfShareDialog")
);

/** What each amount takes of its switch: a thousand has a digit more. */
const AMOUNT_SHARES = WHAT_IF_AMOUNTS.map((amount) => (amount >= 1000 ? 6 : 5));

const PERIOD_NAME_KEYS: Record<WhatIfPeriod, TranslationKey> = {
  "1Y": "tokenizedStock.range.1Y",
  "5Y": "tokenizedStock.range.5Y",
  MAX: "tokenizedStock.range.MAX"
};

/** Fetched ahead while the page is idle: about 3 KB each. */
const WARM_COMPANIES = 4;

/** A translated sentence with its figures set in the primary ink. */
const emphasise = (message: string, params: Record<string, string>) =>
  message.split(/\{(\w+)\}/).map((part, index): ReactNode => {
    const value = index % 2 === 1 ? params[part] : undefined;

    return value === undefined ? (
      part
    ) : (
      <b className="font-semibold text-text-primary" key={part}>
        {value}
      </b>
    );
  });

const LogoPicker = ({
  active,
  onIntent,
  onPick,
  tokens
}: {
  active: string;
  onIntent: (symbol: string) => void;
  onPick: (symbol: string) => void;
  tokens: readonly TokenizedStockCatalogToken[];
}) => {
  const { t } = useLocale();
  const groupRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;

    if (step === 0) {
      return;
    }

    event.preventDefault();
    const from = tokens.findIndex((token) => token.symbol === active);
    const next = tokens[(from + step + tokens.length) % tokens.length];
    onPick(next.symbol);
    const logo = groupRef.current?.querySelector<HTMLElement>(
      `[data-symbol="${next.symbol}"]`
    );

    if (logo) {
      logo.focus({ preventScroll: true });
      centerInRow(logo);
    }
  };

  return (
    <div
      aria-label={t("stock.whatIf.pickAria")}
      className="no-scrollbar scroll-fade-x -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto overscroll-x-contain px-4 py-1.5 sm:-mx-5 sm:scroll-px-5 sm:px-5"
      ref={groupRef}
      role="radiogroup"
    >
      {tokens.map((token) => {
        const isActive = token.symbol === active;

        return (
          /* biome-ignore lint/a11y/useSemanticElements: a logo is the control; a native radio cannot hold one. */
          <button
            aria-checked={isActive}
            aria-label={spokenCompanyName(token.name)}
            className={cn(
              "relative shrink-0 snap-start rounded-control transition-transform duration-200 ease-standard active:scale-90",
              !isActive && "scale-90 hover:scale-95",
              FOCUS_RING_CLASS
            )}
            data-symbol={token.symbol}
            key={token.symbol}
            onClick={(event) => {
              if (!isActive) {
                hapticSelection();
                onPick(token.symbol);
              }

              centerInRow(event.currentTarget);
            }}
            onFocus={() => onIntent(token.symbol)}
            onKeyDown={handleKeyDown}
            onPointerEnter={() => onIntent(token.symbol)}
            role="radio"
            tabIndex={isActive ? 0 : -1}
            title={spokenCompanyName(token.name)}
            type="button"
          >
            <StockLogo
              className={cn(
                "size-11 rounded-control ring-offset-2 ring-offset-surface-raised",
                isActive
                  ? "stock-pick ring-2 ring-text-primary"
                  : "ring-1 ring-border-subtle"
              )}
              iconUrl={token.iconUrl}
              isEager
              name={token.name}
              pixels={44}
            />
          </button>
        );
      })}
    </div>
  );
};

interface StockWhatIfProps {
  className?: string;
  /** Offers to buy the chosen stock; its own page already has the buttons. */
  showBuy?: boolean;
  titleId: string;
  /** What can be picked. One stock hides the picker. */
  tokens: readonly TokenizedStockCatalogToken[];
}

/**
 * "What if you had bought?" Pick a company, a sum and how long ago, and watch
 * the sum travel the real price line up to today. A finger on the line stops it
 * on any day.
 */
const StockWhatIf = ({
  className,
  showBuy = false,
  titleId,
  tokens
}: StockWhatIfProps) => {
  const { locale, t } = useLocale();
  const { theme } = useTheme();
  const prefetchStock = usePrefetchTokenizedStock();
  const [picked, setPicked] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(WHAT_IF_AMOUNTS[0]);
  const [period, setPeriod] = useState<WhatIfPeriod>(WHAT_IF_DEFAULT_PERIOD);
  // Kept once opened, so it can leave the way it came.
  const [sharing, setSharing] = useState<"closed" | "never" | "open">("never");
  const [boxRef, entry] = useIntersectionObserver<HTMLDivElement>({
    threshold: 0.4
  });
  const [isSeen, setIsSeen] = useState(false);

  if (!isSeen && entry?.isIntersecting) {
    setIsSeen(true);
  }

  const rootRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const dateRef = useRef<HTMLSpanElement>(null);

  const token = tokens.find((item) => item.symbol === picked) ?? tokens[0];
  const { data, isError } = useTokenizedStock(token.symbol, period);
  // The last answer stays on screen while the next one loads; it belongs to
  // another company or period until these match, and keeps that one's name.
  const isCurrent = data?.symbol === token.symbol && data.range === period;
  const name = spokenCompanyName(
    (tokens.find((item) => item.symbol === data?.symbol) ?? token).name
  );
  const line = useMemo(
    () => (data ? buildStockPriceLine(data.series) : null),
    [data]
  );
  const multiple = line ? whatIfMultiple(line) : 1;
  const isUp = multiple >= 1;

  const paint = ({ amount: sum, spot, state }: WhatIfFrame) => {
    const worth = line ? spot.value / line.first.value : 1;
    const percent = (worth - 1) * 100;

    if (rootRef.current) {
      rootRef.current.dataset.travel = state;
    }

    if (valueRef.current) {
      valueRef.current.textContent = formatWhatIfMoney(sum * worth, locale);
    }

    if (percentRef.current) {
      percentRef.current.textContent = formatSignedPercent(percent, locale, {
        isShort: true
      });
      percentRef.current.dataset.tone = percent < 0 ? "down" : "up";
    }

    if (revealRef.current) {
      revealRef.current.style.clipPath = `inset(-12px ${(1 - spot.x) * 100}% -12px 0)`;
    }

    if (dotRef.current) {
      dotRef.current.style.translate = `${spot.x * 100}cqw ${spot.y * 100}cqh`;
    }

    if (dateRef.current) {
      dateRef.current.textContent = formatStockAxisLabel(
        spot.timeMs,
        locale,
        "MAX"
      );
      // Leans back from whichever edge it is near.
      dateRef.current.style.transform = `translateX(-${spot.x * 100}%)`;
    }
  };

  const { release, scrub } = useWhatIfTravel({ amount, isSeen, line, paint });

  // The companies beside the chosen one are the likely next tap.
  useEffect(() => {
    if (!isCurrent || tokens.length < 2 || shouldSkipNetworkPrefetch()) {
      return;
    }

    return scheduleIdle(
      () => {
        const next = tokens.indexOf(token) + 1;

        for (const { symbol } of tokens.slice(next, next + WARM_COMPANIES)) {
          prefetchStock(symbol, period);
        }
      },
      { delayMs: 600 }
    );
  }, [isCurrent, period, prefetchStock, token, tokens]);

  // Apple's logo has no colour to lend; the result's own does.
  const glow =
    stockBrandColor(token.symbol, theme === "dark") ??
    (line ? `var(--color-${isUp ? "success" : "danger"}-500)` : "transparent");
  const amountLabel = formatStockCurrency(amount, locale, {
    maximumFractionDigits: 0
  });
  const age = line ? formatWhatIfAge(line, locale) : null;
  const hasNoHistory = (isCurrent && !line) || (isError && !line);

  return (
    <div
      className={cn("group/travel relative isolate", className)}
      data-travel="still"
      ref={rootRef}
    >
      <span
        aria-hidden
        className="stock-glow pointer-events-none absolute -inset-x-4 -top-3 bottom-0 -z-10 opacity-25 sm:-inset-x-5 sm:-top-4"
        style={{ "--stock-glow": glow } as CSSProperties}
      />

      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2
          className="font-bold text-2xl text-text-primary tracking-tight"
          id={titleId}
        >
          {t("stock.whatIf.title")}
        </h2>
        {showBuy ? null : (
          <button
            aria-label={t("stock.whatIf.share")}
            className={cn(
              "relative inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border-default text-text-secondary transition-[background-color,color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-surface-hover hover:text-text-primary active:scale-95 disabled:opacity-50 motion-reduce:active:scale-100",
              FOCUS_RING_CLASS
            )}
            disabled={!(isCurrent && line)}
            onClick={() => {
              hapticSelection();
              setSharing("open");
            }}
            title={t("stock.whatIf.share")}
            type="button"
          >
            <ArrowUpOnSquareIcon aria-hidden className="size-icon-md" />
          </button>
        )}
      </div>

      {tokens.length > 1 ? (
        <LogoPicker
          active={token.symbol}
          onIntent={(symbol) => prefetchStock(symbol, period)}
          onPick={setPicked}
          tokens={tokens}
        />
      ) : null}

      <div
        className={cn(
          "transition-opacity duration-200 ease-standard",
          line && !isCurrent && "money-wait"
        )}
      >
        {line ? (
          <>
            <p className="mt-3 text-pretty text-sm text-text-secondary">
              {emphasise(t("stock.whatIf.sentence"), {
                amount: amountLabel,
                name,
                period: age ?? ""
              }).map((part, index) => (
                <Fragment key={`${index}-${typeof part}`}>{part}</Fragment>
              ))}
            </p>
            {/* The figures run while the line is travelled; a reader who cannot
                see that hears the result once. */}
            <p aria-live="polite" className="sr-only">
              {isCurrent
                ? `${formatTranslation(t("stock.whatIf.sentence"), {
                    amount: amountLabel,
                    name,
                    period: age ?? ""
                  })} ${formatWhatIfMoney(amount * multiple, locale)} (${formatSignedPercent((multiple - 1) * 100, locale, { isShort: true })})`
                : ""}
            </p>
            <p
              aria-hidden
              className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1"
            >
              <span
                className="font-bold text-5xl text-text-primary tabular-nums tracking-tight sm:text-6xl"
                ref={valueRef}
              />
              <span
                className="stock-tone rounded-full px-2.5 py-1 font-bold text-sm tabular-nums transition-colors duration-150 ease-standard data-[tone=down]:text-danger-text data-[tone=up]:text-success-text"
                data-tone={isUp ? "up" : "down"}
                ref={percentRef}
              />
            </p>

            <div
              className={cn(
                "relative mt-2 h-32 cursor-crosshair touch-pan-y select-none [container-type:size] sm:h-44",
                isUp ? "text-success-text" : "text-danger-text"
              )}
              onPointerCancel={release}
              onPointerDown={scrub}
              onPointerLeave={release}
              onPointerMove={scrub}
              ref={boxRef}
            >
              {/* The days ahead of the finger stay on the page as a trace. */}
              <svg
                aria-hidden="true"
                className="absolute inset-0 size-full opacity-0 transition-opacity duration-150 ease-standard group-data-[travel=scrubbing]/travel:opacity-25"
                preserveAspectRatio="none"
                viewBox={`0 0 ${STOCK_LINE_VIEW.width} ${STOCK_LINE_VIEW.height}`}
              >
                <path
                  d={line.path}
                  fill="none"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <span
                aria-hidden
                className="absolute inset-x-0 border-border-strong border-t border-dashed opacity-70"
                style={{ top: `${line.first.y * 100}%` }}
              />
              <div className="absolute inset-0" ref={revealRef}>
                <svg
                  aria-hidden="true"
                  className="size-full overflow-visible"
                  preserveAspectRatio="none"
                  viewBox={`0 0 ${STOCK_LINE_VIEW.width} ${STOCK_LINE_VIEW.height}`}
                >
                  <defs>
                    <linearGradient
                      id={`${titleId}-fill`}
                      x1="0"
                      x2="0"
                      y1="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="currentColor"
                        stopOpacity="0.24"
                      />
                      <stop
                        offset="100%"
                        stopColor="currentColor"
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>
                  <path d={line.area} fill={`url(#${titleId}-fill)`} />
                  <path
                    d={line.path}
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>
              <span
                aria-hidden
                className="absolute top-0 left-0 size-0"
                ref={dotRef}
              >
                <span className="stock-dot-pulse absolute -inset-1.5 hidden rounded-full bg-current group-data-[travel=still]/travel:block" />
                <span className="absolute -inset-1.5 rounded-full bg-current ring-[3px] ring-surface-raised" />
                <span
                  className="absolute bottom-3.5 left-0 w-max rounded-full bg-text-primary px-2 py-0.5 font-semibold text-surface-raised text-xs tabular-nums opacity-0 transition-opacity duration-150 ease-standard group-data-[travel=moving]/travel:opacity-100 group-data-[travel=scrubbing]/travel:opacity-100"
                  ref={dateRef}
                />
              </span>
            </div>
            <p className="mt-1.5 flex justify-between text-text-tertiary text-xs tabular-nums">
              <span>
                {formatStockAxisLabel(line.first.timeMs, locale, "MAX")}
              </span>
              <span>{t("stockLoan.today")}</span>
            </p>
          </>
        ) : hasNoHistory ? (
          <p className="py-10 text-center text-sm text-text-secondary">
            {t("stock.browse.chartNoData")}
          </p>
        ) : (
          <div aria-busy="true">
            <Skeleton className="mt-3 h-4.5 w-64 max-w-full rounded" />
            <Skeleton className="mt-1.5 h-10 w-44 rounded-control sm:h-12" />
            <Skeleton className="mt-3 h-32 w-full rounded-control sm:h-44" />
            <Skeleton className="mt-1.5 h-4 w-20 rounded" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Segments
          active={period}
          ariaLabel={t("tokenizedStock.rangeAria")}
          className="flex-1"
          onIntent={(next) => prefetchStock(token.symbol, next)}
          onSelect={setPeriod}
          options={WHAT_IF_PERIODS.map((key) => ({
            ariaLabel: t(PERIOD_NAME_KEYS[key]),
            key,
            label: key === "MAX" ? "Max" : key
          }))}
        />
        <Segments
          active={amount}
          ariaLabel={t("stock.whatIf.amountAria")}
          className="flex-[1.35]"
          isDense
          onSelect={setAmount}
          options={WHAT_IF_AMOUNTS.map((key) => ({
            key,
            label: formatStockCurrency(key, locale, {
              maximumFractionDigits: 0
            })
          }))}
          // "1 000 $US" is the long one on a narrow phone.
          shares={AMOUNT_SHARES}
        />
      </div>

      {showBuy ? (
        <div className="mt-3 flex items-start gap-2">
          <TokenizedStockTradeLinks
            className="min-w-0 flex-1 sm:flex-[1.6]"
            contractAddress={token.contractAddress}
            hasLiquidity={token.tradable !== false}
            iconUrl={token.iconUrl}
            key={token.symbol}
            name={token.name}
            pricePending={token.pricePending === true}
            priceUsd={token.price}
            sides="buy"
            size="lg"
            symbol={token.symbol}
            transferPaused={token.transferPaused === true}
          />
          <button
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border-default px-4 font-semibold text-sm text-text-primary transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover active:scale-[0.97] disabled:opacity-50 motion-reduce:active:scale-100 sm:flex-1",
              FOCUS_RING_CLASS
            )}
            disabled={!(isCurrent && line)}
            onClick={() => {
              hapticSelection();
              setSharing("open");
            }}
            type="button"
          >
            <ArrowUpOnSquareIcon aria-hidden className="size-icon-md" />
            {t("stock.whatIf.share")}
          </button>
        </div>
      ) : null}

      <p className="mt-3 text-pretty text-text-tertiary text-xs">
        {t("stock.whatIf.note")}
      </p>

      {sharing !== "never" && line ? (
        <Suspense fallback={null}>
          <WhatIfShareDialog
            amount={amount}
            line={line}
            name={name}
            onClose={() => setSharing("closed")}
            open={sharing === "open"}
            symbol={formatStockSymbol(token.symbol)}
          />
        </Suspense>
      ) : null}
    </div>
  );
};

export default StockWhatIf;
