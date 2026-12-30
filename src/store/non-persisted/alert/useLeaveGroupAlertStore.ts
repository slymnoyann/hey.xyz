import type { GroupFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  leavingGroup?: GroupFragment;
  showLeaveGroupAlert: boolean;
  setShowLeaveGroupAlert: (
    showLeaveGroupAlert: boolean,
    leavingGroup?: GroupFragment
  ) => void;
}

const { useStore: useLeaveGroupAlertStore } = createTrackedStore<State>(
  (set) => ({
    leavingGroup: undefined,
    setShowLeaveGroupAlert: (showLeaveGroupAlert, leavingGroup) =>
      // Closing keeps the community: the alert still names it on its way out.
      set(
        showLeaveGroupAlert
          ? { leavingGroup, showLeaveGroupAlert }
          : { showLeaveGroupAlert }
      ),
    showLeaveGroupAlert: false
  })
);

export { useLeaveGroupAlertStore };
