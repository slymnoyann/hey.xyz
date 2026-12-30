import {
  ChevronLeftIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  StarIcon
} from "@heroicons/react/24/outline";
import { StarIcon as StarSolidIcon } from "@heroicons/react/24/solid";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import Input from "@/components/Shared/UI/Input";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatUsdLabel } from "@/helpers/lifi/amount";
import type { LifiChain } from "@/helpers/lifi/types";
import { useLocale } from "@/hooks/useLocale";
import { ChainLogo } from "./BridgeAssets";
import { PICKER_ROW_CLASS, pickerRowTone } from "./pickerRow";

/** On a phone the rest is one tap further, in the list of all networks. */
const RAIL_NETWORKS = 10;
/** Below a cent is what is left over from paying fees. */
const LEAST_WORTH_USD = 0.01;

interface PickerNetworksProps {
  /** The one that is looked at; null for all of them. */
  chainId: number | null;
  chains: LifiChain[];
  /** Null for all of them. */
  onSelect: (chainId: number | null) => void;
}

const AllNetworksMark = () => (
  <span
    aria-hidden
    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-inset text-text-primary dark:bg-fill-control"
  >
    <Squares2X2Icon className="size-icon-md" />
  </span>
);

/** The networks on a phone: a row of marks with their names. */
export const NetworkRail = ({
  chainId,
  chains,
  onMore,
  onSelect
}: PickerNetworksProps & { onMore: () => void }) => {
  const { t } = useLocale();
  const railRef = useRef<HTMLDivElement>(null);
  const picked = chains.find((chain) => chain.id === chainId);
  const shown = chains.slice(0, RAIL_NETWORKS);

  if (picked && !shown.includes(picked)) {
    shown.unshift(picked);
  }

  // The picked one may stand past the edge, or come from the list of them all.
  const pickedKey = chainId ?? "all";
  useLayoutEffect(() => {
    const rail = railRef.current;
    const pill = rail?.querySelector<HTMLElement>("[aria-pressed=true]");

    if (rail && pill && pickedKey) {
      rail.scrollTo({
        left: pill.offsetLeft - (rail.clientWidth - pill.offsetWidth) / 2
      });
    }
  }, [pickedKey]);

  const pill = (isPicked: boolean) =>
    cn(
      "flex h-11 shrink-0 items-center gap-2 rounded-full pr-3.5 pl-1.5 font-semibold text-sm ring-1 ring-inset transition-[background-color,color] duration-150 ease-standard",
      isPicked
        ? "bg-surface-selected text-brand-text ring-brand-500/30"
        : "text-text-secondary ring-border-subtle hover:bg-surface-hover hover:text-text-primary",
      FOCUS_RING_CLASS
    );

  return (
    <div
      className="no-scrollbar relative -mx-4 flex gap-1.5 overflow-x-auto px-4"
      ref={railRef}
    >
      <button
        aria-pressed={chainId === null}
        className={pill(chainId === null)}
        onClick={() => onSelect(null)}
        type="button"
      >
        <AllNetworksMark />
        {t("lifi.allChains")}
      </button>
      {shown.map((chain) => (
        <button
          aria-pressed={chain.id === chainId}
          className={pill(chain.id === chainId)}
          key={chain.id}
          onClick={() => onSelect(chain.id)}
          type="button"
        >
          <ChainLogo chain={chain} sizeClassName="size-8" />
          {chain.name}
        </button>
      ))}
      <button
        className={cn(pill(false), "pl-3.5")}
        onClick={onMore}
        type="button"
      >
        {t("lifi.selectChain")}
      </button>
    </div>
  );
};

const NetworkRow = ({
  children,
  isSelected,
  mark,
  name,
  onSelect,
  worth
}: {
  children?: ReactNode;
  isSelected: boolean;
  mark: ReactNode;
  name: string;
  onSelect: () => void;
  /** What the wallet holds there, in dollars. */
  worth: number | undefined;
}) => {
  const { locale } = useLocale();

  return (
    <li className="group/network relative">
      <button
        aria-current={isSelected || undefined}
        className={cn(
          PICKER_ROW_CLASS,
          pickerRowTone(isSelected),
          "min-h-12",
          children && "pr-12"
        )}
        data-stop
        onClick={onSelect}
        type="button"
      >
        {mark}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-sm text-text-primary">
            {name}
          </span>
          {worth && worth >= LEAST_WORTH_USD ? (
            <span className="block truncate text-text-secondary text-xs tabular-nums">
              {formatUsdLabel(worth, locale)}
            </span>
          ) : null}
        </span>
      </button>
      {children}
    </li>
  );
};

/** All networks, beside the tokens or, on a phone, a step of their own. */
export const NetworkList = ({
  chainId,
  chains,
  onBack,
  onSelect,
  onTogglePin,
  pinnedIds,
  total,
  worthOf
}: PickerNetworksProps & {
  onBack: () => void;
  onTogglePin: (chainId: number) => void;
  pinnedIds: number[];
  total: number | undefined;
  worthOf: (chainId: number) => number | undefined;
}) => {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const typed = query.trim().toLowerCase();
  const shown = chains.filter(({ name }) => name.toLowerCase().includes(typed));

  return (
    <>
      <div className="sticky top-0 z-local flex shrink-0 items-center gap-1 bg-surface-float-modal p-4 pb-3 sm:static sm:p-3 sm:pb-2">
        <button
          aria-label={t("lifi.back")}
          className={cn(
            "-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary sm:hidden",
            FOCUS_RING_CLASS
          )}
          onClick={onBack}
          type="button"
        >
          <ChevronLeftIcon aria-hidden className="size-icon-lg" />
        </button>
        <Input
          aria-label={t("lifi.searchNetworkPlaceholder")}
          autoComplete="off"
          data-stop
          iconLeft={<MagnifyingGlassIcon aria-hidden />}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && typed && shown[0]) {
              event.preventDefault();
              onSelect(shown[0].id);
            }
          }}
          placeholder={t("lifi.searchNetworkPlaceholder")}
          type="search"
          value={query}
          wrapperClassName="min-w-0 flex-1"
        />
      </div>
      <ul className="flex-1 overflow-y-auto px-2 pb-3">
        {typed ? null : (
          <NetworkRow
            isSelected={chainId === null}
            mark={<AllNetworksMark />}
            name={t("lifi.allChains")}
            onSelect={() => onSelect(null)}
            worth={total}
          />
        )}
        {shown.map((chain) => {
          const isPinned = pinnedIds.includes(chain.id);

          return (
            <NetworkRow
              isSelected={chain.id === chainId}
              key={chain.id}
              mark={<ChainLogo chain={chain} sizeClassName="size-8" />}
              name={chain.name}
              onSelect={() => onSelect(chain.id)}
              worth={worthOf(chain.id)}
            >
              <button
                aria-label={isPinned ? t("lifi.unpin") : t("lifi.pin")}
                aria-pressed={isPinned}
                className={cn(
                  "absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-full transition-[color,opacity] duration-150 ease-standard",
                  isPinned
                    ? "text-brand-text"
                    : "text-text-tertiary hover:text-text-primary sm:opacity-0 sm:group-hover/network:opacity-100 sm:focus-visible:opacity-100",
                  FOCUS_RING_CLASS
                )}
                onClick={() => onTogglePin(chain.id)}
                type="button"
              >
                {isPinned ? (
                  <StarSolidIcon aria-hidden className="size-icon-sm" />
                ) : (
                  <StarIcon aria-hidden className="size-icon-sm" />
                )}
              </button>
            </NetworkRow>
          );
        })}
        {shown.length === 0 ? (
          <li className="px-3 py-6 text-center text-sm text-text-secondary">
            {t("lifi.networkNotFound")}
          </li>
        ) : null}
      </ul>
    </>
  );
};
