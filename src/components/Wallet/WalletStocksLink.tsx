import {
  ArrowTrendingUpIcon,
  ChevronRightIcon
} from "@heroicons/react/24/outline";
import { Link } from "react-router";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";

/**
 * On to the stocks, whose own way back leads here. A phone has no other link to
 * them but in its menu.
 */
const WalletStocksLink = () => {
  const { t } = useLocale();

  return (
    <Link
      className={cn(
        SURFACE_CARD_CLASS,
        "flex items-center gap-3 px-4 py-3 outline-none transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover active:scale-[0.99] motion-reduce:active:scale-100 sm:px-5"
      )}
      onClick={() => hapticSelection()}
      to="/stock"
    >
      <span
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success-500/10 text-success-text"
      >
        <ArrowTrendingUpIcon className="size-icon-lg" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-base text-text-primary leading-snug">
          {t("stock.pageTitle")}
        </span>
        <span className="block text-pretty text-sm text-text-secondary leading-snug">
          {t("wallet.stocksNote")}
        </span>
      </span>
      <ChevronRightIcon
        aria-hidden
        className="size-icon-md shrink-0 text-text-tertiary"
      />
    </Link>
  );
};

export default WalletStocksLink;
