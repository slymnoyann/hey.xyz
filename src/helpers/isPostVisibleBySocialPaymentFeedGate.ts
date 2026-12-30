import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

interface SocialPaymentFeedGateVisibilityOptions {
  threadRootPost?: PostFragment | null;
  viewerAddress?: string | null;
}

export const isPostVisibleBySocialPaymentFeedGate = (
  _post: AnyPostFragment | PostFragment,
  _options?: SocialPaymentFeedGateVisibilityOptions
): boolean => true;
