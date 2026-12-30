import type { PostFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  isPinned: boolean;
  post?: PostFragment;
  showPinPostModal: boolean;
  setShowPinPostModal: (
    showPinPostModal: boolean,
    post?: PostFragment,
    isPinned?: boolean
  ) => void;
}

const { useStore: usePinPostModalStore } = createTrackedStore<State>((set) => ({
  isPinned: false,
  post: undefined,
  setShowPinPostModal: (showPinPostModal, post, isPinned = false) =>
    // Closing keeps the post: the dialog still shows it on its way out.
    set(
      showPinPostModal
        ? { isPinned, post, showPinPostModal }
        : { showPinPostModal }
    ),
  showPinPostModal: false
}));

export { usePinPostModalStore };
