import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  collectingPostSlug?: string;
  setShowCollectPostModal: (
    showCollectPostModal: boolean,
    collectingPostSlug?: string
  ) => void;
  showCollectPostModal: boolean;
}

const { useStore: useCollectPostModalStore } = createTrackedStore<State>(
  (set) => ({
    collectingPostSlug: undefined,
    setShowCollectPostModal: (showCollectPostModal, collectingPostSlug) =>
      set(() => ({ collectingPostSlug, showCollectPostModal })),
    showCollectPostModal: false
  })
);

export { useCollectPostModalStore };
