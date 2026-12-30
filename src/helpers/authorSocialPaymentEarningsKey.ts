import type { CombinedAuthorEarningsKey } from "@/helpers/socialPaymentCombinedAuthorEarnings";
import { resolveThreadRootPostIdForEarnings } from "@/helpers/socialPaymentEarningsPostHelpers";

export const buildAuthorSocialPaymentEarningsQueryKey = (
  feedAddress: string,
  postId: string,
  payoutAuthor: string,
  threadRootPostId: string
): ["authorSocialPaymentEarningsWei", string, string, string, string] => [
  "authorSocialPaymentEarningsWei",
  feedAddress,
  postId,
  payoutAuthor,
  threadRootPostId
];

export const buildCombinedAuthorEarningsKeyFromPost = (post: {
  author: { address: string };
  feed?: { address?: string | null } | null;
  id: unknown;
  root?: { id?: unknown } | null;
}): CombinedAuthorEarningsKey | null => {
  const feedAddress = post.feed?.address;

  if (typeof feedAddress !== "string" || feedAddress.length === 0) {
    return null;
  }

  const payoutAuthor = post.author.address;
  const postId = BigInt(String(post.id));
  const threadRootPostId = resolveThreadRootPostIdForEarnings(post);

  return {
    feedAddress: feedAddress as CombinedAuthorEarningsKey["feedAddress"],
    payoutAuthor: payoutAuthor as CombinedAuthorEarningsKey["payoutAuthor"],
    postId,
    threadRootPostId
  };
};
