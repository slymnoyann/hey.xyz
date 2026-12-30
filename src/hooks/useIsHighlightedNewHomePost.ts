import { useStore } from "zustand";
import { homeFeedNewItemsStore } from "@/store/non-persisted/home/useHomeFeedNewItemsStore";
import { homeTabStore } from "@/store/persisted/useHomeTabStore";

const useIsHighlightedNewHomePost = (postId: string): boolean =>
  useStore(homeFeedNewItemsStore, (state) => {
    const activeTab = homeTabStore.getState().feedType;
    const ids = state.highlightedPostIdsByTab[activeTab];

    return Boolean(ids?.length && ids.includes(postId));
  });

export default useIsHighlightedNewHomePost;
