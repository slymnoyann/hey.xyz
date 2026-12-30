import type { Address } from "viem";
import { getSignlessSession } from "@/helpers/signless/signlessSessionStore";
import { markAccountManagerUsed } from "@/store/persisted/useAccountManagerUsageStore";

export const recordSignlessSignerUsage = (signerAddress: Address): void => {
  markAccountManagerUsed(signerAddress);
};

export const recordSignlessSessionUsage = (
  accountAddress: Address | null | undefined
): void => {
  if (!accountAddress) {
    return;
  }

  const session = getSignlessSession(accountAddress);

  if (!session) {
    return;
  }

  markAccountManagerUsed(session.signerAddress);

  if (session.lensSignerAddress) {
    markAccountManagerUsed(session.lensSignerAddress);
  }
};
