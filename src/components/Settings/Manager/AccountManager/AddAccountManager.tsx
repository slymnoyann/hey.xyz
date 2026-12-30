import { useApolloClient } from "@apollo/client";
import type { Dispatch, SetStateAction } from "react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { isAddress } from "viem";
import SearchAccounts from "@/components/Shared/Account/SearchAccounts";
import Button from "@/components/Shared/UI/Button";
import { ADDRESS_PLACEHOLDER } from "@/data/constants";
import errorToast from "@/helpers/errorToast";
import { hapticSelection, hapticWarning } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  AccountManagersDocument,
  useAddAccountManagerMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

interface AddAccountManagerProps {
  setShowAddManagerModal: Dispatch<SetStateAction<boolean>>;
}

const AddAccountManager = ({
  setShowAddManagerModal
}: AddAccountManagerProps) => {
  const { t } = useLocale();
  const client = useApolloClient();
  const { currentAccount } = useAccountStore();
  const [manager, setManager] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasInvalidAddress = manager.length > 0 && !isAddress(manager);
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();

  const onCompleted = async (hash: string) => {
    setIsSubmitting(false);
    setShowAddManagerModal(false);
    const toastId = toast.loading(t("settings.managerPage.addingManager"));

    try {
      await waitForTransactionToComplete(hash, {
        onIndexed: () =>
          client.refetchQueries({ include: [AccountManagersDocument] })
      });
    } catch (error) {
      toast.dismiss(toastId);
      hapticWarning();
      errorToast(error);
      return;
    }

    toast.success(t("settings.managerPage.managerAdded"), { id: toastId });
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    hapticWarning();
    errorToast(error);
  }, []);

  const [addAccountManager] = useAddAccountManagerMutation({
    onCompleted: async ({ addAccountManager }) => {
      return await handleTransactionLifecycle({
        forceOwnerWallet: true,
        onCompleted,
        onError,
        transactionData: addAccountManager
      });
    },
    onError
  });

  const handleAddManager = async () => {
    if (!currentAccount) {
      return toast.error(t("common.errors.signWallet"));
    }

    setIsSubmitting(true);
    hapticSelection();
    umami.track("add_account_manager");

    return await addAccountManager({
      variables: {
        request: {
          address: manager,
          permissions: {
            canExecuteTransactions: true,
            canSetMetadataUri: true,
            canTransferNative: true,
            canTransferTokens: true
          }
        }
      }
    });
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <SearchAccounts
        error={hasInvalidAddress}
        errorMessage={
          hasInvalidAddress ? t("common.errors.invalidAddress") : undefined
        }
        hideDropdown={isAddress(manager)}
        onAccountSelected={(account) => setManager(account.owner)}
        onChange={(event) => setManager(event.target.value)}
        placeholder={formatTranslation(
          t("settings.managerPage.addressPlaceholder"),
          { address: ADDRESS_PLACEHOLDER }
        )}
        value={manager}
      />
      <div className="flex">
        <Button
          className="w-full"
          disabled={isSubmitting || !isAddress(manager)}
          loading={isSubmitting}
          onClick={handleAddManager}
          type="button"
        >
          {t("settings.managerPage.addManager")}
        </Button>
      </div>
    </div>
  );
};

export default AddAccountManager;
