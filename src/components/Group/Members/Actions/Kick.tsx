import {
  type Reference,
  type StoreObject,
  useApolloClient
} from "@apollo/client";
import { MenuItem } from "@headlessui/react";
import { UserMinusIcon } from "@heroicons/react/24/outline";
import { type MouseEvent, useCallback } from "react";
import { toast } from "sonner";
import Loader from "@/components/Shared/Loader";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type AccountFragment,
  useRemoveGroupMembersMutation
} from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";

const menuItemClassName = ({ focus }: { focus: boolean }) =>
  cn(
    { "dropdown-active": focus },
    "m-2 flex cursor-pointer items-center space-x-2 rounded-control px-2 py-1.5 text-danger-text text-sm"
  );

interface KickMemberProps {
  account: AccountFragment;
  groupAddress: string;
  isSubmitting: boolean;
  setIsSubmitting: (isSubmitting: boolean) => void;
}

const KickMember = ({
  account,
  groupAddress,
  isSubmitting,
  setIsSubmitting
}: KickMemberProps) => {
  const { t } = useLocale();
  const client = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const updateCache = useCallback(() => {
    client.cache.modify({
      fields: {
        groupMembers(existing, { readField }) {
          if (!existing?.items) {
            return existing;
          }

          return {
            ...existing,
            items: existing.items.filter(
              (itemRef: any) =>
                readField(
                  "address",
                  readField("account", itemRef) as
                    | Reference
                    | StoreObject
                    | undefined
                ) !== account.address
            )
          };
        },
        groupStats(existing, { readField }) {
          if (!existing) {
            return existing;
          }

          const currentTotal = readField("totalMembers", existing) as number;

          return {
            ...existing,
            totalMembers: Math.max(currentTotal - 1, 0)
          };
        }
      }
    });
  }, [account.address, client]);

  const onError = useCallback(
    (error: ApolloClientError) => {
      setIsSubmitting(false);
      errorToast(error);
    },
    [setIsSubmitting]
  );

  const onCompleted = () => {
    updateCache();
    setIsSubmitting(false);
    toast.success(t("group.members.kicked"));
  };

  const [removeGroupMembers] = useRemoveGroupMembersMutation({
    onCompleted: async ({ removeGroupMembers }) => {
      if (removeGroupMembers.__typename === "RemoveGroupMembersResponse") {
        return onCompleted();
      }

      if (removeGroupMembers.__typename === "GroupOperationValidationFailed") {
        setIsSubmitting(false);
        errorToast(removeGroupMembers.reason);
        return;
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: removeGroupMembers
      });
    },
    onError
  });

  const handleClick = useCallback(
    async (event: MouseEvent) => {
      stopEventPropagation(event);
      setIsSubmitting(true);

      await removeGroupMembers({
        variables: {
          request: {
            accounts: [account.address],
            ban: false,
            group: groupAddress
          }
        }
      });
    },
    [account.address, groupAddress, removeGroupMembers, setIsSubmitting]
  );

  return (
    <MenuItem
      as="div"
      className={menuItemClassName}
      disabled={isSubmitting}
      onClick={handleClick}
    >
      {isSubmitting ? (
        <Loader small />
      ) : (
        <UserMinusIcon className="size-icon-sm" />
      )}
      <div>{t("group.members.kick")}</div>
    </MenuItem>
  );
};

export default KickMember;
