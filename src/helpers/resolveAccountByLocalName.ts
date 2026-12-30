import type { ApolloClient } from "@apollo/client";
import getAccount from "@/helpers/getAccount";
import { normalizeAccountMentionHandle } from "@/helpers/prosekit/mentionMarkdown";
import {
  AccountsDocument,
  AccountsOrderBy,
  type AccountsQuery,
  type AccountsQueryVariables
} from "@/indexer/generated";

interface ResolvedMentionAccount {
  address: string;
  username: string;
}

const resolveAccountByLocalName = async (
  client: ApolloClient<object>,
  localName: string
): Promise<ResolvedMentionAccount | null> => {
  if (!localName) {
    return null;
  }

  const { data } = await client.query<AccountsQuery, AccountsQueryVariables>({
    query: AccountsDocument,
    variables: {
      request: {
        filter: { searchBy: { localNameQuery: localName } },
        orderBy: AccountsOrderBy.BestMatch
      }
    }
  });

  const normalizedQuery =
    normalizeAccountMentionHandle(localName).toLowerCase();
  const account = data.accounts?.items?.find((item) => {
    if (item.operations?.isBlockedByMe || item.operations?.hasBlockedMe) {
      return false;
    }

    return (
      normalizeAccountMentionHandle(getAccount(item).username).toLowerCase() ===
      normalizedQuery
    );
  });

  if (!account) {
    return null;
  }

  const { username } = getAccount(account);

  return {
    address: account.address,
    username
  };
};

export default resolveAccountByLocalName;
