import type { ApolloClient } from "@apollo/client";
import {
  type AccountFragment,
  AccountsBulkDocument,
  type AccountsBulkQuery
} from "@/indexer/generated";

export const ACCOUNTS_BULK_MAX_ADDRESSES = 50;

const resolveAccountsInAddressOrder = (
  bulk: readonly AccountFragment[],
  orderedAddresses: readonly string[]
): AccountFragment[] => {
  const byAddress = new Map(
    bulk.map((account) => [account.address.toLowerCase(), account])
  );

  return orderedAddresses
    .map((address) => byAddress.get(address.toLowerCase()))
    .filter((account): account is AccountFragment => Boolean(account));
};

const chunkAddresses = (addresses: readonly string[]): string[][] => {
  const chunks: string[][] = [];

  for (
    let offset = 0;
    offset < addresses.length;
    offset += ACCOUNTS_BULK_MAX_ADDRESSES
  ) {
    chunks.push(addresses.slice(offset, offset + ACCOUNTS_BULK_MAX_ADDRESSES));
  }

  return chunks;
};

export const fetchAccountsByAddresses = async (
  apolloClient: ApolloClient<unknown>,
  addresses: readonly string[]
): Promise<AccountFragment[]> => {
  if (addresses.length === 0) {
    return [];
  }

  const chunks = chunkAddresses(addresses);
  const chunkResults = await Promise.all(
    chunks.map((chunk) =>
      apolloClient.query<AccountsBulkQuery>({
        fetchPolicy: "cache-first",
        query: AccountsBulkDocument,
        variables: {
          request: {
            addresses: [...chunk]
          }
        }
      })
    )
  );

  const bulk = chunkResults.flatMap(
    (result) => (result.data.accountsBulk ?? []) as AccountFragment[]
  );

  return resolveAccountsInAddressOrder(bulk, addresses);
};
