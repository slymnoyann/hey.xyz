import type { Address } from "viem";
import { assertSignlessSessionHealthy } from "@/helpers/signless/ensureSignlessSessionHealth";

export const canUseSignlessInsteadOfOwnerWallet = async (
  lensAccountAddress: Address | null | undefined,
  forceOwnerWallet = false
): Promise<boolean> => {
  if (forceOwnerWallet || !lensAccountAddress) {
    return false;
  }

  try {
    await assertSignlessSessionHealthy(lensAccountAddress);
    return true;
  } catch {
    return false;
  }
};
