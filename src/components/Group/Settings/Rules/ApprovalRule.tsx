import { UserPlusIcon } from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import ToggleWithHelper from "@/components/Shared/ToggleWithHelper";
import errorToast from "@/helpers/errorToast";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type GroupFragment,
  GroupRuleType,
  useUpdateGroupRulesMutation
} from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";

interface ApprovalRuleProps {
  group: GroupFragment;
}

const ApprovalRule = ({ group }: ApprovalRuleProps) => {
  const { t } = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleTransactionLifecycle = useTransactionLifecycle();

  const approvalRule = [...group.rules.required, ...group.rules.anyOf].find(
    (rule) => rule.type === GroupRuleType.MembershipApproval
  );
  const [isApprovalRuleEnabled, setIsApprovalRuleEnabled] = useState(
    approvalRule !== undefined
  );

  const onCompleted = () => {
    setIsSubmitting(false);
    setIsApprovalRuleEnabled(!isApprovalRuleEnabled);
    toast.success(t("group.rules.approvalUpdated"));
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const [updateGroupRules] = useUpdateGroupRulesMutation({
    onCompleted: async ({ updateGroupRules }) => {
      if (updateGroupRules.__typename === "UpdateGroupRulesResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: updateGroupRules
      });
    },
    onError
  });

  const handleUpdateRule = () => {
    setIsSubmitting(true);

    return updateGroupRules({
      variables: {
        request: {
          group: group.address,
          ...(isApprovalRuleEnabled
            ? { toRemove: [approvalRule?.id] }
            : {
                toAdd: {
                  required: [{ membershipApprovalRule: { enable: true } }]
                }
              })
        }
      }
    });
  };

  return (
    <div className="m-5">
      <ToggleWithHelper
        description={t("group.rules.approvalDescription")}
        disabled={isSubmitting}
        heading={t("group.rules.approvalHeading")}
        icon={<UserPlusIcon className="size-icon-lg" />}
        on={isApprovalRuleEnabled}
        setOn={handleUpdateRule}
      />
    </div>
  );
};

export default ApprovalRule;
