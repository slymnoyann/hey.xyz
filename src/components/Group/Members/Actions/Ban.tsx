import {
  type Reference,
  type StoreObject,
  useApolloClient
} from "@apollo/client";
import { MenuItem } from "@headlessui/react";
import { NoSymbolIcon } from "@heroicons/react/24/outline";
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
  GroupBannedAccountsDocument,
  useBanGroupAccountsMutation
} from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";

const menuItemClassName = ({ focus }: { focus: boolean }) =>
  cn(
    { "dropdown-active": focus },
    "m-2 flex cursor-pointer items-center space-x-2 rounded-control px-2 py-1.5 text-danger-text text-sm"
  );

interface BanMemberProps {
  account: AccountFragment;
  groupAddress: string;
  isSubmitting: boolean;
  setIsSubmitting: (isSubmitting: boolean) => void;
}

const BanMember = ({
  account,
  groupAddress,
  isSubmitting,
  setIsSubmitting
}: BanMemberProps) => {
  const { t } = useLocale();
  const client = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const updateCache = useCallback(() => {
    client.cache.modify({
      fields: {
        adminsFor(existing, { readField }) {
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
    void client.refetchQueries({ include: [GroupBannedAccountsDocument] });
    setIsSubmitting(false);
    toast.success(t("group.members.banned"));
  };

  const [banAccounts] = useBanGroupAccountsMutation({
    onCompleted: async ({ banGroupAccounts }) => {
      if (banGroupAccounts.__typename === "BanGroupAccountsResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: banGroupAccounts
      });
    },
    onError
  });

  const handleClick = useCallback(
    async (event: MouseEvent) => {
      stopEventPropagation(event);
      setIsSubmitting(true);

      await banAccounts({
        variables: {
          request: {
            accounts: [account.address],
            group: groupAddress
          }
        }
      });
    },
    [account.address, banAccounts, groupAddress, setIsSubmitting]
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
        <NoSymbolIcon className="size-icon-sm" />
      )}
      <div>{t("group.members.ban")}</div>
    </MenuItem>
  );
};

export default BanMember;
