import { Menu, MenuButton, MenuItem } from "@headlessui/react";
import {
  ArrowDownIcon,
  ArrowsUpDownIcon,
  MagnifyingGlassIcon
} from "@heroicons/react/24/outline";
import { StarIcon } from "@heroicons/react/24/solid";
import type { ReactNode } from "react";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import Input from "@/components/Shared/UI/Input";
import {
  STOCK_SORT_LABEL_KEYS,
  type StockListSort
} from "@/components/Stock/stockListSort";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { centerInRow } from "@/helpers/scroll/centerInRow";
import {
  SIDEBAR_SEARCH_WELL_CLASS,
  SURFACE_FLOAT_DROPDOWN_CLASS
} from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";

export interface StockFilterOption {
  count?: number;
  /** A mark before the label, for a list that is somebody else's. */
  icon?: ReactNode;
  key: string;
  label: string;
}

/** The watchlist's chip carries the star it is filled with. */
export const WATCHLIST_FILTER = "watchlist";

/**
 * One row of filters where one is always on. Used for what the list shows and,
 * inside ETFs, for the kind of fund.
 */
export const StockFilterChips = ({
  active,
  ariaLabel,
  onSelect,
  options
}: {
  active: string;
  ariaLabel: string;
  onSelect: (key: string) => void;
  options: readonly StockFilterOption[];
}) => {
  const { locale } = useLocale();

  return (
    /* biome-ignore lint/a11y/useSemanticElements: a pressed-button group; a fieldset would add a legend to the layout. */
    <div
      aria-label={ariaLabel}
      className="stock-chips no-scrollbar scroll-fade-x relative -mx-3.5 flex scroll-px-3.5 items-center gap-1.5 overflow-x-auto overscroll-x-contain px-3.5 py-1 sm:-mx-5 sm:scroll-px-5 sm:px-5"
      role="group"
    >
      {options.map((option) => {
        const isActive = option.key === active;

        return (
          <button
            aria-pressed={isActive}
            className={cn(
              "relative inline-flex min-h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 font-semibold text-xs ring-inset transition-[color,box-shadow,transform] duration-200 ease-standard before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] active:scale-95 motion-reduce:active:scale-100",
              isActive
                ? "text-surface-raised"
                : "text-text-secondary ring-1 ring-border-default hover:text-text-primary hover:ring-border-strong",
              FOCUS_RING_CLASS
            )}
            key={option.key}
            onClick={(event) => {
              if (!isActive) {
                hapticSelection();
                onSelect(option.key);
              }

              centerInRow(event.currentTarget);
            }}
            type="button"
          >
            {option.key === WATCHLIST_FILTER ? (
              <StarIcon
                aria-hidden
                className="size-icon-2xs shrink-0 text-warning-500"
              />
            ) : (
              option.icon
            )}
            {option.label}
            {option.count ? (
              <span className="tabular-nums opacity-65">
                {formatLocaleNumber(option.count, {}, locale)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
};

interface StockSortMenuProps {
  active: StockListSort;
  isReversed: boolean;
  /** Choosing the active one again reads it the other way. */
  onSelect: (sort: StockListSort, isReversed: boolean) => void;
  options: readonly StockListSort[];
}

const StockSortMenu = ({
  active,
  isReversed,
  onSelect,
  options
}: StockSortMenuProps) => {
  const { t } = useLocale();

  return (
    <Menu as="div" className="relative shrink-0">
      {({ close, open }) => (
        <>
          <MenuButton
            aria-label={`${t("stock.browse.sortAria")}: ${t(STOCK_SORT_LABEL_KEYS[active])}`}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-border-default bg-surface-raised px-3.5 font-semibold text-sm text-text-primary transition-[background-color,border-color,transform] duration-150 ease-standard hover:border-border-strong active:scale-[0.97] motion-reduce:active:scale-100",
              FOCUS_RING_CLASS
            )}
          >
            <ArrowsUpDownIcon
              aria-hidden
              className="size-icon-sm shrink-0 text-text-secondary"
            />
            {t(STOCK_SORT_LABEL_KEYS[active])}
          </MenuButton>
          <OverflowMenuItems
            anchor="bottom end"
            close={close}
            dropdownClassName={cn(
              "z-anchored mt-2 w-max min-w-44 origin-top-right rounded-control border border-border-default focus:outline-hidden",
              SURFACE_FLOAT_DROPDOWN_CLASS
            )}
            open={open}
            origin="top-right"
            staticItems={false}
          >
            {options.map((option) => {
              const isActive = option === active;

              return (
                <MenuItem
                  as="button"
                  className={({ focus }: { focus: boolean }) =>
                    cn(
                      { "dropdown-active": focus },
                      "m-2 flex min-h-9 w-[calc(100%-1rem)] cursor-pointer items-center justify-between gap-4 rounded-control px-3 text-left text-sm",
                      isActive && "font-semibold text-text-primary"
                    )
                  }
                  key={option}
                  onClick={() => {
                    hapticSelection();
                    onSelect(option, isActive && !isReversed);
                  }}
                  type="button"
                >
                  {t(STOCK_SORT_LABEL_KEYS[option])}
                  {isActive ? (
                    <>
                      <ArrowDownIcon
                        aria-hidden
                        className={cn(
                          "size-icon-sm shrink-0 transition-transform duration-200 ease-standard",
                          isReversed && "rotate-180"
                        )}
                      />
                      <span className="sr-only">
                        {t(
                          option === "name"
                            ? isReversed
                              ? "stock.browse.sortZToA"
                              : "stock.browse.sortAToZ"
                            : isReversed
                              ? "stock.browse.sortLowFirst"
                              : "stock.browse.sortHighFirst"
                        )}
                      </span>
                    </>
                  ) : null}
                </MenuItem>
              );
            })}
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

interface StockListToolbarProps extends StockSortMenuProps {
  onQueryChange: (query: string) => void;
  query: string;
}

/** Search takes the room; how the list is ordered is one button beside it. */
const StockListToolbar = ({
  onQueryChange,
  query,
  ...sort
}: StockListToolbarProps) => {
  const { t } = useLocale();

  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <Input
          aria-label={t("home.composer.stockPicker.search")}
          className="h-10.5 py-0 pr-3 pl-2 text-sm placeholder:text-text-tertiary"
          iconLeft={
            <MagnifyingGlassIcon
              aria-hidden
              className="size-icon-md text-text-tertiary"
            />
          }
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t("home.composer.stockPicker.search")}
          type="search"
          value={query}
          wrapperClassName={SIDEBAR_SEARCH_WELL_CLASS}
        />
      </div>
      <StockSortMenu {...sort} />
    </div>
  );
};

export default StockListToolbar;
