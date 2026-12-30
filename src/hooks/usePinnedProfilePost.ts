import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import {
  isPinPostAccountAddress,
  pinnedProfilePostQueryKey,
  pinPostActionConfiguredQueryKey,
  readPinnedProfilePostId,
  readPinPostActionConfigured
} from "@/helpers/pinPostQuery";
import { isRepost } from "@/helpers/postHelpers";
import { ensurePinnedProfilePostId } from "@/helpers/prefetchPremiumTiers";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import { usePostQuery } from "@/indexer/generated";

const DEFAULT_PINNED_POST_STALE_MS = 60_000;

const pinnedPostIdToString = (
  pinnedPostId: bigint | undefined
): string | null => {
  if (pinnedPostId == null || pinnedPostId === 0n) {
    return null;
  }

  return pinnedPostId.toString();
};

export const usePinnedProfilePostId = (
  address: string | undefined | null,
  options?: { enabled?: boolean; staleTime?: number }
) => {
  const normalizedAddress = isPinPostAccountAddress(address) ? address : null;
  const enabled = Boolean(normalizedAddress) && (options?.enabled ?? true);

  const query = useQuery({
    enabled,
    gcTime: 30 * 60_000,
    queryFn: async () => {
      try {
        return await ensurePinnedProfilePostId(normalizedAddress as Address);
      } catch {
        return readPinnedProfilePostId(normalizedAddress as Address);
      }
    },
    queryKey: pinnedProfilePostQueryKey(normalizedAddress ?? ""),
    staleTime: options?.staleTime ?? DEFAULT_PINNED_POST_STALE_MS
  });

  return {
    isLoading: query.isPending,
    pinnedPostId: pinnedPostIdToString(query.data),
    refetch: query.refetch
  };
};

export const usePinPostActionConfigured = (
  address: string | undefined | null,
  options?: { enabled?: boolean; staleTime?: number }
) => {
  const normalizedAddress = isPinPostAccountAddress(address) ? address : null;
  const enabled = Boolean(normalizedAddress) && (options?.enabled ?? true);

  const query = useQuery({
    enabled,
    gcTime: 30 * 60_000,
    queryFn: () => readPinPostActionConfigured(normalizedAddress as Address),
    queryKey: pinPostActionConfiguredQueryKey(normalizedAddress ?? ""),
    staleTime: options?.staleTime ?? DEFAULT_PINNED_POST_STALE_MS
  });

  return {
    isConfigured: query.data ?? false,
    isLoading: query.isPending,
    refetch: query.refetch
  };
};

const resolvePinnedPost = (
  post: AnyPostFragment | null | undefined
): PostFragment | null => {
  if (!post) {
    return null;
  }

  const target = isRepost(post) ? post.repostOf : post;

  if (!target || target.__typename !== "Post" || target.isDeleted) {
    return null;
  }

  return target;
};

export const usePinnedProfilePost = (
  address: string | undefined | null,
  options?: { enabled?: boolean; staleTime?: number }
) => {
  const {
    isLoading: isPinnedIdLoading,
    pinnedPostId,
    refetch
  } = usePinnedProfilePostId(address, options);
  const enabled = Boolean(pinnedPostId) && (options?.enabled ?? true);

  const { data, error, loading } = usePostQuery({
    fetchPolicy: "cache-first",
    skip: !enabled,
    variables: { request: { post: pinnedPostId ?? "" } }
  });

  /**
   * Apollo flips `skip` on one render before it starts the request, and reports
   * `loading: false` for that frame. Treating that frame as settled paints the
   * feed without the pin, then prepends it and shoves every row down. A known
   * pin with neither data nor an error is still pending.
   */
  const isPostPending =
    enabled && (loading || (data === undefined && error === undefined));

  return {
    isLoading: isPinnedIdLoading || isPostPending,
    pinnedPostId,
    post: resolvePinnedPost(data?.post),
    refetch
  };
};
