import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import Skeleton from "@/components/Shared/Skeleton";
import { type AssetRow, isDoubtful } from "@/helpers/bridge/assetRows";
import { shortNetworkName } from "@/helpers/bridge/assets";
import { formatAssetAmount } from "@/helpers/bridge/format";
import cn from "@/helpers/cn";
import { formatUsdLabel } from "@/helpers/lifi/amount";
import { isLifiNativeToken } from "@/helpers/lifi/types";
import { useLocale } from "@/hooks/useLocale";
import { TokenOnNetwork } from "./BridgeAssets";
import { PICKER_ROW_CLASS, pickerRowTone } from "./pickerRow";
import { shortAddress } from "./RecipientChip";

const MASK = "••••";

/** LI.FI often gives a coin its symbol for a name. */
const FULL_NAMES: Record<string, string> = {
  DAI: "Dai Stablecoin",
  ETH: "Ethereum",
  GHO: "Gho Token",
  USDC: "USD Coin",
  USDE: "Ethena USDe",
  USDT: "Tether USD",
  WBTC: "Wrapped Bitcoin",
  WETH: "Wrapped Ether"
};

/** Null where the name says no more than the symbol does. */
const nameOf = ({ token }: AssetRow): string | null => {
  const name = token.name.trim();

  return name.toLowerCase() === token.symbol.trim().toLowerCase()
    ? (FULL_NAMES[token.symbol.toUpperCase()] ??
        (isLifiNativeToken(token.address) ? name : null))
    : name;
};

/**
 * Among all networks where it is, on one what it is called. Its address as well
 * where neither tells it from another one, or where it is in doubt.
 */
const descriptionOf = (
  row: AssetRow,
  isNamingNetwork: boolean,
  isNamesake: boolean
): string => {
  const address = shortAddress(row.token.address);
  const place = isNamingNetwork
    ? shortNetworkName(row.chain.name)
    : nameOf(row);

  if (!place) {
    return address;
  }

  return isNamesake || isDoubtful(row) ? `${place} · ${address}` : place;
};

/** What is held of a token, or what one costs. */
const HoldingCell = ({
  isHidden,
  isOld,
  row: { holding, token }
}: {
  isHidden: boolean;
  isOld: boolean;
  row: AssetRow;
}) => {
  const { locale } = useLocale();

  if (!holding) {
    return token.priceUSD && token.trust !== "flagged" ? (
      <span className="shrink-0 text-text-secondary text-xs tabular-nums">
        {formatUsdLabel(Number(token.priceUSD), locale)}
      </span>
    ) : null;
  }

  return (
    <span
      aria-busy={isOld || undefined}
      className="shrink-0 text-right tabular-nums transition-opacity duration-200 ease-standard aria-busy:opacity-60"
    >
      <span className="block font-semibold text-sm text-text-primary">
        {isHidden
          ? MASK
          : holding.valueUsd === null
            ? "—"
            : formatUsdLabel(holding.valueUsd, locale)}
      </span>
      <span className="block text-text-secondary text-xs">
        {isHidden
          ? token.symbol
          : `${formatAssetAmount(holding.amount, token.decimals, locale)} ${token.symbol}`}
      </span>
    </span>
  );
};

/** One token to choose, with what the wallet has of it. */
const AssetRowButton = ({
  isHidden,
  isNamesake,
  isNamingNetwork,
  isOld,
  isSelected,
  onPick,
  row
}: {
  /** The reader has balances covered. */
  isHidden: boolean;
  /** Another one on the same network goes by the same symbol. */
  isNamesake: boolean;
  /** Among tokens of other networks. */
  isNamingNetwork: boolean;
  /** From an earlier visit, and about to be read again. */
  isOld: boolean;
  isSelected: boolean;
  onPick: (row: AssetRow) => void;
  row: AssetRow;
}) => {
  const { t } = useLocale();
  const { chain, token } = row;

  return (
    <button
      aria-current={isSelected || undefined}
      className={cn(PICKER_ROW_CLASS, pickerRowTone(isSelected))}
      data-stop
      onClick={() => onPick(row)}
      type="button"
    >
      <TokenOnNetwork
        badgeClassName="ring-surface-float-modal"
        chain={isNamingNetwork ? chain : null}
        size="lg"
        token={token}
      />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1 font-semibold text-sm text-text-primary">
          <span className="truncate">{token.symbol}</span>
          {isDoubtful(row) ? (
            <ExclamationTriangleIcon
              aria-label={t("lifi.tokenDoubt")}
              className={cn(
                "size-icon-xs shrink-0",
                token.trust === "flagged"
                  ? "text-danger-text"
                  : "text-warning-text"
              )}
              role="img"
            />
          ) : null}
        </span>
        <span className="block truncate text-text-secondary text-xs">
          {descriptionOf(row, isNamingNetwork, isNamesake)}
        </span>
      </span>
      <HoldingCell isHidden={isHidden} isOld={isOld} row={row} />
    </button>
  );
};

export const AssetRowsSkeleton = ({ length }: { length: number }) => (
  <div aria-busy="true">
    {Array.from({ length }, (_, index) => (
      <div className="flex h-14 items-center gap-3 px-3" key={index}>
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-16 rounded" />
          <Skeleton className="h-3 w-28 rounded" />
        </div>
        <Skeleton className="h-3 w-12 rounded" />
      </div>
    ))}
  </div>
);

export default AssetRowButton;
