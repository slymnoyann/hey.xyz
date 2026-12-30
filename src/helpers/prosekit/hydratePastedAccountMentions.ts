import type { ApolloClient } from "@apollo/client";
import type { EditorView } from "prosekit/pm/view";
import { activateAutocompleteAtCursor } from "@/helpers/prosekit/activateAutocompleteAtCursor";
import { normalizeAccountMentionHandle } from "@/helpers/prosekit/mentionMarkdown";
import {
  replaceAccountMentionTextWithAtoms,
  uniqueUnresolvedAccountMentionLocalNames
} from "@/helpers/prosekit/replaceAccountMentionTextWithAtoms";
import resolveAccountByLocalName from "@/helpers/resolveAccountByLocalName";

interface LocalMentionAccount {
  address: string;
  username: string;
}

const findExactLocalAccount = (
  accounts: ReadonlyArray<LocalMentionAccount>,
  localName: string
): LocalMentionAccount | null => {
  const query = normalizeAccountMentionHandle(localName).toLowerCase();

  if (!query) {
    return null;
  }

  return (
    accounts.find(
      (account) =>
        normalizeAccountMentionHandle(account.username).toLowerCase() === query
    ) ?? null
  );
};

export const hydratePastedAccountMentions = async ({
  client,
  localAccounts,
  view
}: {
  client: ApolloClient<object>;
  localAccounts: ReadonlyArray<LocalMentionAccount>;
  view: EditorView;
}): Promise<void> => {
  const localNames = uniqueUnresolvedAccountMentionLocalNames(view.state.doc);

  if (!localNames.length) {
    activateAutocompleteAtCursor(view);
    return;
  }

  const resolved = new Map<string, { address: string; localName: string }>();

  for (const localName of localNames) {
    const local = findExactLocalAccount(localAccounts, localName);

    if (local) {
      resolved.set(localName.toLowerCase(), {
        address: local.address,
        localName: normalizeAccountMentionHandle(local.username)
      });
    }
  }

  if (resolved.size) {
    replaceAccountMentionTextWithAtoms(view, [...resolved.values()]);
  }

  const unresolved = localNames.filter(
    (localName) => !resolved.has(localName.toLowerCase())
  );

  if (unresolved.length) {
    activateAutocompleteAtCursor(view);

    const remote = await Promise.all(
      unresolved.map(async (localName) => {
        const account = await resolveAccountByLocalName(client, localName);

        if (!account) {
          return null;
        }

        return {
          address: account.address,
          localName: normalizeAccountMentionHandle(account.username)
        };
      })
    );

    const remoteReplacements = remote.filter(
      (account): account is { address: string; localName: string } =>
        Boolean(account)
    );

    if (remoteReplacements.length) {
      replaceAccountMentionTextWithAtoms(view, remoteReplacements);
    }
  }

  activateAutocompleteAtCursor(view);
};
