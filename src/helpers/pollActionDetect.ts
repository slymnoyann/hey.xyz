import { CONTRACTS } from "@/data/contracts";

const POLL_VOTE_ACTION_ADDRESS = CONTRACTS.pollVoteAction;

export const isPollActionModuleAddress = (address?: null | string): boolean => {
  if (!address) {
    return false;
  }

  return address.toLowerCase() === POLL_VOTE_ACTION_ADDRESS.toLowerCase();
};

interface PostWithOptionalPollActions {
  actions?: Array<{
    __typename?: string;
    address?: null | string;
  }> | null;
}

export const postHasPollAction = (
  post: PostWithOptionalPollActions | null | undefined
): boolean => {
  if (!post?.actions?.length) {
    return false;
  }

  return post.actions.some(
    (action) =>
      action.__typename === "UnknownPostAction" &&
      isPollActionModuleAddress(action.address)
  );
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * Takes `unknown` on purpose: generated action unions mix in members that carry
 * no `address` at all (e.g. `SimpleCollectAction`), and a structural
 * `{ action: { address } }` parameter is a weak type that rejects those members
 * at every call site.
 */
export const isPollVoteExecutedAction = (action: unknown): boolean => {
  if (!isRecord(action) || action.__typename !== "UnknownPostActionExecuted") {
    return false;
  }

  const executedAction = action.action;

  if (!isRecord(executedAction)) {
    return false;
  }

  return isPollActionModuleAddress(
    typeof executedAction.address === "string" ? executedAction.address : null
  );
};
