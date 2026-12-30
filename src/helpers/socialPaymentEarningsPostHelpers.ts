export interface AuthorSocialPaymentEarningsBreakdown {
  actionHubWei: bigint;
  postRuleWei: bigint;
  totalWei: bigint;
}

export const resolveThreadRootPostIdForEarnings = (post: {
  id: unknown;
  root?: { id?: unknown } | null;
}): bigint => {
  const rootRaw = post.root?.id;
  if (rootRaw !== undefined && rootRaw !== null) {
    return BigInt(String(rootRaw));
  }
  return BigInt(String(post.id));
};

export const isThreadRootPostForEarnings = (post: {
  id: unknown;
  root?: { id?: unknown } | null;
}): boolean =>
  BigInt(String(post.id)) === resolveThreadRootPostIdForEarnings(post);

export const shouldIncludePostRuleInEarningsDisplay = (
  post: {
    author: { address: string };
    id: unknown;
    root?: { id?: unknown } | null;
  },
  threadRootAuthorAddress: string | null | undefined
): boolean => {
  if (isThreadRootPostForEarnings(post)) {
    return true;
  }

  if (!threadRootAuthorAddress) {
    return false;
  }

  return post.author.address !== threadRootAuthorAddress;
};

export const resolveAuthorSocialPaymentDisplayWei = (
  post: {
    author: { address: string };
    id: unknown;
    root?: { id?: unknown } | null;
  },
  breakdown: AuthorSocialPaymentEarningsBreakdown,
  options?: { threadRootAuthorAddress?: string | null }
): bigint => {
  const postRuleWei = shouldIncludePostRuleInEarningsDisplay(
    post,
    options?.threadRootAuthorAddress
  )
    ? breakdown.postRuleWei
    : 0n;

  return breakdown.actionHubWei + postRuleWei;
};
