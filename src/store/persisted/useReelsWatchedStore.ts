import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

const MAX_WATCHED_POST_IDS = 1000;

interface State {
  watchedPostIds: string[];
  hasWatched: (postId: string) => boolean;
  markWatched: (postId: string) => void;
}

const { store: reelsWatchedStore, useStore: useReelsWatchedStore } =
  createPersistedTrackedStore<State>(
    (set, get) => ({
      hasWatched: (postId) => get().watchedPostIds.includes(postId),
      markWatched: (postId) => {
        if (!postId) {
          return;
        }

        const { watchedPostIds } = get();

        if (watchedPostIds[watchedPostIds.length - 1] === postId) {
          return;
        }

        const withoutCurrent = watchedPostIds.filter((id) => id !== postId);
        const next = [...withoutCurrent, postId];

        set(() => ({
          watchedPostIds:
            next.length > MAX_WATCHED_POST_IDS
              ? next.slice(next.length - MAX_WATCHED_POST_IDS)
              : next
        }));
      },
      watchedPostIds: []
    }),
    { name: Localstorage.ReelsWatchedStore }
  );

const hasWatchedReelPost = (postId: string): boolean =>
  reelsWatchedStore.getState().hasWatched(postId);

const markReelPostWatched = (postId: string): void => {
  reelsWatchedStore.getState().markWatched(postId);
};

export {
  hasWatchedReelPost,
  markReelPostWatched,
  reelsWatchedStore,
  useReelsWatchedStore
};
