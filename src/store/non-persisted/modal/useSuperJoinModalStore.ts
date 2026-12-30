import type { GroupFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  showSuperJoinModal: boolean;
  superJoiningGroup?: GroupFragment;
  setShowSuperJoinModal: (
    showSuperJoinModal: boolean,
    superJoiningGroup?: GroupFragment
  ) => void;
}

const { useStore: useSuperJoinModalStore } = createTrackedStore<State>(
  (set) => ({
    setShowSuperJoinModal: (showSuperJoinModal, superJoiningGroup) =>
      // Closing keeps the community: the dialog still shows it on its way out.
      set(
        showSuperJoinModal
          ? { showSuperJoinModal, superJoiningGroup }
          : { showSuperJoinModal }
      ),
    showSuperJoinModal: false,
    superJoiningGroup: undefined
  })
);

export { useSuperJoinModalStore };
