import type { Address } from "viem";
import authenticatedApolloClient from "@/indexer/apollo/authenticatedClient";
import {
  AccountManagersDocument,
  type AccountManagersQuery,
  PageSize
} from "@/indexer/generated";

const isUnauthenticatedError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes("unauthenticated") ||
    message.includes("authentication is required")
  );
};

export const isSessionKeyAccountManager = async (
  sessionSignerAddress: Address
): Promise<boolean> => {
  try {
    const { data } =
      await authenticatedApolloClient.query<AccountManagersQuery>({
        fetchPolicy: "network-only",
        query: AccountManagersDocument,
        variables: { request: { pageSize: PageSize.Fifty } }
      });

    const normalizedSession = sessionSignerAddress.toLowerCase();

    return (data?.accountManagers.items ?? []).some(
      (manager) =>
        String(manager.manager).toLowerCase() === normalizedSession &&
        manager.permissions.canExecuteTransactions
    );
  } catch (error) {
    if (isUnauthenticatedError(error)) {
      console.warn(
        "[Hey Signless] accountManagers check skipped — unauthenticated"
      );
      return false;
    }

    throw error;
  }
};

export default isSessionKeyAccountManager;
