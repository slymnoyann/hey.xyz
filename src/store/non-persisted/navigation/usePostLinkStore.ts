import type { AnyPostFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  cachedPost: AnyPostFragment | null;
  setCachedPost: (post: AnyPostFragment | null) => void;
  /**
   * Unique feed row id armed for the transition. Prevents duplicate
   * `view-transition-name` when several repost rows share one original post.
   */
  viewTransitionFeedRowId: string | null;
  /** Original post id used in `view-transition-name: post-{id}` (matches FullPost). */
  viewTransitionPostId: string | null;
}

const { store: postLinkStore, useStore: usePostLinkStore } =
  createTrackedStore<State>((set) => ({
    cachedPost: null,
    setCachedPost: (post) => set(() => ({ cachedPost: post })),
    viewTransitionFeedRowId: null,
    viewTransitionPostId: null
  }));

export { postLinkStore, usePostLinkStore };
