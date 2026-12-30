import { useCallback, useState } from "react";
import { toast } from "sonner";
import Alert from "@/components/Shared/UI/Alert";
import Button from "@/components/Shared/UI/Button";
import { Text } from "@/components/Shared/UI/Typography";
import errorToast from "@/helpers/errorToast";
import getAccount from "@/helpers/getAccount";
import {
  hapticSelection,
  hapticSuccess,
  hapticWarning
} from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useUnassignUsernameFromAccountMutation } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const UnlinkUsername = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [unlinking, setUnlinking] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const handleTransactionLifecycle = useTransactionLifecycle();

  const onCompleted = () => {
    setUnlinking(false);
    hapticSuccess();
    toast.success(t("settings.usernamePage.unlinkSuccess"));
  };

  const onError = useCallback((error: ApolloClientError) => {
    setUnlinking(false);
    hapticWarning();
    errorToast(error);
  }, []);

  const [unassignUsernameFromAccount] = useUnassignUsernameFromAccountMutation({
    onCompleted: async ({ unassignUsernameFromAccount }) => {
      if (
        unassignUsernameFromAccount.__typename === "UnassignUsernameResponse"
      ) {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: unassignUsernameFromAccount
      });
    },
    onError
  });

  const handleUnlink = async () => {
    if (!currentAccount) {
      return;
    }

    setUnlinking(true);
    umami.track("unlink_username");

    return await unassignUsernameFromAccount({
      variables: { request: { namespace: currentAccount.username?.namespace } }
    });
  };

  const handleRequestUnlink = () => {
    hapticSelection();
    setShowConfirm(true);
  };

  return (
    <div className="m-4 flex flex-col gap-y-4 sm:m-5">
      <div className="flex flex-col gap-y-1.5">
        <Text className="font-semibold">
          {t("settings.usernamePage.unlinkDefaultHeading")}
        </Text>
        <p className="text-sm text-text-secondary">
          {t("settings.usernamePage.unlinkDescription")}
        </p>
      </div>
      <Button
        className="w-full sm:w-auto"
        disabled={unlinking}
        loading={unlinking}
        onClick={handleRequestUnlink}
        outline
      >
        {t("settings.common.unlink")} @{getAccount(currentAccount).username}
      </Button>
      <Alert
        confirmText={t("settings.common.unlink")}
        description={t("settings.usernamePage.unlinkDescription")}
        destructive
        onClose={() => setShowConfirm(false)}
        onConfirm={() => {
          setShowConfirm(false);
          void handleUnlink();
        }}
        show={showConfirm}
        title={t("settings.usernamePage.unlinkDefaultHeading")}
      />
    </div>
  );
};

export default UnlinkUsername;
