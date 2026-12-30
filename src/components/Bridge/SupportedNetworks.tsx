import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { memo, useState } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import { shortNetworkName } from "@/helpers/bridge/assets";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import type { LifiChain } from "@/helpers/lifi/types";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { ChainLogo, FEATURED_CHAIN_IDS } from "./BridgeAssets";

interface SupportedNetworksProps {
  chains: LifiChain[];
  onSelect: (chain: LifiChain) => void;
  selectedChainId: number | null;
}

const GRID_CLASS = "grid grid-cols-4 gap-1 sm:grid-cols-8";

const NetworkTile = ({
  chain,
  isSelected,
  onSelect
}: {
  chain: LifiChain;
  isSelected: boolean;
  onSelect: (chain: LifiChain) => void;
}) => (
  <li>
    <button
      aria-label={chain.name}
      aria-pressed={isSelected}
      className={cn(
        "flex h-full w-full flex-col items-center gap-1.5 rounded-control px-1 py-2 transition-[background-color,transform] duration-150 ease-standard active:scale-[0.97] motion-reduce:active:scale-100",
        isSelected ? "bg-surface-selected" : "hover:bg-surface-hover",
        FOCUS_RING_CLASS
      )}
      onClick={() => onSelect(chain)}
      type="button"
    >
      <ChainLogo chain={chain} sizeClassName="size-10" />
      <span
        className={cn(
          "w-full truncate text-center text-xs",
          isSelected ? "font-semibold text-brand-text" : "text-text-secondary"
        )}
      >
        {shortNetworkName(chain.name)}
      </span>
    </button>
  </li>
);

const NetworkTileSkeleton = () => (
  <li className="flex flex-col items-center gap-1.5 px-1 py-2">
    <Skeleton className="size-10 rounded-full" />
    <span className="flex h-4 items-center">
      <Skeleton className="h-3 w-12 rounded" />
    </span>
  </li>
);

/** Where to? The best known networks, and all the others one tap away. */
const SupportedNetworks = ({
  chains,
  onSelect,
  selectedChainId
}: SupportedNetworksProps) => {
  const { t } = useLocale();
  const [isExpanded, setIsExpanded] = useState(false);
  const featured = FEATURED_CHAIN_IDS.flatMap(
    (chainId) => chains.find((chain) => chain.id === chainId) ?? []
  );
  const rest = chains
    .filter((chain) => !FEATURED_CHAIN_IDS.includes(chain.id))
    .sort((left, right) => left.name.localeCompare(right.name, "en"));

  return (
    <section
      aria-labelledby="bridge-networks"
      className={cn(SURFACE_CARD_CLASS, "p-4 sm:p-5")}
    >
      <h2
        className="font-semibold text-base text-text-primary"
        id="bridge-networks"
      >
        {t("lifi.supportedNetworks")}
      </h2>

      <ul className={cn(GRID_CLASS, "mt-3")}>
        {featured.length > 1
          ? featured.map((chain) => (
              <NetworkTile
                chain={chain}
                isSelected={chain.id === selectedChainId}
                key={chain.id}
                onSelect={onSelect}
              />
            ))
          : FEATURED_CHAIN_IDS.map((chainId) => (
              <NetworkTileSkeleton key={chainId} />
            ))}
      </ul>

      {isExpanded ? (
        <ul className={cn(GRID_CLASS, "motion-fade-in mt-1")}>
          {rest.map((chain) => (
            <NetworkTile
              chain={chain}
              isSelected={chain.id === selectedChainId}
              key={chain.id}
              onSelect={onSelect}
            />
          ))}
        </ul>
      ) : null}

      <button
        aria-expanded={isExpanded}
        className={cn(
          "mt-2 flex min-h-11 w-full items-center justify-center gap-1 rounded-control font-semibold text-brand-text text-sm transition-colors duration-150 ease-standard hover:bg-surface-hover",
          // Its room is kept while the list is on its way.
          rest.length === 0 && "invisible",
          FOCUS_RING_CLASS
        )}
        onClick={() => setIsExpanded((current) => !current)}
        type="button"
      >
        {isExpanded
          ? t("lifi.showFewerNetworks")
          : formatTranslation(t("lifi.showAllNetworks"), {
              count: chains.length
            })}
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "size-icon-sm transition-transform duration-200 ease-standard",
            isExpanded && "rotate-180"
          )}
        />
      </button>
    </section>
  );
};

export default memo(SupportedNetworks);
