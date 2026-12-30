import { useApolloClient } from "@apollo/client";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from "react";
import { syncPostReactionsFromNetwork } from "@/helpers/syncPostReactionsFromNetwork";
import {
  type PostFragment,
  PostReactionType,
  usePostReactionStatusQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface PostReactionStatusEntry {
  upvoted: boolean;
}

export type { PostReactionStatusEntry };

type ReactionStatusMap = ReadonlyMap<string, PostReactionStatusEntry>;

interface ReactionStatusExternalStore {
  getUpvoted: (postId: string) => boolean | null;
  publish: (nextMap: ReactionStatusMap) => void;
  subscribe: (listener: () => void) => () => void;
}

const createReactionStatusStore = (): ReactionStatusExternalStore => {
  let currentMap: ReactionStatusMap = new Map();
  const listeners = new Set<() => void>();

  return {
    getUpvoted: (postId: string) => {
      const entry = currentMap.get(postId);
      return entry ? entry.upvoted : null;
    },
    publish: (nextMap: ReactionStatusMap) => {
      let changed = nextMap.size !== currentMap.size;

      if (!changed) {
        for (const [key, entry] of nextMap) {
          const prev = currentMap.get(key);
          if (!prev || prev.upvoted !== entry.upvoted) {
            changed = true;
            break;
          }
        }
      }

      currentMap = nextMap;

      if (!changed) {
        return;
      }

      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
};

interface BulkPostReactionStatusContextValue {
  refreshPostReactionStatus: (
    postId: string,
    post?: PostFragment
  ) => Promise<void>;
  store: ReactionStatusExternalStore;
  updateBulkReactionMap: (
    postId: string,
    status: PostReactionStatusEntry
  ) => void;
}

const BulkPostReactionStatusContext =
  createContext<BulkPostReactionStatusContextValue | null>(null);

interface BulkPostReactionStatusProviderProps {
  postIds: readonly string[];
  children: ReactNode;
  visibleFingerprint?: string;
}

const buildPairs = (
  postIds: readonly string[],
  accountAddress?: string | null
) => {
  if (!accountAddress || postIds.length === 0) {
    return [];
  }

  return postIds.map((post) => ({
    account: accountAddress,
    post
  }));
};

const EMPTY_SUBSCRIBE = (): (() => void) => () => {};
const RETURN_NULL = (): null => null;

export const BulkPostReactionStatusProvider = ({
  postIds,
  children
}: BulkPostReactionStatusProviderProps) => {
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const [refreshedByPostId, setRefreshedByPostId] = useState<
    ReadonlyMap<string, PostReactionStatusEntry>
  >(() => new Map());
  const persistedStatusRef = useRef<Map<string, PostReactionStatusEntry>>(
    new Map()
  );
  const storeRef = useRef<ReactionStatusExternalStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = createReactionStatusStore();
  }
  const store = storeRef.current;

  const uniquePostIds = useMemo(
    () => [...new Set(postIds.filter(Boolean))],
    [postIds]
  );

  const pairs = useMemo(
    () => buildPairs(uniquePostIds, currentAccount?.address),
    [currentAccount?.address, uniquePostIds]
  );

  const { data: upvoteData } = usePostReactionStatusQuery({
    fetchPolicy: "cache-first",
    nextFetchPolicy: "cache-first",
    skip: pairs.length === 0,
    variables: {
      request: {
        filter: { anyOf: [PostReactionType.Upvote] },
        pairs
      }
    }
  });

  const updateBulkReactionMap = useCallback(
    (postId: string, status: PostReactionStatusEntry) => {
      setRefreshedByPostId((current) => {
        const prev = current.get(postId);
        if (prev && prev.upvoted === status.upvoted) {
          return current;
        }
        const next = new Map(current);
        next.set(postId, status);
        return next;
      });
    },
    []
  );

  const refreshPostReactionStatus = useCallback(
    async (postId: string, post?: PostFragment) => {
      if (!currentAccount?.address || !postId) {
        return;
      }

      const syncedStatus = await syncPostReactionsFromNetwork(
        apolloClient,
        postId,
        currentAccount.address,
        post
      );

      setRefreshedByPostId((current) => {
        const next = new Map(current);
        next.set(postId, syncedStatus);
        return next;
      });
    },
    [apolloClient, currentAccount?.address]
  );

  const statusMap = useMemo((): ReactionStatusMap => {
    const map = new Map<string, PostReactionStatusEntry>();

    for (const postId of uniquePostIds) {
      const persisted = persistedStatusRef.current.get(postId);
      const refreshed = refreshedByPostId.get(postId);
      map.set(postId, refreshed ?? persisted ?? { upvoted: false });
    }

    for (const entry of upvoteData?.postReactionStatus ?? []) {
      const key = String(entry.postId);
      const current = map.get(key) ?? { upvoted: false };
      map.set(key, { ...current, upvoted: entry.result });
    }

    for (const [postId, entry] of refreshedByPostId) {
      const current = map.get(postId) ?? { upvoted: false };
      map.set(postId, { ...current, ...entry });
    }

    persistedStatusRef.current = new Map(map);

    return map;
  }, [refreshedByPostId, uniquePostIds, upvoteData?.postReactionStatus]);

  useEffect(() => {
    store.publish(statusMap);
  }, [statusMap, store]);

  // Keep context value stable across scroll/reaction updates so individual
  // post buttons only re-render when their own `upvoted` boolean changes.
  const value = useMemo(
    () => ({
      refreshPostReactionStatus,
      store,
      updateBulkReactionMap
    }),
    [refreshPostReactionStatus, store, updateBulkReactionMap]
  );

  return (
    <BulkPostReactionStatusContext.Provider value={value}>
      {children}
    </BulkPostReactionStatusContext.Provider>
  );
};

export const useBulkPostReactionStatus = (postId: string): boolean | null => {
  const context = useContext(BulkPostReactionStatusContext);

  return useSyncExternalStore(
    context ? context.store.subscribe : EMPTY_SUBSCRIBE,
    context ? () => context.store.getUpvoted(postId) : RETURN_NULL,
    RETURN_NULL
  );
};

export const useUpdateBulkReactionMap = ():
  | ((postId: string, status: PostReactionStatusEntry) => void)
  | null => {
  const context = useContext(BulkPostReactionStatusContext);
  return context?.updateBulkReactionMap ?? null;
};
