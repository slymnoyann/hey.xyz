import type { MouseEvent, UIEvent } from "react";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import cn from "@/helpers/cn";
import {
  EMOJI_FONT_CLASSNAME,
  EMOJI_GRID_COLUMNS,
  EMOJI_PICKER_PAGE_SIZE
} from "@/helpers/emojis/emojiConstants";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import type { Emoji } from "@/types/misc";

interface EmojiGridProps {
  emojis: Emoji[];
  onSelect: (emoji: string) => void;
}

const LOAD_MORE_SCROLL_THRESHOLD_PX = 48;

const chunkEmojis = (emojis: Emoji[], columns: number): Emoji[][] => {
  const rows: Emoji[][] = [];

  for (let index = 0; index < emojis.length; index += columns) {
    rows.push(emojis.slice(index, index + columns));
  }

  return rows;
};

const EmojiGrid = ({ emojis, onSelect }: EmojiGridProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(EMOJI_PICKER_PAGE_SIZE);
  const visibleCountRef = useRef(visibleCount);
  const emojisLengthRef = useRef(emojis.length);

  useEffect(() => {
    visibleCountRef.current = visibleCount;
  }, [visibleCount]);

  useEffect(() => {
    emojisLengthRef.current = emojis.length;
  }, [emojis.length]);

  useEffect(() => {
    setVisibleCount(EMOJI_PICKER_PAGE_SIZE);
    visibleCountRef.current = EMOJI_PICKER_PAGE_SIZE;
  }, [emojis]);

  const loadMore = useCallback(() => {
    setVisibleCount((current) => {
      if (current >= emojisLengthRef.current) {
        return current;
      }

      return Math.min(
        current + EMOJI_PICKER_PAGE_SIZE,
        emojisLengthRef.current
      );
    });
  }, []);

  const maybeLoadMoreFromScroll = useCallback(() => {
    const element = scrollRef.current;

    if (!element) {
      return;
    }

    if (visibleCountRef.current >= emojisLengthRef.current) {
      return;
    }

    const distanceFromBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight;

    if (distanceFromBottom > LOAD_MORE_SCROLL_THRESHOLD_PX) {
      return;
    }

    loadMore();
  }, [loadMore]);

  const handleScroll = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      event.stopPropagation();
      maybeLoadMoreFromScroll();
    },
    [maybeLoadMoreFromScroll]
  );

  useLayoutEffect(() => {
    maybeLoadMoreFromScroll();
  }, [maybeLoadMoreFromScroll, visibleCount]);

  const visibleEmojis = useMemo(
    () => emojis.slice(0, visibleCount),
    [emojis, visibleCount]
  );

  const rows = useMemo(
    () => chunkEmojis(visibleEmojis, EMOJI_GRID_COLUMNS),
    [visibleEmojis]
  );

  const handleSelect =
    (emoji: string) => (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      stopEventPropagation(event);
      onSelect(emoji);
    };

  return (
    <div
      className="max-h-[14rem] overflow-y-auto p-2 pt-2"
      onScroll={handleScroll}
      ref={scrollRef}
    >
      {rows.map((row) => (
        <div
          className="grid grid-cols-8"
          key={row.map((emoji) => emoji.emoji).join("-")}
        >
          {row.map((emoji) => (
            <button
              aria-label={emoji.description}
              className={cn(
                "flex size-full items-center justify-center rounded-control py-1.5 text-[22px] leading-none transition-colors",
                "hover:bg-surface-hover focus-visible:bg-surface-hover",
                !emoji.url && EMOJI_FONT_CLASSNAME
              )}
              key={emoji.emoji}
              onClick={handleSelect(emoji.emoji)}
              onMouseDown={stopEventPropagation}
              type="button"
            >
              {emoji.url ? (
                <img
                  alt={emoji.description}
                  className="size-[22px] object-contain"
                  draggable={false}
                  height={22}
                  src={emoji.url}
                  width={22}
                />
              ) : (
                emoji.emoji
              )}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
};

export default memo(EmojiGrid);
