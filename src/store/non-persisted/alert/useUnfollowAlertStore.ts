import { createTrackedStore } from "@/store/createTrackedStore";
import type { FollowableAccount } from "@/types/lensFragments";

interface State {
  unfollowingAccount?: FollowableAccount;
  showUnfollowAlert: boolean;
  setShowUnfollowAlert: (
    showUnfollowAlert: boolean,
    unfollowingAccount?: FollowableAccount
  ) => void;
}

const { useStore: useUnfollowAlertStore } = createTrackedStore<State>(
  (set) => ({
    setShowUnfollowAlert: (showUnfollowAlert, unfollowingAccount) =>
      // Closing keeps the account: the alert still names it on its way out.
      set(
        showUnfollowAlert
          ? { showUnfollowAlert, unfollowingAccount }
          : { showUnfollowAlert }
      ),
    showUnfollowAlert: false,
    unfollowingAccount: undefined
  })
);

export { useUnfollowAlertStore };
