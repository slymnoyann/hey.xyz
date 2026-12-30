import { useEffect, useState } from "react";
import type { Address } from "viem";
import { useAccount, useConfig } from "wagmi";
import { ensureOwnerWalletConnected } from "@/helpers/walletConnectionResilience";

/**
 * True while the owner's wallet is still being brought back.
 *
 * `WagmiProvider` hydrates the persisted connection from storage without
 * restoring `status`, and `Hydrate` reconnects it a tick later — an async
 * round trip. `useAccount` reports that window as fully disconnected, so a
 * sheet would paint "Connect a wallet" over a wallet that is already there.
 * Same hold-back as the deposit flow: prime the connection first.
 */
const useOwnerWalletHydration = (ownerAddress: Address | undefined) => {
  const { isConnected } = useAccount();
  const config = useConfig();
  const [isHydrating, setIsHydrating] = useState(() => !isConnected);

  useEffect(() => {
    if (isConnected) {
      setIsHydrating(false);
      return;
    }

    let isCancelled = false;
    setIsHydrating(true);

    void (async () => {
      await ensureOwnerWalletConnected(config, ownerAddress).catch(() => {
        // No owner wallet to reach: the chooser is the honest answer.
      });

      if (!isCancelled) {
        setIsHydrating(false);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [config, isConnected, ownerAddress]);

  return isHydrating;
};

export default useOwnerWalletHydration;
