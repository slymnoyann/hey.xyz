import { normalizeAccountMentionHandle } from "@/helpers/prosekit/mentionMarkdown";

const STORAGE_KEY = "hey:recent-mention-accounts";
const MAX_RECENT = 10;

export interface StoredMentionAccount {
  address: string;
  localName: string;
  name: string;
  picture: string;
  username: string;
}

export const getRecentMentionAccounts = (): StoredMentionAccount[] => {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as StoredMentionAccount[];

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (entry) =>
        Boolean(entry?.address) &&
        Boolean(entry?.username) &&
        Boolean(entry?.localName)
    );
  } catch {
    return [];
  }
};

export const addRecentMentionAccount = (
  account: StoredMentionAccount
): void => {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const normalizedAddress = account.address.toLowerCase();
    const nextEntry: StoredMentionAccount = {
      address: account.address,
      localName: account.localName,
      name: account.name,
      picture: account.picture,
      username: account.username
    };
    const withoutDuplicate = getRecentMentionAccounts().filter(
      (entry) => entry.address.toLowerCase() !== normalizedAddress
    );

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([nextEntry, ...withoutDuplicate].slice(0, MAX_RECENT))
    );
  } catch {
    //
  }
};

export const storedMentionFromSelection = (account: {
  address: string;
  name: string;
  picture: string;
  username: string;
}): StoredMentionAccount => ({
  address: account.address,
  localName: normalizeAccountMentionHandle(account.username),
  name: account.name,
  picture: account.picture,
  username: account.username
});
