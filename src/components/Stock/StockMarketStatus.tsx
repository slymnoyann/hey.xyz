import cn from "@/helpers/cn";
import { isUsMarketOpen } from "@/helpers/usMarketStatus";
import { useLocale } from "@/hooks/useLocale";
import "@/components/Stock/stock.css";

/** Whether prices move right now: a dot that breathes while they do. */
const StockMarketStatus = ({
  className,
  isCalm = false,
  title
}: {
  className?: string;
  /** Without the breathing, for a feed full of cards. */
  isCalm?: boolean;
  /** When the price beside it was read. */
  title?: string;
}) => {
  const { t } = useLocale();
  const isOpen = isUsMarketOpen();

  return (
    <span
      className={cn("inline-flex min-w-0 items-center gap-1.5", className)}
      title={title}
    >
      <span
        aria-hidden
        className={cn(
          "relative size-1.5 shrink-0 rounded-full",
          isOpen ? "bg-success-500" : "bg-text-tertiary"
        )}
      >
        {isOpen && !isCalm ? (
          <span className="stock-dot-pulse absolute inset-0 rounded-full bg-success-500" />
        ) : null}
      </span>
      <span className="truncate">
        {t(isOpen ? "stock.browse.marketOpen" : "stock.browse.marketClosed")}
      </span>
    </span>
  );
};

export default StockMarketStatus;
