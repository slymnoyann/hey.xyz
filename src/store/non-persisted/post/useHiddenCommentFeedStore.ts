import { createTrackedStore } from "@/store/createTrackedStore";

interface HiddenCommentFeedState {
  /** Bumps when a comment is hidden so the detail page probes Hidden refs. */
  hiddenCommentsProbeGeneration: number;
  /**
   * After hide succeeds, keep the toggle visible for this root post until the
   * Hidden probe confirms (indexer can lag behind cache.evict).
   */
  pendingHiddenCommentsPostId: null | string;
  clearPendingHiddenComments: () => void;
  markPendingHiddenComments: (postId: string) => void;
  requestHiddenCommentsProbe: () => void;
  setShowHiddenComments: (show: boolean) => void;
  showHiddenComments: boolean;
}

const { useStore: useHiddenCommentFeedStore } =
  createTrackedStore<HiddenCommentFeedState>((set) => ({
    clearPendingHiddenComments: () =>
      set({ pendingHiddenCommentsPostId: null }),
    hiddenCommentsProbeGeneration: 0,
    markPendingHiddenComments: (postId) =>
      set({ pendingHiddenCommentsPostId: postId }),
    pendingHiddenCommentsPostId: null,
    requestHiddenCommentsProbe: () =>
      set((state) => ({
        hiddenCommentsProbeGeneration: state.hiddenCommentsProbeGeneration + 1
      })),
    setShowHiddenComments: (show) => set({ showHiddenComments: show }),
    showHiddenComments: false
  }));

export default useHiddenCommentFeedStore;
