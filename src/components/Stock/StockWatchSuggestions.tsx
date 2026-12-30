import { StarIcon } from "@heroicons/react/24/outline";
import { useMemo } from "react";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { pickWhatIfTokens } from "@/helpers/stockWhatIf";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";

const SHOWN = 6;

interface StockWatchSuggestionsProps {
  onAdd: (contractAddress: string) => void;
  tokens: readonly TokenizedStockCatalogToken[];
  /** Lowercase contract addresses. */
  watched: ReadonlySet<string>;
}

/**
 * The first stars, one tap each, under a watchlist that has hardly begun: a row
 * on a phone has none of its own, so each used to cost a visit to its page.
 */
const StockWatchSuggestions = ({
  onAdd,
  tokens,
  watched
}: StockWatchSuggestionsProps) => {
  const { t } = useLocale();
  const picks = useMemo(
    () =>
      pickWhatIfTokens(tokens)
        .filter((token) => !watched.has(token.contractAddress.toLowerCase()))
        .slice(0, SHOWN),
    [tokens, watched]
  );

  return (
    <ul className="motion-fade-in flex list-none flex-wrap justify-center gap-2 pt-1.5">
      {picks.map((token) => {
        const name = spokenCompanyName(token.name);

        return (
          <li key={token.contractAddress}>
            <button
              aria-label={`${t("stock.browse.watchlistAdd")}: ${name}`}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border border-border-default bg-surface-raised pr-3.5 pl-2 font-semibold text-sm text-text-primary transition-[background-color,border-color,transform] duration-150 ease-standard hover:border-border-strong hover:bg-surface-hover active:scale-95 motion-reduce:active:scale-100",
                FOCUS_RING_CLASS
              )}
              onClick={() => {
                hapticSelection();
                onAdd(token.contractAddress);
              }}
              type="button"
            >
              <StockLogo
                className="size-7 rounded-icon"
                iconUrl={token.iconUrl}
                name={token.name}
                pixels={28}
              />
              {name}
              <StarIcon
                aria-hidden
                className="size-icon-sm text-text-tertiary"
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export default StockWatchSuggestions;
