import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import isAccountDeleted from "@/helpers/isAccountDeleted";
import type { AccountLiteFragment } from "@/indexer/generated";

interface ComposerThreadMentionSuggestion {
  address: string;
  name: string;
  picture: string;
  source: "thread";
  username: string;
}

interface ComposerThreadAccountLike {
  address?: string | null;
  metadata?: { name?: string | null; picture?: string | null } | null;
  operations?: {
    hasBlockedMe?: boolean | null;
    isBlockedByMe?: boolean | null;
  } | null;
  owner?: string | null;
  username?: {
    localName?: string | null;
    value?: string | null;
  } | null;
}

interface ComposerThreadPostLike {
  author?: ComposerThreadAccountLike | null;
  commentOn?: ComposerThreadPostLike | null;
  mentions?: ReadonlyArray<{
    __typename?: string;
    account?: string | null;
  }> | null;
  quoteOf?: { author?: ComposerThreadAccountLike | null } | null;
}

const toAccountLite = (
  account: ComposerThreadAccountLike
): AccountLiteFragment | null => {
  if (typeof account.address !== "string" || !account.address) {
    return null;
  }

  return {
    address: account.address,
    metadata: account.metadata
      ? {
          name: account.metadata.name,
          picture: account.metadata.picture
        }
      : null,
    owner: account.owner ?? "",
    username: account.username?.localName
      ? {
          id: "",
          localName: account.username.localName,
          namespace: "",
          value: account.username.value ?? account.username.localName
        }
      : null
  };
};

const isUsableThreadAccount = (
  account: AccountLiteFragment,
  viewerAddress?: string | null
): boolean => {
  if (
    viewerAddress &&
    account.address.toLowerCase() === viewerAddress.toLowerCase()
  ) {
    return false;
  }

  if (account.owner && isAccountDeleted(account)) {
    return false;
  }

  const info = getAccount(account);

  return (
    Boolean(info.username) &&
    info.username !== "..." &&
    info.username !== "deleted"
  );
};

const collectAuthors = (
  post: ComposerThreadPostLike | null | undefined,
  accounts: ComposerThreadAccountLike[],
  addresses: Set<string>
): void => {
  if (!post) {
    return;
  }

  if (post.author?.address) {
    const key = post.author.address.toLowerCase();

    if (!addresses.has(key)) {
      addresses.add(key);
      accounts.push(post.author);
    }
  }

  for (const mention of post.mentions ?? []) {
    if (mention.__typename === "AccountMention" && mention.account) {
      addresses.add(mention.account.toLowerCase());
    }
  }

  collectAuthors(post.commentOn, accounts, addresses);

  if (post.quoteOf?.author?.address) {
    const key = post.quoteOf.author.address.toLowerCase();

    if (!addresses.has(key)) {
      addresses.add(key);
      accounts.push(post.quoteOf.author);
    }
  }
};

export const collectComposerThreadMentionContext = ({
  commentOn,
  quotedPost,
  viewerAddress
}: {
  commentOn?: ComposerThreadPostLike | null;
  quotedPost?: ComposerThreadPostLike | null;
  viewerAddress?: string | null;
}): {
  mentionedAddresses: string[];
  suggestions: ComposerThreadMentionSuggestion[];
} => {
  const authors: ComposerThreadAccountLike[] = [];
  const addresses = new Set<string>();

  collectAuthors(commentOn, authors, addresses);
  collectAuthors(quotedPost, authors, addresses);

  const suggestions: ComposerThreadMentionSuggestion[] = [];

  for (const author of authors) {
    if (author.operations?.isBlockedByMe || author.operations?.hasBlockedMe) {
      continue;
    }

    const lite = toAccountLite(author);

    if (!lite || !isUsableThreadAccount(lite, viewerAddress)) {
      continue;
    }

    const info = getAccount(lite);

    suggestions.push({
      address: lite.address,
      name: info.name,
      picture: getAvatar(lite),
      source: "thread",
      username: info.username
    });
  }

  return {
    mentionedAddresses: [...addresses],
    suggestions
  };
};
