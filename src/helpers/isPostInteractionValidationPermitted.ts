import type { PostFragment } from "@/indexer/generated";

export const isPostInteractionValidationPermitted = (
  _post: Pick<PostFragment, "rules"> | null | undefined,
  outcome?: { __typename?: string } | null
): boolean => {
  if (!outcome?.__typename) {
    return false;
  }

  if (outcome.__typename === "PostOperationValidationPassed") {
    return true;
  }

  if (outcome.__typename === "PostOperationValidationUnknown") {
    return true;
  }

  return false;
};
