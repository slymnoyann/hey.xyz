import type { AccountFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  blockingOrUnblockingAccount?: AccountFragment;
  showBlockOrUnblockAlert: boolean;
  setShowBlockOrUnblockAlert: (
    showBlockOrUnblockAlert: boolean,
    blockingOrUnblockingAccount?: AccountFragment
  ) => void;
}

const { useStore: useBlockAlertStore } = createTrackedStore<State>((set) => ({
  blockingOrUnblockingAccount: undefined,
  setShowBlockOrUnblockAlert: (
    showBlockOrUnblockAlert,
    blockingOrUnblockingAccount
  ) =>
    // Closing keeps the account: the alert still names it on its way out.
    set(
      showBlockOrUnblockAlert
        ? { blockingOrUnblockingAccount, showBlockOrUnblockAlert }
        : { showBlockOrUnblockAlert }
    ),
  showBlockOrUnblockAlert: false
}));

export { useBlockAlertStore };
