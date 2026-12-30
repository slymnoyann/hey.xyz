import { createTrackedStore } from "@/store/createTrackedStore";

interface RevealedMutedWordPostsState {
  hidePost: (postId: string) => void;
  revealedPostIds: Record<string, true>;
  revealPost: (postId: string) => void;
}

const { useStore: useRevealedMutedWordPostsStore } =
  createTrackedStore<RevealedMutedWordPostsState>((set, get) => ({
    hidePost: (postId) => {
      const { revealedPostIds } = get();

      if (!revealedPostIds[postId]) {
        return;
      }

      const next = { ...revealedPostIds };
      delete next[postId];
      set({ revealedPostIds: next });
    },
    revealedPostIds: {},
    revealPost: (postId) =>
      set((state) => ({
        revealedPostIds: { ...state.revealedPostIds, [postId]: true }
      }))
  }));

export default useRevealedMutedWordPostsStore;
