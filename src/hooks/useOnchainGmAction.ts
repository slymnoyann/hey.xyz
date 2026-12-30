import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import {
  createPublicClient,
  encodeFunctionData,
  type Hash,
  type WalletClient
} from "viem";
import { useAccount, useConfig } from "wagmi";
import { getAcrossChainTransport } from "@/data/acrossChains";
import { ONCHAIN_GM_ERRORS, WALLET_ERRORS } from "@/data/errors";
import {
  ONCHAIN_DEPLOY_FACTORY_ABI,
  ONCHAIN_DEPLOY_FACTORY_V2_ABI,
  ONCHAIN_GM_ABI,
  type OnchainGmNetwork
} from "@/data/onchainGm";
import { withBaseBuilderCode } from "@/helpers/baseBuilderCode";
import errorToast from "@/helpers/errorToast";
import { fetchOnchainGmFees } from "@/helpers/onchainGm/fetchOnchainGmFees";
import { formatOnchainGmCommand } from "@/helpers/onchainGm/parseOnchainGmCommand";
import { waitForReceipt } from "@/helpers/waitForReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import useComposerIsEmpty from "./useComposerIsEmpty";
import useHandleWrongNetwork from "./useHandleWrongNetwork";
import { getOnchainGmCooldownQueryKey } from "./useOnchainGmCooldown";

type OnchainGmAction = "deploy" | "gm";

const ONCHAIN_SUCCESS_POST_BODY =
  "Join me in this amazing Web3 journey and discover a new way to connect with the community.";

const getSuccessPostContent = (
  action: OnchainGmAction,
  network: OnchainGmNetwork
): string => {
  const networkCommand = formatOnchainGmCommand(network.id);

  if (action === "deploy") {
    return `🌅 Just completed my deploy on ${network.mainnetName}!

${ONCHAIN_SUCCESS_POST_BODY}
${networkCommand}`;
  }

  return `🌅 Just completed my daily GM ritual on ${network.mainnetName}!

${ONCHAIN_SUCCESS_POST_BODY}
${networkCommand}`;
};

const getPublicClient = (network: OnchainGmNetwork) =>
  createPublicClient({
    chain: network.chain,
    transport: getAcrossChainTransport(network.chainId)
  });

const getOnchainGmCalldata = (
  action: OnchainGmAction,
  network: OnchainGmNetwork,
  referrer: `0x${string}`
) => {
  if (action === "deploy") {
    if (network.deployVersion === "v2") {
      return encodeFunctionData({
        abi: ONCHAIN_DEPLOY_FACTORY_V2_ABI,
        args: [referrer],
        functionName: "deploy"
      });
    }

    return encodeFunctionData({
      abi: ONCHAIN_DEPLOY_FACTORY_ABI,
      functionName: "deploy"
    });
  }

  return encodeFunctionData({
    abi: ONCHAIN_GM_ABI,
    args: [referrer],
    functionName: "onChainGM"
  });
};

const getOnchainGmContract = (
  action: OnchainGmAction,
  network: OnchainGmNetwork
) => {
  if (action === "deploy") {
    return network.deployContract;
  }

  if (!network.gmContract) {
    throw new Error(ONCHAIN_GM_ERRORS.NOT_SUPPORTED);
  }

  return network.gmContract;
};

const sendOnchainGmTransaction = async (
  walletClient: WalletClient,
  action: OnchainGmAction,
  network: OnchainGmNetwork
): Promise<Hash> => {
  if (!walletClient.account) {
    throw new Error(WALLET_ERRORS.NO_ACTIVE_CONNECTION);
  }

  const feeResult = await fetchOnchainGmFees({
    account: walletClient.account.address,
    action,
    network
  });

  return walletClient.sendTransaction({
    account: walletClient.account,
    chain: network.chain,
    data: withBaseBuilderCode(
      network.chainId,
      getOnchainGmCalldata(action, network, feeResult.referrer)
    ),
    to: getOnchainGmContract(action, network),
    value: feeResult.value
  });
};

interface UseOnchainGmActionResult {
  activeAction: OnchainGmAction | null;
  execute: (action: OnchainGmAction) => Promise<void>;
  isPending: boolean;
}

const useOnchainGmAction = (
  network: OnchainGmNetwork
): UseOnchainGmActionResult => {
  const queryClient = useQueryClient();
  const config = useConfig();
  const { isConnected } = useAccount();
  const handleWrongNetwork = useHandleWrongNetwork();
  const { setShowAuthModal } = useAuthModalStore();
  const { openComposeModal } = useNewPostModalStore();
  const { setPostContent } = usePostStore();
  const isComposerEmpty = useComposerIsEmpty();
  const [activeAction, setActiveAction] = useState<OnchainGmAction | null>(
    null
  );

  const execute = useCallback(
    async (action: OnchainGmAction): Promise<void> => {
      if (activeAction) {
        return;
      }

      if (action === "gm" && !network.gmContract) {
        errorToast(new Error(ONCHAIN_GM_ERRORS.NOT_SUPPORTED));
        return;
      }

      if (!isConnected) {
        setShowAuthModal(true, "login");
        return;
      }

      setActiveAction(action);

      try {
        await handleWrongNetwork({
          chainId: network.chainId,
          forceOwnerWallet: true
        });

        const walletClient = await getWalletClientWithRetry(config, {
          chainId: network.chainId
        });

        if (!walletClient?.account) {
          throw new Error(WALLET_ERRORS.NO_ACTIVE_CONNECTION);
        }

        const hash = await sendOnchainGmTransaction(
          walletClient,
          action,
          network
        );

        await waitForReceipt(getPublicClient(network), { hash });

        const t = getStoredTranslator();
        toast.success(
          action === "deploy"
            ? t("home.composer.onchainGm.deployConfirmed")
            : t("home.composer.onchainGm.gmConfirmed")
        );
        if (action === "gm") {
          const cooldownQueryKey = getOnchainGmCooldownQueryKey(
            network,
            walletClient.account.address
          );
          if (cooldownQueryKey) {
            await queryClient.invalidateQueries({
              queryKey: cooldownQueryKey
            });
          }
        }
        if (isComposerEmpty) {
          setPostContent(getSuccessPostContent(action, network));
          openComposeModal();
        }
      } catch (error) {
        console.error("[OnchainGM] Transaction failed", error);
        errorToast(error);
      } finally {
        setActiveAction(null);
      }
    },
    [
      activeAction,
      config,
      handleWrongNetwork,
      isComposerEmpty,
      isConnected,
      network,
      openComposeModal,
      queryClient,
      setPostContent,
      setShowAuthModal
    ]
  );

  return {
    activeAction,
    execute,
    isPending: activeAction !== null
  };
};

export default useOnchainGmAction;
