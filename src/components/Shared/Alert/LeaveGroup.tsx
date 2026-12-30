import { useApolloClient } from "@apollo/client";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import Alert from "@/components/Shared/UI/Alert";
import { ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useLeaveGroupMutation } from "@/indexer/generated";
import { useLeaveGroupAlertStore } from "@/store/non-persisted/alert/useLeaveGroupAlertStore";
import type { ApolloClientError } from "@/types/errors";

const LeaveGroup = () => {
  const { t } = useLocale();
  const { leavingGroup, setShowLeaveGroupAlert, showLeaveGroupAlert } =
    useLeaveGroupAlertStore();
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const groupName = leavingGroup?.metadata?.name?.trim() || "community";
  const title = t("shared.alert.leaveGroup.title").replace(
    "{group}",
    groupName
  );
  const description = t("shared.alert.leaveGroup.description").replace(
    "{group}",
    groupName
  );

  const updateCache = useCallback(() => {
    if (!leavingGroup?.operations) {
      return;
    }

    cache.modify({
      fields: { isMember: () => false },
      id: cache.identify(leavingGroup.operations)
    });
  }, [cache, leavingGroup]);

  const onCompleted = () => {
    updateCache();
    setIsSubmitting(false);
    setShowLeaveGroupAlert(false);
    toast.success(t("group.leave.success"));
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const [leaveGroup] = useLeaveGroupMutation({
    onCompleted: async ({ leaveGroup }) => {
      if (leaveGroup.__typename === "LeaveGroupResponse") {
        return onCompleted();
      }

      if (leaveGroup.__typename === "GroupOperationValidationFailed") {
        return onError({
          message: leaveGroup.reason,
          name: ERRORS.SomethingWentWrong
        });
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: leaveGroup
      });
    },
    onError
  });

  const handleConfirmLeave = async () => {
    if (!leavingGroup?.address) {
      return;
    }

    setIsSubmitting(true);
    umami.track("leave_group");

    return await leaveGroup({
      variables: { request: { group: leavingGroup.address } }
    });
  };

  return (
    <Alert
      confirmText={t("group.leave.label")}
      description={description}
      isPerformingAction={isSubmitting}
      onClose={() => setShowLeaveGroupAlert(false)}
      onConfirm={handleConfirmLeave}
      show={showLeaveGroupAlert}
      title={title}
    />
  );
};

export default LeaveGroup;
