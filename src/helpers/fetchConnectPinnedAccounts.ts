import type { ApolloClient } from "@apollo/client";
import type { AccountFragment } from "@/indexer/generated";
import {
  AccountDocument,
  type AccountQuery,
  type AccountQueryVariables
} from "@/indexer/generated";

/**
 * Profiles pinned to the top of the Connect page, in this exact order.
 *
 * They are not required to be premium members: the list exists so a new reader
 * meets the app's own accounts before the paid tail, and hiding one because its
 * plan lapsed would silently reshape the page. A handle that no longer resolves
 * is skipped, and the accounts after it keep their slot.
 */
export const CONNECT_PINNED_USERNAMES = [
  "hey",
  "heynews",
  "namyleusa"
] as const;

export const fetchConnectPinnedAccounts = async (
  apolloClient: ApolloClient<object>
): Promise<AccountFragment[]> => {
  const resolved = await Promise.all(
    CONNECT_PINNED_USERNAMES.map(async (localName) => {
      try {
        const { data } = await apolloClient.query<
          AccountQuery,
          AccountQueryVariables
        >({
          fetchPolicy: "cache-first",
          query: AccountDocument,
          variables: { request: { username: { localName } } }
        });

        return data.account ?? null;
      } catch {
        // One unresolvable handle must not empty the pinned block: the rest of
        // the list is still the correct first thing a reader sees.
        return null;
      }
    })
  );

  const seen = new Set<string>();

  return resolved.filter((account): account is AccountFragment => {
    if (!account) {
      return false;
    }

    const address = account.address.toLowerCase();

    if (seen.has(address)) {
      return false;
    }

    seen.add(address);

    return true;
  });
};
