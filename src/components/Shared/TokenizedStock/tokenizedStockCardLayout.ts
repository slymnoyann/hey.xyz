import { FEED_LINK_PREVIEW_RICH_FRAME_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";

/** The card's frame. What is inside answers to its width, not the screen's. */
export const STOCK_CARD_CLASS = cn(
  FEED_LINK_PREVIEW_RICH_FRAME_CLASS,
  "@container/stock p-4"
);

/** Ranges over buttons on a phone; one row where the card is wide enough. */
export const STOCK_CARD_CONTROLS_CLASS =
  "mt-3 flex flex-col gap-2.5 @lg/stock:flex-row @lg/stock:items-center @lg/stock:gap-3";
