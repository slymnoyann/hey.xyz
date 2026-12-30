import { Link } from "react-router";
import Segments from "@/components/Shared/UI/Segments";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import {
  STOCK_ADD_ETH_PATH,
  STOCK_ADD_USDC_PATH,
  STOCK_COMPLIANCE_URL
} from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";

/**
 * What the trade sheet and the loan sheet add to the shared money parts
 * (`MoneySheet/AmountParts`): their asset pill, tabs, funding link and notice.
 */

/** Asset pill for an amount row, the mark on the left and the symbol beside it. */
const ASSET_CHIP_CLASS =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-surface-raised pr-2.5 pl-1 font-semibold text-sm text-text-primary shadow-card ring-1 ring-border-subtle ring-inset dark:bg-fill-control dark:shadow-none";

/** Served by us: the one row a reader checks before signing costs no other host. */
export const USDC_ICON_URL = "/tokens/usdc.svg";

export const AssetChip = ({
  iconUrl,
  symbol
}: {
  iconUrl?: string | null;
  symbol: string;
}) => (
  <span className={ASSET_CHIP_CLASS}>
    <StockLogo
      className="size-6 rounded-full text-xs"
      iconUrl={iconUrl ?? null}
      isEager
      name={symbol.replace(/^\$/, "")}
      pixels={24}
    />
    {symbol}
  </span>
);

/** The sheet closes by itself: every dialog does when the page changes. */
export const FundingLink = ({ needsEth = false }: { needsEth?: boolean }) => {
  const { t } = useLocale();

  return (
    <Link
      className={cn(FOCUS_RING_CLASS, "underline")}
      to={needsEth ? STOCK_ADD_ETH_PATH : STOCK_ADD_USDC_PATH}
    >
      {t("tokenizedStock.trade.fundingLink")}
    </Link>
  );
};

/** The pill switch at the top of a sheet: buy or sell, repay or borrow. */
export const SheetTabs = <T extends string>({
  active,
  legend,
  onChange,
  options
}: {
  active: T;
  legend: string;
  onChange: (tab: T) => void;
  options: readonly { key: T; label: string }[];
}) => (
  <Segments
    active={active}
    ariaLabel={legend}
    isTall
    onSelect={onChange}
    options={options}
  />
);

export const SheetDisclaimer = ({ lead }: { lead?: string }) => {
  const { t } = useLocale();

  return (
    <p className="border-border-subtle border-t pt-3 text-text-tertiary text-xs">
      {lead ? `${lead} ` : null}
      {t("tokenizedStock.disclaimer")}{" "}
      <a
        className={cn(
          FOCUS_RING_CLASS,
          "underline transition-colors duration-150 ease-standard hover:text-text-secondary"
        )}
        href={STOCK_COMPLIANCE_URL}
        rel="noopener noreferrer"
        target="_blank"
      >
        {t("tokenizedStock.complianceLink")}
      </a>
    </p>
  );
};
