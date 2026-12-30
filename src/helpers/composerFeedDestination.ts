import { LENS_GLOBAL_FEED } from "@/data/constants";

/** No destination chosen yet — posting must be blocked. */
export const COMPOSER_FEED_UNSET = "__unset__";

/** Explicit "My profile" choice — Lens global feed (no group split). */
export const COMPOSER_FEED_PROFILE = "__profile__";

/** GMGN — only group destination that can show Onchain GM in the composer. */
export const ONCHAIN_GM_ALLOWED_GROUP_ADDRESS =
  "0xCf2deC898C51BbCDA0137d469A8E56Dceb39299b";

export const isComposerFeedUnset = (feed: string | undefined): boolean =>
  !feed || feed === COMPOSER_FEED_UNSET;

export const isComposerFeedProfile = (feed: string | undefined): boolean =>
  feed === COMPOSER_FEED_PROFILE;

/** Lens API feed address, or undefined when posting is blocked. */
const resolveComposerFeedAddress = (
  feed: string | undefined
): string | undefined => {
  if (!feed || isComposerFeedUnset(feed)) {
    return undefined;
  }

  if (isComposerFeedProfile(feed)) {
    return LENS_GLOBAL_FEED;
  }

  return feed;
};

/**
 * Comments/quotes must use the referenced post's feed; Lens rejects mismatches.
 * New posts use the composer destination selector.
 */
const readReferencedPostFeedAddress = (
  referencedPost: unknown
): string | undefined => {
  if (!referencedPost || typeof referencedPost !== "object") {
    return undefined;
  }

  if (!("feed" in referencedPost)) {
    return undefined;
  }

  const feed = (referencedPost as { feed?: { address?: string | null } | null })
    .feed;
  const address = feed?.address;

  return typeof address === "string" && address.length > 0
    ? address
    : undefined;
};

export const resolvePublishFeedAddress = ({
  composerFeed,
  isComment,
  isQuote,
  referencedPost
}: {
  composerFeed?: string;
  isComment: boolean;
  isQuote: boolean;
  /** Comment parent or quote target; quote embeds may omit `feed`. */
  referencedPost?: unknown;
}): string | undefined => {
  if (isComment || isQuote) {
    return readReferencedPostFeedAddress(referencedPost);
  }

  return resolveComposerFeedAddress(composerFeed);
};

export const isOnchainGmComposerDestination = ({
  allowedGroupFeedAddress,
  destinationFeed
}: {
  allowedGroupFeedAddress?: string | null;
  destinationFeed?: string;
}): boolean => {
  if (isComposerFeedProfile(destinationFeed)) {
    return true;
  }

  if (
    !destinationFeed ||
    isComposerFeedUnset(destinationFeed) ||
    !allowedGroupFeedAddress
  ) {
    return false;
  }

  return (
    destinationFeed.toLowerCase() === allowedGroupFeedAddress.toLowerCase()
  );
};
