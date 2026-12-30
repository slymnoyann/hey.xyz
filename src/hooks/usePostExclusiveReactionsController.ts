import { useApolloClient, useFragment } from "@apollo/client";
import { useCallback, useMemo } from "react";
import {
  useBulkPostReactionStatus,
  useUpdateBulkReactionMap
} from "@/context/BulkPostReactionStatusContext";
import { assertUndoReactionSuccess } from "@/helpers/assertPostReactionMutationResult";
import errorToast from "@/helpers/errorToast";
import { executeExclusivePostReactionOnchain } from "@/helpers/executeExclusivePostReactionOnchain";
import { holdPostAction, releasePostAction } from "@/helpers/heldPostActions";
import {
  applyExclusivePostReactionInCache,
  removePostReactionInCache,
  revertReactionToggleOptimisticState
} from "@/helpers/modifyPostReactionInCache";
import { openLoginModal } from "@/helpers/openLoginModal";
import { clearOptimisticPostReactionState } from "@/helpers/optimisticPostReactionState";
import { POST_EXCLUSIVE_REACTION_VIEW_FRAGMENT } from "@/helpers/postReactionFragments";
import { refetchPostReactionActionCounts } from "@/helpers/refetchPostReactionActionCounts";
import { resolveReactionToggleBaselineCounts } from "@/helpers/resolveReactionToggleBaselineCounts";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { usePostReactionStats } from "@/hooks/usePostReactionStats";
import {
  isToggleAbortError,
  useToggleMutationQueue
} from "@/hooks/useToggleMutationQueue";
import {
  type PostFragment,
  PostReactionType,
  useAddReactionMutation,
  useUndoReactionMutation
} from "@/indexer/generated";
import {
  hasPostReactionType,
  selectBulkActiveReaction,
  selectCacheActiveReaction,
  selectCoordinatorActiveReaction,
  selectPostReactionStatus
} from "@/selectors/postReactionSelector";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

/** Never aborted — the toggle queue serializes work instead of aborting in-flight. */
const NEVER_ABORT_SIGNAL = new AbortController().signal;

interface UsePostExclusiveReactionsControllerOptions {
  resetOverrides: () => void;
  setOverride: (isActive: boolean) => void;
  upvoteOverride: boolean | null;
}

interface PostReactionView {
  count: number;
  countPending: boolean;
  hasReacted: boolean;
}

export interface PostExclusiveReactionsController {
  like: PostReactionView;
  toggleReaction: () => Promise<void>;
}

type DesiredReaction = PostReactionType | null;

export const usePostExclusiveReactionsController = (
  post: PostFragment,
  {
    resetOverrides,
    setOverride,
    upvoteOverride
  }: UsePostExclusiveReactionsControllerOptions
): PostExclusiveReactionsController => {
  const apolloClient = useApolloClient();
  const updateBulkReactionMap = useUpdateBulkReactionMap();
  const { currentAccount } = useAccountStore();

  const { data: reactionView } = useFragment({
    fragment: POST_EXCLUSIVE_REACTION_VIEW_FRAGMENT,
    fragmentName: "PostExclusiveReactionView",
    from: {
      __typename: "Post",
      id: post.id
    }
  });

  const statsSource = reactionView?.stats ? reactionView : post;
  const {
    downvotes: displayDownvotes,
    upvotes: displayUpvotes,
    upvotesPending
  } = usePostReactionStats(statsSource);

  const bulkUpvoteStatus = useBulkPostReactionStatus(post.id);

  const [addReaction] = useAddReactionMutation();
  const [undoReaction] = useUndoReactionMutation();

  const fragmentHasUpvoted = Boolean(
    reactionView?.operations?.hasUpvoted ?? post.operations?.hasUpvoted
  );

  const hasOperations = Boolean(reactionView?.operations ?? post.operations);

  const bulkActive = selectBulkActiveReaction(bulkUpvoteStatus);
  const cacheActive = hasOperations
    ? selectCacheActiveReaction(fragmentHasUpvoted)
    : undefined;

  const activeReaction = selectPostReactionStatus(
    selectCoordinatorActiveReaction(upvoteOverride),
    undefined,
    cacheActive,
    bulkActive,
    { hasUpvoted: fragmentHasUpvoted }
  );

  const displayCounts = useMemo(
    () => ({
      downvotes: displayDownvotes,
      upvotes: displayUpvotes
    }),
    [displayDownvotes, displayUpvotes]
  );

  const hasUpvoted = hasPostReactionType(
    activeReaction,
    PostReactionType.Upvote
  );

  const syncFromNetwork = useCallback(async (): Promise<void> => {
    try {
      await refetchPostReactionActionCounts(apolloClient, post.id);
    } catch {
      // The reaction itself already succeeded; a failed recount must not undo it.
    }

    resetOverrides();

    const synced = apolloClient.cache.readFragment<{
      operations?: {
        hasUpvoted?: boolean | null;
      } | null;
    }>({
      fragment: POST_EXCLUSIVE_REACTION_VIEW_FRAGMENT,
      fragmentName: "PostExclusiveReactionView",
      id: apolloClient.cache.identify({ __typename: "Post", id: post.id }),
      returnPartialData: true
    });

    updateBulkReactionMap?.(post.id, {
      upvoted: Boolean(synced?.operations?.hasUpvoted)
    });
  }, [apolloClient, post.id, resetOverrides, updateBulkReactionMap]);

  const queueReactionToggle = useToggleMutationQueue<DesiredReaction>({
    initialState: activeReaction,
    onSuccess: () => {
      resetOverrides();
    },
    runMutation: async (previousState, nextState) => {
      if (previousState === nextState) {
        return nextState;
      }

      if (nextState === null) {
        if (previousState === null) {
          return null;
        }

        const undoResult = await undoReaction({
          variables: {
            request: { post: post.id, reaction: previousState }
          }
        });
        assertUndoReactionSuccess(undoResult);
        await syncFromNetwork();
        return null;
      }

      const result = await executeExclusivePostReactionOnchain({
        abortSignal: NEVER_ABORT_SIGNAL,
        addReaction,
        apolloClient,
        hadOpposite: false,
        post,
        reactionType: nextState,
        requestId: `${post.id}:${nextState}`,
        undoReaction
      });

      if (result.aborted) {
        throw new Error("Reaction toggle aborted");
      }

      await syncFromNetwork();
      return nextState;
    }
  });

  const toggleReaction = useCallback(async (): Promise<void> => {
    if (!currentAccount?.address) {
      openLoginModal();
      return;
    }

    const desired: DesiredReaction = hasUpvoted
      ? null
      : PostReactionType.Upvote;
    const previousActive = activeReaction;
    const baseline = resolveReactionToggleBaselineCounts(
      post.id,
      {
        downvotes: sanitizePostStatCount(post.stats?.downvotes),
        upvotes: sanitizePostStatCount(post.stats?.upvotes)
      },
      displayCounts
    );

    let hadOpposite = false;
    let countsAfterOptimistic = baseline;

    if (desired === null) {
      setOverride(false);
      countsAfterOptimistic = removePostReactionInCache(
        apolloClient.cache,
        post,
        PostReactionType.Upvote,
        baseline
      );
    } else {
      setOverride(true);
      const applied = applyExclusivePostReactionInCache(
        apolloClient.cache,
        post,
        PostReactionType.Upvote,
        baseline,
        previousActive
      );
      hadOpposite = applied.hadOpposite;
      countsAfterOptimistic = applied.counts;
    }

    holdPostAction(
      post.id,
      "upvotes",
      desired === PostReactionType.Upvote,
      countsAfterOptimistic.upvotes
    );

    updateBulkReactionMap?.(post.id, {
      upvoted: desired === PostReactionType.Upvote
    });

    try {
      await queueReactionToggle(desired);
    } catch (error) {
      if (isToggleAbortError(error)) {
        return;
      }

      releasePostAction(post.id, "upvotes");
      revertReactionToggleOptimisticState({
        cache: apolloClient.cache,
        currentCounts: countsAfterOptimistic,
        hadOpposite,
        isAddAttempt: desired !== null,
        onBulkStatusUpdate: updateBulkReactionMap
          ? (postId, status) => {
              updateBulkReactionMap(postId, status);
            }
          : undefined,
        onCoordinatorRestore: () => setOverride(true),
        onCoordinatorRevert: () => setOverride(false),
        post,
        preToggleStatus: {
          downvoted: false,
          upvoted: previousActive === PostReactionType.Upvote
        },
        reactionType: PostReactionType.Upvote
      });
      clearOptimisticPostReactionState(post.id);
      resetOverrides();
      errorToast(error as ApolloClientError);
    }
  }, [
    activeReaction,
    apolloClient.cache,
    currentAccount?.address,
    displayCounts,
    hasUpvoted,
    post,
    queueReactionToggle,
    resetOverrides,
    setOverride,
    updateBulkReactionMap
  ]);

  return {
    like: {
      count: displayCounts.upvotes,
      countPending: upvotesPending,
      hasReacted: hasUpvoted
    },
    toggleReaction
  };
};
