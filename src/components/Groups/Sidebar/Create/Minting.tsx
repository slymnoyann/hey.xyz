import { useEffect, useRef } from "react";
import Spinner from "@/components/Shared/UI/Spinner";
import { hapticSuccess } from "@/helpers/haptics";
import { markCurrentAccountFirstStep } from "@/helpers/markCurrentAccountFirstStep";
import { resolveGroupJoinAction } from "@/helpers/resolveGroupJoinAction";
import { useVisibilityChange } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import { useGroupQuery, useJoinGroupMutation } from "@/indexer/generated";
import { useCreateGroupStore } from "./CreateGroup";

const Minting = () => {
  const { t } = useLocale();
  const documentVisible = useVisibilityChange();
  const { setScreen, transactionHash, setGroupAddress } = useCreateGroupStore();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const joinStartedRef = useRef(false);
  const [joinGroup] = useJoinGroupMutation();

  const { data } = useGroupQuery({
    notifyOnNetworkStatusChange: true,
    pollInterval: documentVisible ? 1500 : 0,
    skip: !transactionHash,
    variables: { request: { txHash: transactionHash } }
  });

  useEffect(() => {
    const group = data?.group;

    if (!transactionHash || !group || joinStartedRef.current) {
      return;
    }

    const finish = (): void => {
      setGroupAddress(group.address);
      hapticSuccess();
      // A founder is in their own community from here on.
      markCurrentAccountFirstStep("joinGroup");
      setScreen("success");
    };

    const action = resolveGroupJoinAction(group);
    const shouldJoin =
      !group.operations?.isMember &&
      !group.operations?.isBanned &&
      action.kind === "join";

    joinStartedRef.current = true;

    if (!shouldJoin) {
      finish();
      return;
    }

    void (async () => {
      try {
        const result = await joinGroup({
          variables: { request: { group: group.address } }
        });
        const payload = result.data?.joinGroup;

        if (
          !payload ||
          payload.__typename === "GroupOperationValidationFailed" ||
          payload.__typename === "TransactionWillFail"
        ) {
          finish();
          return;
        }

        if (payload.__typename === "JoinGroupResponse") {
          if (payload.hash) {
            await waitForTransactionToComplete(String(payload.hash));
          }

          finish();
          return;
        }

        await handleTransactionLifecycle({
          onCompleted: async (hash) => {
            await waitForTransactionToComplete(hash);
            finish();
          },
          onError: () => {
            finish();
          },
          transactionData: payload
        });
      } catch {
        finish();
      }
    })();
  }, [
    data?.group,
    handleTransactionLifecycle,
    joinGroup,
    setGroupAddress,
    setScreen,
    transactionHash,
    waitForTransactionToComplete
  ]);

  return (
    <output
      aria-live="polite"
      className="flex min-h-48 flex-col items-center justify-center gap-4 px-4 py-8 sm:min-h-56 sm:px-5 md:py-10"
    >
      <Spinner />
      <p className="max-w-sm text-pretty text-center text-sm text-text-secondary leading-relaxed">
        {t("groups.create.mintingDescription")}
      </p>
    </output>
  );
};

export default Minting;
