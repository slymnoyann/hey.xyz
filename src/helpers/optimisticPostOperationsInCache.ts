import type { ApolloCache } from "@apollo/client";
import type { LoggedInPostOperationsFragment } from "@/indexer/generated";

type PostOperationOptimisticField =
  | "hasCommented"
  | "hasQuoted"
  | "hasReposted";

const isBooleanValue = (
  value: unknown
): value is { onChain: boolean; optimistic: boolean } =>
  typeof value === "object" &&
  value !== null &&
  "onChain" in value &&
  "optimistic" in value;

export const setPostOperationOptimisticFlag = (
  cache: ApolloCache<unknown>,
  operations:
    | Pick<LoggedInPostOperationsFragment, "__typename" | "id">
    | null
    | undefined,
  field: PostOperationOptimisticField,
  optimistic: boolean
): void => {
  if (!operations) {
    return;
  }

  const id = cache.identify(operations);
  if (!id) {
    return;
  }

  cache.modify({
    fields: {
      [field]: (existing: unknown) => {
        if (!isBooleanValue(existing)) {
          return existing;
        }

        return { ...existing, optimistic };
      }
    },
    id
  });
};

export const revertPostOperationOptimisticFlag = (
  cache: ApolloCache<unknown>,
  operations:
    | Pick<LoggedInPostOperationsFragment, "__typename" | "id">
    | null
    | undefined,
  field: PostOperationOptimisticField
): void => {
  if (!operations) {
    return;
  }

  const id = cache.identify(operations);
  if (!id) {
    return;
  }

  cache.modify({
    fields: {
      [field]: (existing: unknown) => {
        if (!isBooleanValue(existing)) {
          return existing;
        }

        return {
          ...existing,
          optimistic: existing.onChain
        };
      }
    },
    id
  });
};
