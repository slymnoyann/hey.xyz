import { useFragment } from "@apollo/client";
import { useMemo } from "react";
import type { PostFragment } from "@/indexer/generated";
import { gql } from "@/indexer/lazyGql";

const POST_LIVE_ACTION_STATE_FRAGMENT = gql`
  fragment PostLiveActionState on Post {
    id
    stats(request: { includeModeratorFlagged: false }) {
      bookmarks
      collects
      comments
      quotes
      reposts
      tips
      upvotes: reactions(request: { type: UPVOTE })
      downvotes: reactions(request: { type: DOWNVOTE })
    }
    operations {
      id
      hasBookmarked
      hasUpvoted: hasReacted(request: { type: UPVOTE })
      hasSimpleCollected
      hasTipped
      hasCommented {
        onChain
        optimistic
      }
      hasQuoted {
        onChain
        optimistic
      }
      hasReposted {
        onChain
        optimistic
      }
    }
  }
`;

interface LivePostActionFragmentData {
  id?: string;
  operations?: {
    hasBookmarked?: boolean | null;
    hasCommented?: { onChain: boolean; optimistic: boolean } | null;
    hasQuoted?: { onChain: boolean; optimistic: boolean } | null;
    hasReposted?: { onChain: boolean; optimistic: boolean } | null;
    hasSimpleCollected?: boolean | null;
    hasTipped?: boolean | null;
    hasUpvoted?: boolean | null;
    id?: string | null;
  } | null;
  stats?: {
    bookmarks?: number | null;
    collects?: number | null;
    comments?: number | null;
    downvotes?: number | null;
    quotes?: number | null;
    reposts?: number | null;
    tips?: number | null;
    upvotes?: number | null;
  } | null;
}

const pickDefined = <T extends Record<string, unknown>>(
  source: T | null | undefined
): Partial<T> => {
  if (!source) {
    return {};
  }

  const defined: Partial<T> = {};

  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) {
      defined[key as keyof T] = value as T[keyof T];
    }
  }

  return defined;
};

const isSameValue = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) {
    return true;
  }

  if (
    a &&
    b &&
    typeof a === "object" &&
    typeof b === "object" &&
    "onChain" in a &&
    "optimistic" in a &&
    "onChain" in b &&
    "optimistic" in b
  ) {
    const left = a as { onChain: unknown; optimistic: unknown };
    const right = b as { onChain: unknown; optimistic: unknown };

    return (
      left.onChain === right.onChain && left.optimistic === right.optimistic
    );
  }

  return false;
};

const hasDiff = (
  base: Record<string, unknown> | null | undefined,
  overlay: Record<string, unknown>
): boolean => {
  for (const [key, value] of Object.entries(overlay)) {
    if (!isSameValue(base?.[key], value)) {
      return true;
    }
  }

  return false;
};

/**
 * Overlays live normalized Apollo cache action stats and viewer operation flags
 * onto a PostFragment prop. Keeps snapshot-backed surfaces (Reels lightbox,
 * warm post detail shells, kept-alive feed rows) instantaneously in sync with
 * actions and background revalidations anywhere in the app.
 */
export const useLivePostActionState = <
  T extends PostFragment | null | undefined
>(
  post: T
): T => {
  const postId = post?.id;
  const shouldReadFromCache =
    Boolean(postId) && !postId?.startsWith("pending:");

  const { data: liveView } = useFragment<LivePostActionFragmentData>({
    fragment: POST_LIVE_ACTION_STATE_FRAGMENT,
    fragmentName: "PostLiveActionState",
    from: shouldReadFromCache
      ? {
          __typename: "Post",
          id: postId
        }
      : null
  });

  const liveStats = liveView?.stats ?? null;
  const liveOps = liveView?.operations ?? null;

  return useMemo(() => {
    if (!post || (!liveStats && !liveOps)) {
      return post;
    }

    const definedStats = pickDefined(liveStats);
    const statsChanged =
      Object.keys(definedStats).length > 0 &&
      hasDiff(
        post.stats as unknown as Record<string, unknown> | null | undefined,
        definedStats
      );
    const definedOps = pickDefined(liveOps);
    const opsChanged =
      Object.keys(definedOps).length > 0 &&
      Boolean(post.operations || definedOps.id) &&
      hasDiff(
        post.operations as unknown as
          | Record<string, unknown>
          | null
          | undefined,
        definedOps
      );

    if (!statsChanged && !opsChanged) {
      return post;
    }

    const nextStats = statsChanged
      ? ({
          ...post.stats,
          ...definedStats
        } as PostFragment["stats"])
      : post.stats;

    const nextOperations = opsChanged
      ? ({
          ...post.operations,
          ...definedOps
        } as PostFragment["operations"])
      : post.operations;

    return {
      ...post,
      operations: nextOperations,
      stats: nextStats
    } as T;
  }, [liveOps, liveStats, post]);
};
