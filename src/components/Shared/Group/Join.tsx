import { useApolloClient } from "@apollo/client";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import Button from "@/components/Shared/UI/Button";
import { ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import { hapticSelection, hapticWarning } from "@/helpers/haptics";
import { markCurrentAccountFirstStep } from "@/helpers/markCurrentAccountFirstStep";
import { groupRequiresMembershipApproval } from "@/helpers/resolveGroupJoinAction";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import {
  type GroupFragment,
  useGroupLazyQuery,
  useJoinGroupMutation,
  useRequestGroupMembershipMutation
} from "@/indexer/generated";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

interface JoinProps {
  group: GroupFragment;
  small: boolean;
  className?: string;
  outline?: boolean;
  title?: string;
  onSuccess?: () => void;
}

const validationFailedMessage = (result: {
  reason: string;
  unsatisfiedRules?: {
    anyOf: Array<{ message: string }>;
    required: Array<{ message: string }>;
  } | null;
}): string =>
  result.unsatisfiedRules?.required[0]?.message ||
  result.unsatisfiedRules?.anyOf[0]?.message ||
  result.reason;

const JoinAuthenticated = ({
  group,
  small,
  className = "",
  outline = false,
  title,
  onSuccess
}: JoinProps) => {
  const { t } = useLocale();
  const joinTitle = title ?? t("group.join.label");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const [fetchGroup] = useGroupLazyQuery({
    fetchPolicy: "network-only"
  });
  const requiresApproval = groupRequiresMembershipApproval(group);

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    hapticWarning();
    errorToast(error);
  }, []);

  /**
   * The network has let them in. Lens can go on saying otherwise for a while,
   * and the button must not offer to join once more in the meantime.
   */
  const markJoined = useCallback(() => {
    if (!group.operations) {
      return;
    }

    cache.modify({
      fields: {
        [requiresApproval ? "hasRequestedMembership" : "isMember"]: () => true
      },
      id: cache.identify(group.operations)
    });
  }, [cache, group.operations, requiresApproval]);

  const settleJoin = useCallback(
    async (hash: string) => {
      if (!hash) {
        return onError({
          message: t("group.join.failed"),
          name: ERRORS.SomethingWentWrong
        });
      }

      const toastId = toast.loading(
        requiresApproval
          ? t("group.join.confirmingRequest")
          : t("group.join.confirming")
      );

      try {
        await waitForTransactionToComplete(hash, {
          onIndexed: async () => {
            await fetchGroup({
              variables: { request: { group: group.address } }
            });
            markJoined();
          }
        });
        markJoined();
        setIsSubmitting(false);
        if (!requiresApproval) {
          markCurrentAccountFirstStep("joinGroup");
        }
        onSuccess?.();
        toast.success(
          requiresApproval
            ? t("group.join.requestSent")
            : t("group.join.success"),
          { id: toastId }
        );
      } catch (error) {
        toast.dismiss(toastId);
        onError(error as ApolloClientError);
      }
    },
    [
      fetchGroup,
      group.address,
      markJoined,
      onError,
      onSuccess,
      requiresApproval,
      t,
      waitForTransactionToComplete
    ]
  );

  const [joinGroup] = useJoinGroupMutation({
    onCompleted: async ({ joinGroup }) => {
      if (joinGroup.__typename === "JoinGroupResponse") {
        return await settleJoin(String(joinGroup.hash ?? ""));
      }

      if (joinGroup.__typename === "GroupOperationValidationFailed") {
        return onError({
          message: validationFailedMessage(joinGroup),
          name: ERRORS.SomethingWentWrong
        });
      }

      return await handleTransactionLifecycle({
        onCompleted: settleJoin,
        onError,
        transactionData: joinGroup
      });
    },
    onError
  });

  const [requestGroupMembership] = useRequestGroupMembershipMutation({
    onCompleted: async ({ requestGroupMembership }) => {
      if (
        requestGroupMembership.__typename === "RequestGroupMembershipResponse"
      ) {
        return await settleJoin(String(requestGroupMembership.hash ?? ""));
      }

      return await handleTransactionLifecycle({
        onCompleted: settleJoin,
        onError,
        transactionData: requestGroupMembership
      });
    },
    onError
  });

  const handleJoin = async () => {
    hapticSelection();
    setIsSubmitting(true);
    umami.track("join_group");

    if (requiresApproval) {
      return await requestGroupMembership({
        variables: { request: { group: group.address } }
      });
    }

    return await joinGroup({
      variables: { request: { group: group.address } }
    });
  };

  return (
    <Button
      aria-label={t("group.join.label")}
      className={className}
      disabled={isSubmitting}
      loading={isSubmitting}
      onClick={handleJoin}
      outline={outline}
      size={small ? "sm" : "md"}
    >
      {joinTitle}
    </Button>
  );
};

const Join = (props: JoinProps) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const isWeb3Ready = useWeb3Ready();
  const joinTitle = props.title ?? t("group.join.label");
  const { className = "", outline = false, small } = props;

  if (!currentAccount) {
    return (
      <Button
        aria-label={t("group.join.label")}
        className={className}
        onClick={() => {
          hapticSelection();
          setShowAuthModal(true, "login", {
            action: "join",
            groupAddress: props.group.address,
            preview: {
              name:
                resolveSuggestedGroupCopy(props.group.address, locale)?.name ||
                props.group.metadata?.name ||
                t("navbar.groups"),
              text: t("experience.joinHint")
            }
          });
        }}
        outline={outline}
        size={small ? "sm" : "md"}
      >
        {joinTitle}
      </Button>
    );
  }

  if (!isWeb3Ready) {
    return (
      <Button
        aria-label={t("group.join.label")}
        className={className}
        onClick={() => {
          void preloadWeb3Provider();
        }}
        outline={outline}
        size={small ? "sm" : "md"}
      >
        {joinTitle}
      </Button>
    );
  }

  return <JoinAuthenticated {...props} />;
};

export default Join;
