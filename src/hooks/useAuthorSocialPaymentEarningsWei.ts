import { useQuery } from "@tanstack/react-query";
import {
  buildAuthorSocialPaymentEarningsQueryKey,
  buildCombinedAuthorEarningsKeyFromPost
} from "@/helpers/authorSocialPaymentEarningsKey";
import { getLazyLensPublicClient } from "@/helpers/lazyLensPublicClient";
import { whenServerViewGone } from "@/helpers/serverViewLayer";
import type { AuthorSocialPaymentEarningsBreakdown } from "@/helpers/socialPaymentEarningsPostHelpers";
import { readStoredAuthorEarnings } from "@/helpers/storedAuthorEarnings";
import type { ReferencedPostFragment } from "@/indexer/generated";

export type { AuthorSocialPaymentEarningsBreakdown };

const HEX_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

const useAuthorSocialPaymentEarningsWei = (
  post: Pick<ReferencedPostFragment, "author" | "feed" | "id" | "root"> | null,
  options?: { enabled?: boolean }
) => {
  const feedAddress = post?.feed?.address;
  const postId = post?.id;
  const payoutAuthor = post?.author.address;
  const earningsKey = post
    ? buildCombinedAuthorEarningsKeyFromPost(post)
    : null;
  const threadRootPostId = earningsKey?.threadRootPostId.toString() ?? null;
  const enabled =
    postId !== undefined &&
    postId !== null &&
    postId !== "" &&
    typeof feedAddress === "string" &&
    HEX_ADDRESS_PATTERN.test(feedAddress) &&
    typeof payoutAuthor === "string" &&
    HEX_ADDRESS_PATTERN.test(payoutAuthor) &&
    threadRootPostId !== null &&
    earningsKey !== null;

  return useQuery({
    // Avoid wagmi `usePublicClient` — guest cold path has no WagmiProvider yet.
    enabled: Boolean(enabled && (options?.enabled ?? true)),
    queryFn: async (): Promise<AuthorSocialPaymentEarningsBreakdown> => {
      if (!enabled || !earningsKey) {
        return { actionHubWei: 0n, postRuleWei: 0n, totalWei: 0n };
      }

      const stored = await readStoredAuthorEarnings(earningsKey);

      if (stored) {
        return stored;
      }

      // The reader comes with the wallet library: never part of the first
      // screen, so its own import waits like the client's does.
      await whenServerViewGone();
      const [
        publicClient,
        { readAuthorSocialPaymentEarningsBreakdownBatched }
      ] = await Promise.all([
        getLazyLensPublicClient(),
        import("@/helpers/authorSocialPaymentEarningsBatch")
      ]);

      return readAuthorSocialPaymentEarningsBreakdownBatched(
        publicClient,
        earningsKey
      );
    },
    queryKey: buildAuthorSocialPaymentEarningsQueryKey(
      String(feedAddress),
      String(postId),
      String(payoutAuthor),
      String(threadRootPostId)
    ),
    staleTime: 60_000
  });
};

export default useAuthorSocialPaymentEarningsWei;
