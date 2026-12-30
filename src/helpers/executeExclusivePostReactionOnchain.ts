import type { ApolloClient, FetchResult } from "@apollo/client";
import {
  assertAddReactionSuccess,
  assertUndoReactionSuccess
} from "@/helpers/assertPostReactionMutationResult";
import { getOppositeReactionType } from "@/helpers/modifyPostReactionInCache";
import type {
  AddReactionMutation,
  AddReactionMutationVariables,
  PostFragment,
  PostReactionType,
  UndoReactionMutation,
  UndoReactionMutationVariables
} from "@/indexer/generated";

type UndoReactionMutate = (options: {
  variables: UndoReactionMutationVariables;
}) => Promise<FetchResult<UndoReactionMutation>>;

type AddReactionMutate = (options: {
  variables: AddReactionMutationVariables;
}) => Promise<FetchResult<AddReactionMutation>>;

interface ExclusiveReactionExecutionResult {
  aborted: boolean;
  hadOpposite: boolean;
  requestId: string;
  success: boolean;
}

interface ExecuteExclusivePostReactionOnchainOptions {
  abortSignal: AbortSignal;
  addReaction: AddReactionMutate;
  apolloClient: ApolloClient<object>;
  hadOpposite: boolean;
  post: PostFragment;
  reactionType: PostReactionType;
  requestId: string;
  undoReaction: UndoReactionMutate;
}

const abortedResult = (
  requestId: string,
  hadOpposite: boolean
): ExclusiveReactionExecutionResult => ({
  aborted: true,
  hadOpposite,
  requestId,
  success: false
});

export const executeExclusivePostReactionOnchain = async ({
  abortSignal,
  addReaction,
  hadOpposite,
  post,
  reactionType,
  requestId,
  undoReaction
}: ExecuteExclusivePostReactionOnchainOptions): Promise<ExclusiveReactionExecutionResult> => {
  const oppositeType = getOppositeReactionType(reactionType);

  if (hadOpposite) {
    const undoResult = await undoReaction({
      variables: {
        request: { post: post.id, reaction: oppositeType }
      }
    });

    if (abortSignal.aborted) {
      return abortedResult(requestId, hadOpposite);
    }

    assertUndoReactionSuccess(undoResult);
  }

  if (abortSignal.aborted) {
    return abortedResult(requestId, hadOpposite);
  }

  const addResult = await addReaction({
    variables: {
      request: { post: post.id, reaction: reactionType }
    }
  });

  if (abortSignal.aborted) {
    return abortedResult(requestId, hadOpposite);
  }

  assertAddReactionSuccess(addResult);

  return {
    aborted: false,
    hadOpposite,
    requestId,
    success: true
  };
};
