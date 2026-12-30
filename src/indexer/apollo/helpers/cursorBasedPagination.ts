import type {
  FieldFunctionOptions,
  FieldPolicy,
  StoreValue
} from "@apollo/client/core";
import type { PaginatedResultInfoFragment } from "../../generated";

interface CursorBasedPagination<T = StoreValue> {
  items: T[];
  pageInfo: PaginatedResultInfoFragment;
}

type SafeReadonly<T> = T extends object ? Readonly<T> : T;

const itemKey = (item: unknown): string | undefined => {
  if (item && typeof item === "object") {
    const obj = item as Record<string, unknown>;
    if (typeof obj.__ref === "string") {
      return obj.__ref;
    }
    if (typeof obj.id === "string") {
      return `id:${obj.id}`;
    }
  }
  return undefined;
};

const hasPaginationCursor = (
  args: Record<string, unknown> | null | undefined
) => {
  const request = args?.request;

  if (!request || typeof request !== "object") {
    return false;
  }

  const cursor = (request as { cursor?: unknown }).cursor;

  return cursor !== null && cursor !== undefined && cursor !== "";
};

export const dedupePaginatedItems = <T>(items: readonly T[]): T[] => {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = itemKey(item);
    if (key === undefined) {
      result.push(item);
      continue;
    }
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(item);
  }
  return result;
};

export interface CursorBasedPaginationOptions {
  /**
   * Feed lists (posts/timeline) must survive cursor-less head refreshes:
   * replacing the accumulated list would truncate everything the user has
   * scrolled through and clamp their scroll position back to page one.
   * Do NOT enable this for fields that are paginated page-by-page to count
   * or enumerate items (postReactions, postReferences, ...); those rely on
   * each page-1 response replacing the stored list.
   *
   * Pass a predicate to opt out for specific requests (e.g. profile Replies).
   */
  preserveListOnCursorlessRefresh?:
    | boolean
    | ((args: Record<string, unknown> | null | undefined) => boolean);
}

export const cursorBasedPagination = <T extends CursorBasedPagination>(
  keyArgs: FieldPolicy["keyArgs"],
  options: CursorBasedPaginationOptions = {}
): FieldPolicy<T> => {
  const { preserveListOnCursorlessRefresh = false } = options;

  const shouldPreserveList = (
    args: Record<string, unknown> | null | undefined
  ): boolean => {
    if (typeof preserveListOnCursorlessRefresh === "function") {
      return preserveListOnCursorlessRefresh(args);
    }

    return preserveListOnCursorlessRefresh;
  };

  return {
    keyArgs,

    merge(
      existing: Readonly<T> | undefined,
      incoming: SafeReadonly<T>,
      { args }: FieldFunctionOptions<Record<string, unknown>>
    ) {
      const existingItems = (existing?.items as unknown[]) || [];
      const incomingItems = (incoming.items as unknown[]) || [];

      if (!existing || !hasPaginationCursor(args)) {
        if (
          !shouldPreserveList(args) ||
          !existing ||
          existingItems.length === 0 ||
          incomingItems.length >= existingItems.length
        ) {
          return incoming;
        }

        // A cursor-less response is a head (page-1) refresh. Prepend genuinely
        // new head items and keep the existing tail together with its deep
        // pagination cursor so the feed never collapses mid-scroll.
        const existingKeys = new Set(existingItems.map(itemKey));
        const newHeadItems = incomingItems.filter((item) => {
          const key = itemKey(item);
          return key === undefined || !existingKeys.has(key);
        });

        if (newHeadItems.length === 0) {
          return existing as SafeReadonly<T>;
        }

        return {
          ...incoming,
          items: dedupePaginatedItems([...newHeadItems, ...existingItems]),
          pageInfo: existing.pageInfo
        } as SafeReadonly<T>;
      }

      const merged = dedupePaginatedItems([...existingItems, ...incomingItems]);

      return {
        ...incoming,
        items: merged,
        pageInfo: incoming.pageInfo
      } as SafeReadonly<T>;
    },

    read(existing: SafeReadonly<T> | undefined) {
      if (!existing) {
        return existing;
      }
      const { items, pageInfo } = existing;

      return {
        ...existing,
        items,
        pageInfo: {
          ...pageInfo
        }
      } as SafeReadonly<T>;
    }
  };
};

export default cursorBasedPagination;
