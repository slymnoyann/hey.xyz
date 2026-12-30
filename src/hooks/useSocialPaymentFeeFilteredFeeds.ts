import type {
  AnyPostFragment,
  TimelineItemFragment
} from "@/indexer/generated";

export const useSocialPaymentFeeFilteredAnyPosts = <T extends AnyPostFragment>(
  posts: T[],
  enabled = true,
  _options?: unknown
): {
  feeCheckPending: boolean;
  feeCheckUnavailable: boolean;
  visiblePosts: T[];
} => ({
  feeCheckPending: false,
  feeCheckUnavailable: false,
  visiblePosts: enabled ? posts : posts
});

export const useSocialPaymentFeeFilteredTimelineItems = (
  items: TimelineItemFragment[],
  enabled = true
): {
  feeCheckPending: boolean;
  feeCheckUnavailable: boolean;
  visibleItems: TimelineItemFragment[];
} => ({
  feeCheckPending: false,
  feeCheckUnavailable: false,
  visibleItems: enabled ? items : items
});
