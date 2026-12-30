import { useApolloClient } from "@apollo/client";
import { useCallback, useState } from "react";
import Checkbox from "@/components/Shared/UI/Checkbox";
import errorToast from "@/helpers/errorToast";
import { hapticSelection, hapticWarning } from "@/helpers/haptics";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type AccountManagerFragment,
  useUpdateAccountManagerMutation
} from "@/indexer/generated";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

interface PermissionProps {
  title: string;
  enabled: boolean;
  manager: AccountManagerFragment;
}

const Permission = ({ title, enabled, manager }: PermissionProps) => {
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const updateCache = () => {
    cache.modify({
      fields: {
        permissions: (existingData) => ({
          ...existingData,
          canTransferNative: !enabled,
          canTransferTokens: !enabled
        })
      },
      id: cache.identify(manager)
    });
  };

  const onCompleted = () => {
    updateCache();
    setIsSubmitting(false);
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    hapticWarning();
    errorToast(error);
  }, []);

  const [updateAccountManager] = useUpdateAccountManagerMutation({
    onCompleted: async ({ updateAccountManager }) => {
      return await handleTransactionLifecycle({
        forceOwnerWallet: true,
        onCompleted,
        onError,
        transactionData: updateAccountManager
      });
    },
    onError
  });

  const handleUpdateManager = async () => {
    if (!currentAccount) {
      return setShowAuthModal(true, "login");
    }

    setIsSubmitting(true);
    hapticSelection();

    return await updateAccountManager({
      variables: {
        request: {
          manager: manager.manager,
          permissions: {
            canExecuteTransactions: true,
            canSetMetadataUri: true,
            canTransferNative: !enabled,
            canTransferTokens: !enabled
          }
        }
      }
    });
  };

  return (
    <div className="text-sm text-text-secondary">
      <Checkbox
        checked={enabled}
        disabled={isSubmitting}
        label={title}
        onChange={handleUpdateManager}
      />
    </div>
  );
};

export default Permission;
