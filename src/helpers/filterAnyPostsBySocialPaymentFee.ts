import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

interface FilterAnyPostsBySocialPaymentFeeOptions {
  threadRootPost?: PostFragment | null;
  viewerAddress?: string | null;
}

export const filterAnyPostsBySocialPaymentFee = <T extends AnyPostFragment>(
  posts: T[],
  _options?: FilterAnyPostsBySocialPaymentFeeOptions
): T[] => posts;
