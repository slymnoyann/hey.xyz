import {
  formatDisplayCount,
  formatDisplayCountFull
} from "@/helpers/formatDisplayCount";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";

/** Stop recounting / displaying exact action totals past this threshold. */
export const POST_ACTION_COUNT_DISPLAY_CAP = 1000;

/** Shared shorthand for 1000+ action counts. */
export const POST_ACTION_COUNT_CAPPED_LABEL = "+1k";

export const isPostActionCountCapped = (count: number): boolean =>
  sanitizePostStatCount(count) >= POST_ACTION_COUNT_DISPLAY_CAP;

export const resolveCappedPostActionCount = (count: number): number =>
  Math.min(sanitizePostStatCount(count), POST_ACTION_COUNT_DISPLAY_CAP);

export const formatPostActionDisplayCount = (count: number): string => {
  if (!Number.isFinite(count)) {
    return "";
  }

  if (isPostActionCountCapped(count)) {
    return POST_ACTION_COUNT_CAPPED_LABEL;
  }

  return formatDisplayCount(count);
};

export const formatPostActionDisplayCountFull = (count: number): string => {
  if (!Number.isFinite(count)) {
    return "";
  }

  if (isPostActionCountCapped(count)) {
    return POST_ACTION_COUNT_CAPPED_LABEL;
  }

  return formatDisplayCountFull(count);
};
