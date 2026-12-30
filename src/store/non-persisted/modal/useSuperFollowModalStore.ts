import type { AccountFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  showSuperFollowModal: boolean;
  superFollowingAccount?: AccountFragment;
  setShowSuperFollowModal: (
    showSuperFollowModal: boolean,
    superFollowingAccount?: AccountFragment
  ) => void;
}

const { useStore: useSuperFollowModalStore } = createTrackedStore<State>(
  (set) => ({
    setShowSuperFollowModal: (showSuperFollowModal, superFollowingAccount) =>
      // Closing keeps the account: the dialog still shows it on its way out.
      set(
        showSuperFollowModal
          ? { showSuperFollowModal, superFollowingAccount }
          : { showSuperFollowModal }
      ),
    showSuperFollowModal: false,
    superFollowingAccount: undefined
  })
);

export { useSuperFollowModalStore };
