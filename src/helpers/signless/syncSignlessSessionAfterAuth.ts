import type { Address } from "viem";
import {
  getSignlessSession,
  setSignlessLensSignerAddress
} from "@/helpers/signless/signlessSessionStore";
import authenticatedApolloClient from "@/indexer/apollo/authenticatedClient";
import {
  CurrentSessionDocument,
  type CurrentSessionQuery
} from "@/indexer/generated";

export const syncSignlessSessionAfterAuth = async (
  accountAddress: Address
): Promise<void> => {
  const session = getSignlessSession(accountAddress);

  if (!session) {
    return;
  }

  try {
    const { data } = await authenticatedApolloClient.query<CurrentSessionQuery>(
      {
        fetchPolicy: "network-only",
        query: CurrentSessionDocument
      }
    );

    const signer = data?.currentSession?.signer;

    if (signer) {
      setSignlessLensSignerAddress(accountAddress, signer as Address);
    }
  } catch (error) {
    console.warn("[Hey Signless] Failed to sync current session signer", error);
  }
};

export default syncSignlessSessionAfterAuth;
