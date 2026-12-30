import { useContext } from "react";
import type { Address } from "viem";
import { type Config, WagmiContext } from "wagmi";
import { getAccount, switchChain } from "wagmi/actions";
import { getWeb3Config } from "@/components/Common/Providers/DeferredWeb3Provider";
import { CHAIN } from "@/data/chain";
import { canUseSignlessInsteadOfOwnerWallet } from "@/helpers/signless/canUseSignlessInsteadOfOwnerWallet";
import { primeWalletConnection } from "@/helpers/walletConnectionResilience";

interface HandleWrongNetworkParams {
  chainId?: number;
  forceOwnerWallet?: boolean;
  lensAccountAddress?: Address | null;
}

const useHandleWrongNetwork = () => {
  // Read the context directly so rendering outside WagmiProvider does not
  // throw while DeferredWeb3Provider is still loading.
  const contextConfig = useContext(WagmiContext);

  const handleWrongNetwork = async (params?: HandleWrongNetworkParams) => {
    const chainId = params?.chainId ?? CHAIN.id;

    const skipOwnerWallet = await canUseSignlessInsteadOfOwnerWallet(
      params?.lensAccountAddress,
      params?.forceOwnerWallet
    );

    if (skipOwnerWallet) {
      return;
    }

    const config: Config = contextConfig ?? (await getWeb3Config());

    await primeWalletConnection(config);

    const { chainId: activeChainId } = getAccount(config);

    if (activeChainId !== chainId) {
      await switchChain(config, { chainId });
    }
  };

  return handleWrongNetwork;
};

export default useHandleWrongNetwork;
