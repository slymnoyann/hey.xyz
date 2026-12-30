import { useMemo } from "react";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import { usePostQuery } from "@/indexer/generated";

export const useTargetPostForStats = (
  post: AnyPostFragment | null | undefined
): PostFragment | null => {
  const fallbackTarget = useMemo(() => resolveTargetPostFromAny(post), [post]);
  const targetId = fallbackTarget?.id;

  // Cache-only: the detail page's slug query (cache-and-network) already
  // revalidates this post; a second network round trip per view is redundant.
  const { data } = usePostQuery({
    fetchPolicy: "cache-only",
    skip: !targetId,
    variables: { request: { post: targetId ?? "" } }
  });

  const resolved = useMemo(() => {
    const fetched = data?.post;

    if (!fetched) {
      return fallbackTarget;
    }

    if (fetched.__typename === "Post") {
      return fetched;
    }

    if (fetched.__typename === "Repost") {
      return fetched.repostOf ?? fallbackTarget;
    }

    return fallbackTarget;
  }, [data?.post, fallbackTarget]);

  return resolved;
};
