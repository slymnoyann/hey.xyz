import { lazy, Suspense } from "react";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import { useBlockAlertStore } from "@/store/non-persisted/alert/useBlockAlertStore";
import { useDeletePostAlertStore } from "@/store/non-persisted/alert/useDeletePostAlertStore";
import { useLeaveGroupAlertStore } from "@/store/non-persisted/alert/useLeaveGroupAlertStore";
import { useMuteAlertStore } from "@/store/non-persisted/alert/useMuteAlertStore";
import { useUnfollowAlertStore } from "@/store/non-persisted/alert/useUnfollowAlertStore";

const DeletePost = lazy(() => import("@/components/Shared/Alert/DeletePost"));
const BlockOrUnblockAccount = lazy(
  () => import("@/components/Shared/Alert/BlockOrUnblockAccount")
);
const MuteOrUnmuteAccount = lazy(
  () => import("@/components/Shared/Alert/MuteOrUnmuteAccount")
);
const UnfollowAccount = lazy(
  () => import("@/components/Shared/Alert/UnfollowAccount")
);
const LeaveGroup = lazy(() => import("@/components/Shared/Alert/LeaveGroup"));

const GlobalAlerts = () => {
  const { mutingOrUnmutingAccount, showMuteOrUnmuteAlert } =
    useMuteAlertStore();
  const { blockingOrUnblockingAccount, showBlockOrUnblockAlert } =
    useBlockAlertStore();
  const { showPostDeleteAlert } = useDeletePostAlertStore();
  const { showUnfollowAlert, unfollowingAccount } = useUnfollowAlertStore();
  const { leavingGroup, showLeaveGroupAlert } = useLeaveGroupAlertStore();

  const hasAlert =
    showPostDeleteAlert ||
    (Boolean(blockingOrUnblockingAccount) && showBlockOrUnblockAlert) ||
    (Boolean(mutingOrUnmutingAccount) && showMuteOrUnmuteAlert) ||
    (Boolean(unfollowingAccount) && showUnfollowAlert) ||
    (Boolean(leavingGroup) && showLeaveGroupAlert);

  return (
    <DialogPresence>
      {hasAlert ? (
        <Web3Gate>
          <Suspense fallback={null}>
            {showPostDeleteAlert ? <DeletePost /> : null}
            {blockingOrUnblockingAccount && showBlockOrUnblockAlert ? (
              <BlockOrUnblockAccount />
            ) : null}
            {mutingOrUnmutingAccount && showMuteOrUnmuteAlert ? (
              <MuteOrUnmuteAccount />
            ) : null}
            {unfollowingAccount && showUnfollowAlert ? (
              <UnfollowAccount />
            ) : null}
            {leavingGroup && showLeaveGroupAlert ? <LeaveGroup /> : null}
          </Suspense>
        </Web3Gate>
      ) : null}
    </DialogPresence>
  );
};

export default GlobalAlerts;
