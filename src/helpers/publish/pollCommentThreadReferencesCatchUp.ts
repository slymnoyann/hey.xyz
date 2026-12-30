import type { ApolloClient } from "@apollo/client";
import {
  INDEXER_LAG_CATCHUP_INITIAL_DELAY_MS,
  INDEXER_LAG_CATCHUP_MAX_DELAY_MS,
  INDEXER_LAG_CATCHUP_TIMEOUT_MS,
  INDEXER_POLL_FEE_CATCHUP_TIMEOUT_MS,
  INDEXER_POLL_PUBLISH_INITIAL_DELAY_MS,
  INDEXER_POLL_PUBLISH_MAX_DELAY_MS
} from "@/helpers/indexerPollBackoff";
import {
  fetchLensIndexerLagMs,
  isLensIndexerLagging
} from "@/helpers/publish/lensIndexerLag";
import { queryPostCommentReferenceItems } from "@/helpers/refetchPostCommentReferences";
import type { AnyPostFragment } from "@/indexer/generated";

export const postReferenceItemsIncludeComment = (
  items: readonly AnyPostFragment[],
  commentPostIds: readonly string[]
): boolean => {
  if (commentPostIds.length === 0) {
    return false;
  }

  const normalizedIds = new Set(
    commentPostIds
      .map((id) => id.trim().toLowerCase())
      .filter((id) => id.length > 0)
  );

  return items.some(
    (item) =>
      item.__typename === "Post" &&
      normalizedIds.has(String(item.id).toLowerCase())
  );
};

interface PollCommentThreadReferencesCatchUpOptions {
  apolloClient: ApolloClient<object>;
  logContext?: string;
  onSynced?: () => void;
  onTimeout?: () => void;
  parentPostId: string;
  resolveCommentPostIds: () => readonly string[];
  timeoutMs?: number;
}

export const pollCommentThreadReferencesCatchUp = ({
  apolloClient,
  logContext,
  onSynced,
  onTimeout,
  parentPostId,
  resolveCommentPostIds,
  timeoutMs = INDEXER_POLL_FEE_CATCHUP_TIMEOUT_MS
}: PollCommentThreadReferencesCatchUpOptions): void => {
  if (!parentPostId) {
    return;
  }

  void (async () => {
    // While the Lens indexer is stalled the comment cannot show up under its
    // parent within minutes: poll slowly for longer instead of every second.
    const isLagging = isLensIndexerLagging(await fetchLensIndexerLagMs());
    const maxDelayMs = isLagging
      ? INDEXER_LAG_CATCHUP_MAX_DELAY_MS
      : INDEXER_POLL_PUBLISH_MAX_DELAY_MS;
    const deadlineMs =
      Date.now() +
      (isLagging
        ? Math.max(timeoutMs, INDEXER_LAG_CATCHUP_TIMEOUT_MS)
        : timeoutMs);
    let pollDelayMs = isLagging
      ? INDEXER_LAG_CATCHUP_INITIAL_DELAY_MS
      : INDEXER_POLL_PUBLISH_INITIAL_DELAY_MS;

    while (Date.now() < deadlineMs) {
      const commentPostIds = resolveCommentPostIds();

      if (commentPostIds.length === 0) {
        await new Promise((resolve) => setTimeout(resolve, pollDelayMs));
        pollDelayMs = Math.min(pollDelayMs * 2, maxDelayMs);
        continue;
      }

      try {
        const items = await queryPostCommentReferenceItems(
          apolloClient,
          parentPostId
        );

        if (postReferenceItemsIncludeComment(items, commentPostIds)) {
          if (logContext) {
            console.info(
              `${logContext} comment resolved in postReferences poll`,
              {
                commentPostIds,
                parentPostId
              }
            );
          }

          onSynced?.();
          return;
        }
      } catch (error) {
        if (logContext) {
          console.warn(`${logContext} postReferences poll failed`, {
            error,
            parentPostId
          });
        }
      }

      const remainingMs = deadlineMs - Date.now();

      if (remainingMs <= 0) {
        break;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(pollDelayMs, remainingMs))
      );
      pollDelayMs = Math.min(pollDelayMs * 2, maxDelayMs);
    }

    const commentPostIds = resolveCommentPostIds();

    if (logContext) {
      console.info(
        `${logContext} postReferences poll ended without comment hit`,
        {
          commentPostIds,
          parentPostId
        }
      );
    }

    onTimeout?.();
  })();
};
