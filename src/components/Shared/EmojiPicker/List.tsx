import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { ChangeEvent, MouseEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import EmojiCategoryTabs from "@/components/Shared/EmojiPicker/EmojiCategoryTabs";
import EmojiGrid from "@/components/Shared/EmojiPicker/EmojiGrid";
import Skeleton from "@/components/Shared/Skeleton";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import Input from "@/components/Shared/UI/Input";
import {
  type EmojiPickerCategory,
  getEmojisForPickerCategory
} from "@/helpers/emojis/emojiCategories";
import { EMOJI_PICKER_SEARCH_LIMIT } from "@/helpers/emojis/emojiConstants";
import { filterEmojisByQuery } from "@/helpers/emojis/emojiSearch";
import { isDesktopViewport } from "@/helpers/isDesktopViewport";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import useEmojis from "@/hooks/prosekit/useEmojis";
import { useLocale } from "@/hooks/useLocale";
import useRecentEmojis from "@/hooks/useRecentEmojis";

interface ListProps {
  setEmoji: (emoji: string) => void;
}

const List = ({ setEmoji }: ListProps) => {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState("");
  const { addRecentEmoji, recentEmojiChars } = useRecentEmojis();
  const [sessionRecentEmojiChars] = useState(recentEmojiChars);
  const [activeCategory, setActiveCategory] = useState<EmojiPickerCategory>(
    () => (sessionRecentEmojiChars.length > 0 ? "recent" : "smileysPeople")
  );
  const hasSearchQuery = searchText.trim().length >= 1;
  const { allEmojis, error, isLoading } = useEmojis({
    minQueryLength: 1,
    query: searchText
  });

  const emojis = useMemo(() => {
    if (!allEmojis) {
      return [];
    }

    if (hasSearchQuery) {
      return filterEmojisByQuery(
        allEmojis,
        searchText,
        EMOJI_PICKER_SEARCH_LIMIT
      );
    }

    return getEmojisForPickerCategory(
      allEmojis,
      activeCategory,
      sessionRecentEmojiChars
    );
  }, [
    activeCategory,
    allEmojis,
    hasSearchQuery,
    searchText,
    sessionRecentEmojiChars
  ]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchText(event.target.value);
  };

  const handleClearSearch = (e: MouseEvent) => {
    e.preventDefault();
    stopEventPropagation(e);
    setSearchText("");
  };

  const handleSelectEmoji = (emoji: string) => {
    addRecentEmoji(emoji);
    setEmoji(emoji);
  };

  useEffect(() => {
    if (!isDesktopViewport()) {
      return;
    }

    inputRef.current?.focus();
  }, []);

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={{ message: t("home.composer.emojiLoadError") }}
        title={t("common.errors.somethingWentWrong")}
      />
    );
  }

  if (isLoading) {
    return (
      <div aria-busy="true" className="space-y-3 p-3">
        <Skeleton className="h-10 w-full rounded-control" />
        <div className="grid grid-cols-8 gap-2">
          {Array.from({ length: 32 }, (_, index) => (
            <Skeleton
              className="aspect-square rounded-control"
              key={`emoji-skeleton-${index}`}
            />
          ))}
        </div>
        <span className="sr-only">{t("home.composer.loadingEmojis")}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="w-full p-2.5 pt-3 pb-0">
        <Input
          className="rounded-control px-3 py-2"
          iconLeft={<MagnifyingGlassIcon aria-hidden />}
          iconRight={
            searchText ? (
              <button
                aria-label={t("common.accessibility.clearSearch")}
                className="relative inline-flex items-center justify-center before:absolute before:-inset-3 before:content-['']"
                onClick={handleClearSearch}
                type="button"
              >
                <XMarkIcon
                  aria-hidden
                  className="size-icon-lg cursor-pointer"
                />
              </button>
            ) : (
              <XMarkIcon aria-hidden className="invisible size-icon-lg" />
            )
          }
          onChange={handleChange}
          onClick={(e) => {
            e.preventDefault();
            stopEventPropagation(e);
          }}
          placeholder={t("home.composer.emojiSearch")}
          ref={inputRef}
          type="text"
          value={searchText}
        />
      </div>
      <EmojiGrid emojis={emojis} onSelect={handleSelectEmoji} />
      {hasSearchQuery ? null : (
        <EmojiCategoryTabs
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />
      )}
    </div>
  );
};

export default List;
