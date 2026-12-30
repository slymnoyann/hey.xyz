import { useCallback, useState } from "react";
import { toast } from "sonner";
import { type Address, isAddress } from "viem";
import errorToast from "@/helpers/errorToast";
import isSessionKeyAccountManager from "@/helpers/signless/isSessionKeyAccountManager";
import { getOrCreateSignlessSession } from "@/helpers/signless/signlessSessionStore";
import syncSignlessSessionAfterAuth from "@/helpers/signless/syncSignlessSessionAfterAuth";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import {
  useAddAccountManagerMutation,
  useEnableSignlessMutation,
  useMeLazyQuery
} from "@/indexer/generated";
import { setSignlessEnabledForAccount } from "@/store/persisted/useSignlessPreferencesStore";
import type { ApolloClientError } from "@/types/errors";

export type EnableSignlessPhase =
  | "idle"
  | "preparing"
  | "signing"
  | "confirming"
  | "indexing"
  | "finishing";

interface UseEnableSignlessOptions {
  accountAddress: Address;
  isRepairMode?: boolean;
  onCompleted?: () => void;
}

const useEnableSignless = ({
  accountAddress,
  isRepairMode = false,
  onCompleted
}: UseEnableSignlessOptions) => {
  const { t } = useLocale();
  const [phase, setPhase] = useState<EnableSignlessPhase>("idle");
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const [fetchMe] = useMeLazyQuery({ fetchPolicy: "network-only" });

  const [addAccountManager] = useAddAccountManagerMutation();
  const [enableSignlessMutation] = useEnableSignlessMutation();

  const executeManagerTransaction = useCallback(
    async (transactionData?: { __typename?: string; reason?: string }) => {
      if (!transactionData) {
        throw new Error(t("settings.signlessPage.managerSetupFailed"));
      }

      if (transactionData.__typename === "TransactionWillFail") {
        throw new Error(
          transactionData.reason ??
            t("settings.signlessPage.managerSetupFailed")
        );
      }

      let txHash = "";

      setPhase("signing");
      await new Promise<void>((resolve, reject) => {
        handleTransactionLifecycle({
          forceOwnerWallet: true,
          onCompleted: (hash) => {
            txHash = hash;
            resolve();
          },
          onError: reject,
          transactionData: transactionData as Parameters<
            typeof handleTransactionLifecycle
          >[0]["transactionData"]
        });
      });

      if (txHash) {
        await waitForTransactionToComplete(txHash, {
          needsIndex: true,
          onProgress: setPhase
        });
      }
    },
    [handleTransactionLifecycle, t, waitForTransactionToComplete]
  );

  const ensureSignlessAccountManager = useCallback(async () => {
    const session = await getOrCreateSignlessSession(accountAddress);

    if (!isAddress(session.signerAddress)) {
      throw new Error("Invalid session signer address");
    }

    const alreadyRegistered = await isSessionKeyAccountManager(
      session.signerAddress
    );

    if (alreadyRegistered) {
      return;
    }

    const managerResult = await addAccountManager({
      variables: {
        request: {
          address: session.signerAddress,
          permissions: {
            canExecuteTransactions: true,
            canSetMetadataUri: false,
            canTransferNative: false,
            canTransferTokens: false
          }
        }
      }
    });

    if (managerResult.errors?.length) {
      throw new Error(
        managerResult.errors[0]?.message ?? managerResult.errors[0]?.toString()
      );
    }

    const managerTx = managerResult.data?.addAccountManager;

    if (!managerTx) {
      throw new Error(t("settings.signlessPage.managerSetupFailed"));
    }

    if (managerTx.__typename === "TransactionWillFail") {
      if (managerTx.reason.toLowerCase().includes("already")) {
        const registeredAfterAlready = await isSessionKeyAccountManager(
          session.signerAddress
        );

        if (registeredAfterAlready) {
          return;
        }

        throw new Error(managerTx.reason);
      }
      throw new Error(managerTx.reason);
    }

    await executeManagerTransaction(managerTx);

    const registeredAfterTx = await isSessionKeyAccountManager(
      session.signerAddress
    );

    if (!registeredAfterTx) {
      throw new Error(t("settings.signlessPage.managerSetupFailed"));
    }
  }, [accountAddress, addAccountManager, executeManagerTransaction, t]);

  const enableSignless = useCallback(async () => {
    setPhase("preparing");
    const toastId = toast.loading(
      isRepairMode
        ? t("settings.signlessPage.gateRepairing")
        : t("settings.signlessPage.enabling")
    );

    try {
      await getOrCreateSignlessSession(accountAddress);

      await syncSignlessSessionAfterAuth(accountAddress);
      await getOrCreateSignlessSession(accountAddress);

      await ensureSignlessAccountManager();

      const meBeforeEnable = await fetchMe();
      const isSignlessOnLens = meBeforeEnable.data?.me?.isSignless ?? false;

      if (!isSignlessOnLens) {
        const result = await enableSignlessMutation();

        const enableTx = result.data?.enableSignless;

        if (!enableTx) {
          throw new Error(t("common.errors.somethingWentWrong"));
        }

        if (enableTx.__typename === "TransactionWillFail") {
          throw new Error(enableTx.reason);
        }

        let hash = "";

        setPhase("signing");
        await new Promise<void>((resolve, reject) => {
          handleTransactionLifecycle({
            forceOwnerWallet: true,
            onCompleted: (txHash) => {
              hash = txHash;
              resolve();
            },
            onError: reject,
            transactionData: enableTx
          });
        });

        if (hash) {
          await waitForTransactionToComplete(hash, {
            needsIndex: true,
            onProgress: setPhase
          });
        }
      }

      setPhase("finishing");
      await syncSignlessSessionAfterAuth(accountAddress);

      const meResult = await fetchMe();
      const isSignless = meResult.data?.me?.isSignless ?? true;

      setSignlessEnabledForAccount(accountAddress, isSignless);
      toast.success(
        isSignlessOnLens
          ? t("settings.signlessPage.repaired")
          : t("settings.signlessPage.enabled"),
        { id: toastId }
      );
      onCompleted?.();
    } catch (error) {
      errorToast(error as ApolloClientError);
      toast.dismiss(toastId);
    } finally {
      setPhase("idle");
    }
  }, [
    accountAddress,
    enableSignlessMutation,
    ensureSignlessAccountManager,
    fetchMe,
    handleTransactionLifecycle,
    isRepairMode,
    onCompleted,
    t,
    waitForTransactionToComplete
  ]);

  return {
    enableSignless,
    enablingPhase: phase,
    isEnabling: phase !== "idle"
  };
};

export default useEnableSignless;
