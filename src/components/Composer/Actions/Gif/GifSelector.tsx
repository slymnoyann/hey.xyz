import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { Dispatch, KeyboardEvent, SetStateAction } from "react";
import { useEffect, useRef, useState } from "react";
import Input from "@/components/Shared/UI/Input";
import { STATIC_IMAGES_URL } from "@/data/constants";
import cn from "@/helpers/cn";
import {
  GIPHY_DEFAULT_POPULAR_QUERY,
  GIPHY_FILTERS,
  type GiphyPickerSource,
  resolveGiphyLang
} from "@/helpers/giphy";
import { hapticSelection } from "@/helpers/haptics";
import { COMPACT_COMPOSER_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { useDebounce, useMediaQuery } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import type { IGif } from "@/types/giphy";
import Gifs from "./Gifs";

interface GifSelectorProps {
  setGifAttachment: (gif: IGif) => void;
  setShowModal: Dispatch<SetStateAction<boolean>>;
}

const GifSelector = ({ setGifAttachment, setShowModal }: GifSelectorProps) => {
  const { locale, t } = useLocale();
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const isCompactSheet = useMediaQuery(COMPACT_COMPOSER_MAX_WIDTH_QUERY);
  const [searchText, setSearchText] = useState("");
  const [activeFilterId, setActiveFilterId] = useState(
    GIPHY_FILTERS[0]?.id ?? "popular"
  );
  const debouncedSearch = useDebounce(searchText, 200);
  const trimmedSearch = debouncedSearch.trim();
  const hasSearch = trimmedSearch.length > 0;

  const activeFilter =
    GIPHY_FILTERS.find((filter) => filter.id === activeFilterId) ??
    GIPHY_FILTERS[0];

  const source: GiphyPickerSource =
    hasSearch || activeFilter?.id !== "popular" ? "search" : "trending";
  const effectiveQuery = hasSearch
    ? trimmedSearch
    : (activeFilter?.query ?? GIPHY_DEFAULT_POPULAR_QUERY);

  useEffect(() => {
    if (isCompactSheet) {
      return;
    }

    searchRef.current?.focus();
  }, [isCompactSheet]);

  const handleFilterClick = (filterId: string) => {
    hapticSelection();
    setActiveFilterId(filterId);
    setSearchText("");
  };

  const handleClearSearch = () => {
    setSearchText("");
    searchRef.current?.focus();
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape" || !searchText) {
      return;
    }

    event.preventDefault();
    handleClearSearch();
  };

  return (
    <div className="flex h-[min(72dvh,40rem)] flex-col">
      <div className="shrink-0 px-4 pt-3 pb-3 sm:px-5">
        <Input
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          className="min-h-11"
          enterKeyHint="search"
          iconLeft={
            <MagnifyingGlassIcon aria-hidden className="size-icon-sm" />
          }
          iconRight={
            searchText ? (
              <button
                aria-label={t("common.accessibility.clearSearch")}
                className="inline-flex size-11 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover"
                onClick={handleClearSearch}
                type="button"
              >
                <XMarkIcon aria-hidden className="size-icon-sm" />
              </button>
            ) : undefined
          }
          inputMode="search"
          onChange={(event) => setSearchText(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder={t("home.composer.gifSearch")}
          ref={searchRef}
          spellCheck={false}
          type="search"
          value={searchText}
          wrapperClassName="rounded-full"
        />
        <div
          aria-label={t("home.composer.gifSelect")}
          className={cn(
            "mt-3 flex shrink-0 gap-2 overflow-x-auto pb-0.5",
            "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          )}
          role="tablist"
        >
          {GIPHY_FILTERS.map((filter) => {
            const isActive = !hasSearch && activeFilterId === filter.id;

            return (
              <button
                aria-selected={isActive}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-medium text-sm transition-colors duration-150 ease-standard",
                  isActive
                    ? "bg-brand-500/15 text-brand-text"
                    : "bg-surface-inset text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover"
                )}
                key={filter.id}
                onClick={() => handleFilterClick(filter.id)}
                role="tab"
                type="button"
              >
                <span aria-hidden>{filter.emoji}</span>
                <span>{t(filter.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 sm:px-4"
        ref={scrollRootRef}
      >
        <Gifs
          lang={resolveGiphyLang(locale)}
          query={effectiveQuery}
          scrollRootRef={scrollRootRef}
          setGifAttachment={setGifAttachment}
          setSearchText={setSearchText}
          setShowModal={setShowModal}
          source={source}
        />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-border-default border-t px-4 py-2.5 text-text-secondary text-xs sm:px-5">
        <span>{t("home.composer.gifPoweredBy")}</span>
        <img
          alt={t("common.giphyAlt")}
          className="h-3 opacity-80"
          src={`${STATIC_IMAGES_URL}/brands/giphy.png`}
        />
      </div>
    </div>
  );
};

export default GifSelector;
