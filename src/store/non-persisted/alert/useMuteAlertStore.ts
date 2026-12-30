import type { AccountFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  mutingOrUnmutingAccount?: AccountFragment;
  showMuteOrUnmuteAlert: boolean;
  setShowMuteOrUnmuteAlert: (
    showMuteOrUnmuteAlert: boolean,
    mutingOrUnmutingAccount?: AccountFragment
  ) => void;
}

const { useStore: useMuteAlertStore } = createTrackedStore<State>((set) => ({
  mutingOrUnmutingAccount: undefined,
  setShowMuteOrUnmuteAlert: (showMuteOrUnmuteAlert, mutingOrUnmutingAccount) =>
    // Closing keeps the account: the alert still names it on its way out.
    set(
      showMuteOrUnmuteAlert
        ? { mutingOrUnmutingAccount, showMuteOrUnmuteAlert }
        : { showMuteOrUnmuteAlert }
    ),
  showMuteOrUnmuteAlert: false
}));

export { useMuteAlertStore };
