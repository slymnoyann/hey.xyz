import { FEED_CARD_SQUARE_CLASS } from "@/helpers/surfaceLayers";

/**
 * The post detail card meets the square sticky header, so its corners are
 * square on both sides: a rounded bottom edge under a straight top edge read as
 * a half-finished card. It draws no lines of its own: the header above and the
 * replies below bring theirs, and two of them made a 2px bar.
 */
export const POST_PAGE_CARD_CLASS = `${FEED_CARD_SQUARE_CLASS} border-y-0`;
