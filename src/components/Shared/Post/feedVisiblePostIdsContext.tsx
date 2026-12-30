import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useState
} from "react";
import type { FeedVisiblePostIdsStore } from "@/helpers/feedVisiblePostIdsStore";

const FeedVisiblePostIdsContext = createContext<FeedVisiblePostIdsStore | null>(
  null
);

export const FeedVisiblePostIdsProvider = FeedVisiblePostIdsContext.Provider;

export const useFeedVisiblePostIdsStore = (): FeedVisiblePostIdsStore | null =>
  useContext(FeedVisiblePostIdsContext);

/**
 * Reads one visibility flag and follows the store in a transition.
 *
 * `useSyncExternalStore` renders every change synchronously. The observers'
 * first report flips "near" on a screen and a half of posts at once, and each
 * one starts its translation work, so that report became a single ~100 ms
 * block on a 4x-throttled phone (profiled on the mobile home feed), right as
 * the reader first tries to scroll. Visibility is a scheduling hint — a frame
 * or two late changes nothing — so the flips render interruptibly instead.
 */
const useStoreFlag = (
  store: FeedVisiblePostIdsStore | null,
  read: () => boolean
): boolean => {
  const [value, setValue] = useState(read);

  useEffect(() => {
    if (!store) {
      setValue(read());
      return;
    }

    const sync = () => {
      const next = read();
      startTransition(() => setValue(next));
    };

    // Catches a change between this render and the subscription.
    sync();

    return store.subscribe(sync);
  }, [read, store]);

  return value;
};

interface FeedPostVisibility {
  isFeedScopedPost: boolean;
  isPostNearViewport: boolean;
  isPostVisible: boolean;
}

/**
 * Subscribes a single post to its own visibility.
 *
 * The store object is stable, so the context never re-renders consumers on
 * scroll; only the posts whose own visibility flipped re-render.
 *
 * `isPostNearViewport` is true up to one and a half screens before the post
 * scrolls in, and is only for prefetching — anything that must be true on
 * screen (view counts, the manual translate affordance) reads `isPostVisible`.
 */
export const useFeedPostVisibility = (
  postId: string,
  feedTranslatePostId: string | null
): FeedPostVisibility => {
  const store = useFeedVisiblePostIdsStore();

  const getIsPostVisible = useCallback(() => {
    if (!store) {
      return true;
    }

    return (
      store.isPostIdVisible(postId) ||
      (feedTranslatePostId !== null &&
        store.isPostIdVisible(feedTranslatePostId))
    );
  }, [feedTranslatePostId, postId, store]);

  const getIsPostNearViewport = useCallback(() => {
    if (!store) {
      return true;
    }

    return (
      store.isPostIdNear(postId) ||
      (feedTranslatePostId !== null && store.isPostIdNear(feedTranslatePostId))
    );
  }, [feedTranslatePostId, postId, store]);

  const isPostVisible = useStoreFlag(store, getIsPostVisible);
  const isPostNearViewport = useStoreFlag(store, getIsPostNearViewport);

  return {
    isFeedScopedPost: store !== null,
    isPostNearViewport,
    isPostVisible
  };
};
