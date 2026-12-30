import { type KeyboardEvent, useRef } from "react";
import { formatSignedPercent } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { centerInRow } from "@/helpers/scroll/centerInRow";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";

interface TokenizedStockTabsProps {
  /** Contract address of the stock the card shows. */
  active: string;
  /** Hover, focus or a finger on its way: a chance to fetch the chart. */
  onIntent: (token: TokenizedStockCatalogToken) => void;
  onPick: (token: TokenizedStockCatalogToken) => void;
  panelId: string;
  tokens: readonly TokenizedStockCatalogToken[];
}

/**
 * Every stock a post names, with its day, in one row above the card.
 *
 * They used to be slides behind arrows and dots: a post about seven stocks
 * showed one, and nothing said which the others were.
 */
const TokenizedStockTabs = ({
  active,
  onIntent,
  onPick,
  panelId,
  tokens
}: TokenizedStockTabsProps) => {
  const { locale, t } = useLocale();
  const rowRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const from = tokens.findIndex((token) => token.contractAddress === active);
    const target = {
      ArrowLeft: (from - 1 + tokens.length) % tokens.length,
      ArrowRight: (from + 1) % tokens.length,
      End: tokens.length - 1,
      Home: 0
    }[event.key];

    if (target === undefined) {
      return;
    }

    event.preventDefault();
    onPick(tokens[target]);
    const tab = rowRef.current?.children[target];

    if (tab instanceof HTMLElement) {
      tab.focus({ preventScroll: true });
      centerInRow(tab);
    }
  };

  return (
    <div
      aria-label={t("tokenizedStock.cardsLabel")}
      className="stock-chips no-scrollbar scroll-fade-x relative -mx-4 -mt-1 mb-3 flex scroll-px-4 gap-1.5 overflow-x-auto overscroll-x-contain px-4 py-1"
      ref={rowRef}
      role="tablist"
    >
      {tokens.map((token) => {
        const isActive = token.contractAddress === active;
        const change = token.change24h ?? null;

        return (
          <button
            aria-controls={panelId}
            aria-label={`${spokenCompanyName(token.name)}${change === null ? "" : ` ${formatSignedPercent(change, locale)}`}`}
            aria-selected={isActive}
            className={cn(
              "relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full pr-2.5 pl-1.5 font-semibold text-xs ring-inset transition-[color,box-shadow,transform] duration-200 ease-standard before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] active:scale-95 motion-reduce:active:scale-100",
              isActive
                ? "text-surface-raised"
                : "text-text-primary ring-1 ring-border-default hover:ring-border-strong",
              FOCUS_RING_CLASS
            )}
            key={token.contractAddress}
            onClick={(event) => {
              if (!isActive) {
                hapticSelection();
                onPick(token);
              }

              centerInRow(event.currentTarget);
            }}
            onFocus={() => onIntent(token)}
            onKeyDown={handleKeyDown}
            onPointerEnter={() => onIntent(token)}
            role="tab"
            tabIndex={isActive ? 0 : -1}
            type="button"
          >
            <StockLogo
              className="size-5 rounded-full text-xs"
              iconUrl={token.iconUrl}
              name={token.name}
              pixels={20}
            />
            {token.ticker}
            {change === null ? null : (
              <span
                className={cn(
                  "font-medium tabular-nums transition-colors duration-200 ease-standard",
                  isActive
                    ? "opacity-80"
                    : change > 0
                      ? "text-success-text"
                      : change < 0
                        ? "text-danger-text"
                        : "text-text-secondary"
                )}
              >
                {formatSignedPercent(change, locale, { isShort: true })}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default TokenizedStockTabs;
