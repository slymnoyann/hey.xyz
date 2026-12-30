import { useEffect } from "react";
import type { Address } from "viem";
import { useAccount } from "wagmi";
import useOwnerWalletHydration from "@/hooks/useOwnerWalletHydration";

export interface BridgeWalletState {
  address: Address | null;
  /** The wallet is still being brought back; it may be there in a moment. */
  isWaiting: boolean;
}

/**
 * Says which wallet is connected. A piece of its own, and loaded late: the page
 * is drawn and can be typed into before the wallet code has arrived.
 */
const BridgeWallet = ({
  onChange,
  owner
}: {
  onChange: (wallet: BridgeWalletState) => void;
  /** The account's own wallet, connected again without asking if it can be. */
  owner: Address | undefined;
}) => {
  const { address } = useAccount();
  const isHydrating = useOwnerWalletHydration(owner);

  useEffect(() => {
    onChange({
      address: address ?? null,
      isWaiting: !address && isHydrating
    });
  }, [address, isHydrating, onChange]);

  return null;
};

export default BridgeWallet;
