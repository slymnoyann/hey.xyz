import {
  ArrowsRightLeftIcon,
  ArrowTrendingUpIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  WalletIcon
} from "@heroicons/react/24/outline";
import { type ComponentType, type SVGProps, useMemo } from "react";
import { Link } from "react-router";
import StockWhatIfSkeleton from "@/components/Stock/WhatIf/StockWhatIfSkeleton";
import StockWhatIfSlot from "@/components/Stock/WhatIf/StockWhatIfSlot";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { pickWhatIfTokens } from "@/helpers/stockWhatIf";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import {
  STOCK_COMPLIANCE_URL,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import "@/components/Shared/MoneySheet/money.css";

const POINTS: {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  key: TranslationKey;
}[] = [
  { Icon: ArrowTrendingUpIcon, key: "stock.browse.introPointPrice" },
  { Icon: ArrowsRightLeftIcon, key: "stock.browse.introPointTrade" },
  { Icon: WalletIcon, key: "stock.browse.introPointWallet" }
];

const TITLE_ID = "stock-intro-title";

/** What a stock token is, for whoever asks. */
const HowItWorks = () => {
  const { t } = useLocale();

  return (
    <details className="money-details group/how mt-3 border-border-subtle border-t pt-1">
      <summary
        className={cn(
          "flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control font-semibold text-sm text-text-primary [&::-webkit-details-marker]:hidden",
          FOCUS_RING_CLASS
        )}
        onClick={hapticSelection}
      >
        {t("stock.browse.howItWorks")}
        <ChevronDownIcon
          aria-hidden
          className="size-icon-sm shrink-0 text-text-tertiary transition-transform duration-200 ease-standard group-open/how:rotate-180"
        />
      </summary>
      <ul className="space-y-3 pt-1 pb-2">
        {POINTS.map(({ Icon, key }) => (
          <li className="flex items-start gap-3" key={key}>
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-text"
            >
              <Icon className="size-icon-sm" />
            </span>
            <span className="text-pretty pt-1.5 text-sm text-text-secondary">
              {t(key)}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
};

interface StockIntroCardProps {
  /** The companies are still on their way; everything else is already true. */
  isPending?: boolean;
  /** No Hey account yet: the next step is looking around, not funding. */
  isVisitor: boolean;
  tokens: readonly TokenizedStockCatalogToken[];
}

/**
 * The top of the page for a reader who holds no stock yet.
 *
 * It used to explain itself in three bullet points over 500 tickers. Now it lets
 * the reader try the thing: pick a company they know and see what a hundred
 * dollars would have become. What a stock token is stays one tap away.
 */
const StockIntroCard = ({
  isPending = false,
  isVisitor,
  tokens
}: StockIntroCardProps) => {
  const { t } = useLocale();
  const known = useMemo(() => pickWhatIfTokens(tokens), [tokens]);

  return (
    <div className="space-y-4">
      <article
        aria-labelledby={TITLE_ID}
        className={cn(
          SURFACE_CARD_CLASS,
          "isolate overflow-hidden px-4 pt-3 pb-4 sm:px-5 sm:pt-4 sm:pb-5"
        )}
      >
        {known.length > 0 ? (
          <StockWhatIfSlot showBuy titleId={TITLE_ID} tokens={known} />
        ) : isPending ? (
          <StockWhatIfSkeleton titleId={TITLE_ID} />
        ) : null}
        <HowItWorks />
        <p className="text-text-tertiary text-xs">
          {t("stock.browse.introCompliance")}{" "}
          <a
            className={cn(
              FOCUS_RING_CLASS,
              // The text is 12px; the pseudo-element pads the tap area to 44px.
              "relative underline decoration-border-strong underline-offset-2 transition-colors duration-150 ease-standard before:absolute before:-inset-x-1 before:-inset-y-4 before:content-[''] hover:text-text-secondary"
            )}
            href={STOCK_COMPLIANCE_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            {t("tokenizedStock.complianceLink")}
          </a>
        </p>
      </article>
      {isVisitor ? null : (
        <Link
          className={cn(
            SURFACE_CARD_CLASS,
            "flex min-h-12 items-center gap-3 px-4 py-2 font-semibold text-sm text-text-primary transition-colors duration-150 ease-standard hover:bg-surface-hover",
            FOCUS_RING_CLASS
          )}
          onClick={hapticSelection}
          to="/bridge"
        >
          <img
            alt=""
            className="size-6 shrink-0"
            height={24}
            src="/tokens/usdc.svg"
            width={24}
          />
          <span className="min-w-0 flex-1">
            {t("stock.browse.introAddFunds")}
          </span>
          <ChevronRightIcon
            aria-hidden
            className="size-icon-sm shrink-0 text-text-tertiary"
          />
        </Link>
      )}
    </div>
  );
};

export default StockIntroCard;
