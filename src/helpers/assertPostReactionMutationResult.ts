import type { FetchResult } from "@apollo/client";
import type {
  AddReactionMutation,
  UndoReactionMutation
} from "@/indexer/generated";

export const assertUndoReactionSuccess = (
  result: FetchResult<UndoReactionMutation>
): void => {
  const payload = result.data?.undoReaction;

  if (!payload) {
    throw new Error("Undo reaction failed");
  }

  if (payload.__typename === "UndoReactionFailure") {
    throw new Error(payload.reason);
  }

  if (payload.__typename === "UndoReactionResponse" && !payload.success) {
    throw new Error("Undo reaction failed");
  }
};

export const assertAddReactionSuccess = (
  result: FetchResult<AddReactionMutation>
): void => {
  const payload = result.data?.addReaction;

  if (!payload) {
    throw new Error("Add reaction failed");
  }

  if (payload.__typename === "AddReactionFailure") {
    throw new Error(payload.reason);
  }

  if (payload.__typename === "AddReactionResponse" && !payload.success) {
    throw new Error("Add reaction failed");
  }
};
