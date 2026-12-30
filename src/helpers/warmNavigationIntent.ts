import type { ApolloClient } from "@apollo/client";
import { TRANSFORMS } from "@/data/constants";
import { AccountFeedType } from "@/data/enums";
import { afterNextPaint } from "@/helpers/afterNextPaint";
import { buildAccountFeedPostsRequest } from "@/helpers/buildAccountFeedPostsRequest";
import { prefetchFeedImage } from "@/helpers/feedLcpImage";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import getAvatar from "@/helpers/getAvatar";
import imageKit from "@/helpers/imageKit";
import type { GroupNavigationTarget } from "@/helpers/navigation/groupFeedViewTransition";
import {
  refreshAccountIntent,
  refreshPostIntent
} from "@/helpers/navigation/refreshIntentData";
import { isRepost } from "@/helpers/postHelpers";
import { prefetchAccount } from "@/helpers/prefetchNavigationTarget";
import { prefetchPinnedProfilePost } from "@/helpers/prefetchPinnedProfilePost";
import { prefetchPostComments } from "@/helpers/prefetchPostComments";
import { prefetchPostFeedMedia } from "@/helpers/prefetchPostFeedMedia";
import { prefetchPremiumTiers } from "@/helpers/prefetchPremiumTiers";
import { preloadViewAccountChunk } from "@/helpers/preloadViewAccountChunk";
import { preloadViewGroupChunk } from "@/helpers/preloadViewGroupChunk";
import { preloadViewPostChunk } from "@/helpers/preloadViewPostChunk";
import { resolvePostLcpImage } from "@/helpers/resolvePostLcpImage";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import { type AnyPostFragment, GroupDocument } from "@/indexer/generated";
import { accountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import {
  setAccountShell,
  setPostShell
} from "@/store/non-persisted/navigation/useNavigationShellStore";
import { postLinkStore } from "@/store/non-persisted/navigation/usePostLinkStore";
import type { AccountLike } from "@/types/lensFragments";

const preferMobileViewport = (): boolean =>
  typeof window !== "undefined" && window.innerWidth < 640;

const FEED_TO_POST_START_KEY = "hey:nav-feed-to-post-start";

const markFeedToPostIntent = (slug: string): void => {
  if (typeof performance === "undefined" || !slug) {
    return;
  }

  try {
    sessionStorage.setItem(
      FEED_TO_POST_START_KEY,
      JSON.stringify({ slug, t: performance.now() })
    );
  } catch {
    // sessionStorage may be unavailable
  }
};

/** Zustand-only post shell — never write lite fragments into PostDocument. */
export const seedPostShell = (post: AnyPostFragment): void => {
  setPostShell(post);
  postLinkStore.getState().setCachedPost(post);
};

const WARM_DEDUPE_WINDOW_MS = 1500;
const MAX_WARM_CACHE_ENTRIES = 64;
const recentlyWarmedPosts = new Map<string, number>();
const recentlyWarmedAccounts = new Map<string, number>();
const recentlyWarmedGroups = new Map<string, number>();

const claimWarmWindow = (cache: Map<string, number>, key: string): boolean => {
  if (!key) {
    return true;
  }

  const now = Date.now();
  const prev = cache.get(key);

  if (prev != null && now - prev < WARM_DEDUPE_WINDOW_MS) {
    return false;
  }

  if (cache.size >= MAX_WARM_CACHE_ENTRIES) {
    cache.clear();
  }

  cache.set(key, now);
  return true;
};

const warmPost = (
  client: ApolloClient<object>,
  post: AnyPostFragment
): void => {
  // A press warms ~60-150ms before its click; one of the two is enough.
  if (!claimWarmWindow(recentlyWarmedPosts, post.slug || post.id)) {
    return;
  }

  const author = isRepost(post) ? post.repostOf?.author : post.author;
  // `prefetchAccount` below also writes the author to the Apollo cache.
  if (author) {
    setAccountShell(author);
  }

  preloadViewPostChunk({ force: true });

  const primaryImage = resolvePostLcpImage(post);
  if (primaryImage?.kind === "image" || primaryImage?.kind === "video-poster") {
    prefetchFeedImage(
      preferMobileViewport() ? primaryImage.mobileSrc : primaryImage.desktopSrc
    );
  } else if (primaryImage?.kind === "link-preview") {
    void import("@/helpers/warmLinkPreviewLcp").then(({ warmLinkPreviewLcp }) =>
      warmLinkPreviewLcp(primaryImage.linkPreviewUrl)
    );
  }

  prefetchPostFeedMedia(post);
  prefetchPremiumTiers([author?.address]);

  // Fires the network read when the warm result has aged out; the route then
  // revalidates instead of painting the old fragment.
  refreshPostIntent(client, post.slug);

  if (author?.address) {
    prefetchAccount(client, author);
  }
};

/** Hover, press or a row in view. The post in flight, if any, stays the current one. */
export const prefetchPostNavigationIntent = (
  client: ApolloClient<object>,
  post: AnyPostFragment
): void => {
  setPostShell(post);
  warmPost(client, post);
};

/**
 * A click. The post page reads the shell in its first render, so that is set at
 * once; the requests leave as soon as the click has painted.
 */
export const warmPostNavigationIntent = (
  client: ApolloClient<object>,
  post: AnyPostFragment
): void => {
  seedPostShell(post);
  markFeedToPostIntent(post.slug);
  afterNextPaint(() => {
    warmPost(client, post);
    // The reader has committed to this post: warm the first comment page so the
    // panel paints from cache instead of waiting for a cold round trip.
    prefetchPostComments(client, post);
  });
};

/** A click on a profile link: as `warmPostNavigationIntent`. */
export const warmAccountNavigationIntent = (
  client: ApolloClient<object>,
  account: AccountLike
): void => {
  setAccountShell(account);
  accountLinkStore.getState().setCachedAccount(account);
  afterNextPaint(() => warmAccount(client, account));
};

/** Hover or press on a profile link. */
export const prefetchAccountNavigationIntent = (
  client: ApolloClient<object>,
  account: AccountLike
): void => {
  setAccountShell(account);
  accountLinkStore.getState().setCachedAccount(account);
  warmAccount(client, account);
};

const warmAccount = (
  client: ApolloClient<object>,
  account: AccountLike
): void => {
  const accountKey = (
    account.address ||
    account.username?.localName ||
    ""
  ).toLowerCase();

  if (!claimWarmWindow(recentlyWarmedAccounts, accountKey)) {
    return;
  }

  preloadViewAccountChunk({ force: true });
  refreshAccountIntent(client, account);
  prefetchAccount(client, account);

  const avatar = getAvatar(account, TRANSFORMS.PROFILE_AVATAR);
  if (avatar) {
    prefetchFeedImage(avatar);
  }

  const cover =
    account.metadata && "coverPicture" in account.metadata
      ? account.metadata.coverPicture
      : null;
  if (typeof cover === "string" && cover) {
    const coverUrl = sanitizeDStorageUrl(cover);
    if (/^https?:\/\//.test(coverUrl)) {
      prefetchFeedImage(
        imageKit(
          coverUrl,
          preferMobileViewport() ? TRANSFORMS.COVER_MOBILE : TRANSFORMS.COVER
        )
      );
    }
  }

  prefetchPremiumTiers([account.address]);

  if (account.address) {
    void prefetchPinnedProfilePost(client, account.address);
    // Same Feed-tab PostsRequest as AccountFeed / SEO JSON-LD (PageSize.Ten).
    void client
      .query({
        fetchPolicy: "cache-first",
        query: feedPostsDocument,
        variables: {
          request: buildAccountFeedPostsRequest(
            account.address,
            AccountFeedType.Feed
          )
        }
      })
      .catch(() => {});
  }
};

export const warmGroupNavigationIntent = (
  client: ApolloClient<object>,
  address: string,
  group?: GroupNavigationTarget | null
): void => {
  if (!address) {
    return;
  }

  if (!claimWarmWindow(recentlyWarmedGroups, address.toLowerCase())) {
    return;
  }

  preloadViewGroupChunk({ force: true });

  const avatarSource = group ?? null;
  const avatar = getAvatar(avatarSource, TRANSFORMS.AVATAR_BIG);

  if (avatar) {
    prefetchFeedImage(avatar);
  }

  const cover = group?.metadata?.coverPicture;
  if (typeof cover === "string" && cover) {
    const coverUrl = sanitizeDStorageUrl(cover);
    if (/^https?:\/\//.test(coverUrl)) {
      prefetchFeedImage(
        imageKit(
          coverUrl,
          preferMobileViewport() ? TRANSFORMS.COVER_MOBILE : TRANSFORMS.COVER
        )
      );
    }
  }

  void client
    .query({
      fetchPolicy: "cache-first",
      query: GroupDocument,
      variables: { request: { group: address } }
    })
    .catch(() => {});
};
