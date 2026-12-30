import type {
  ApolloClient,
  DocumentNode,
  OperationVariables
} from "@apollo/client";
import { AccountFeedType } from "@/data/enums";
import { buildAccountFeedPostsRequest } from "@/helpers/buildAccountFeedPostsRequest";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import { isHiddenProfileHandle } from "@/helpers/hiddenProfilePages";
import { allNotificationsRequest } from "@/helpers/notifications/notificationIndicatorRequest";
import { readGroupBootstrap } from "@/helpers/readGroupBootstrap";
import { readProfileBootstrap } from "@/helpers/readProfileBootstrap";
import { isServerViewOnScreen } from "@/helpers/serverViewLayer";
import {
  AccountDocument,
  GroupDocument,
  NotificationsDocument,
  PageSize,
  PostBookmarksDocument,
  PostDocument
} from "@/indexer/generated";

/** Longer than any phone takes from the first request to the profile's list. */
const LANDING_FRESH_MS = 30_000;

let landingFeed: { address: string; at: number } | null = null;

/**
 * True for the profile whose posts this page load has just asked for. They are
 * in the cache before the list mounts, as after an earlier visit, but too new
 * to be asked for again.
 */
export const isLandingFeedFresh = (address: string): boolean =>
  landingFeed !== null &&
  landingFeed.address === address.toLowerCase() &&
  performance.now() - landingFeed.at < LANDING_FRESH_MS;

/** A member's own lists, exactly as their pages ask for them. */
const MEMBER_LISTS: Record<string, [DocumentNode, OperationVariables]> = {
  bookmarks: [PostBookmarksDocument, { request: { pageSize: PageSize.Ten } }],
  notifications: [NotificationsDocument, { request: allNotificationsRequest }]
};

/**
 * Asks for the post, profile, community or own list a visitor lands on while
 * its code is still on the way. The page asked only once it had mounted, 2.4 s after the
 * shell on a slow phone.
 *
 * With the server's page on screen the answers came with the document
 * (`primeServerResponses`); this is for everyone else, mostly members. Not a
 * warm navigation: nothing is marked fresh, so the page paints from the cache
 * and refreshes behind it, as on any cold load.
 */
export const prefetchLandingQueries = (
  client: ApolloClient<object>,
  pathname: string,
  hasSession: boolean
): void => {
  const [, segment = "", id, subpage] = pathname.split("/");

  const ask = (query: DocumentNode, variables: OperationVariables): void => {
    void client
      .query({ fetchPolicy: "cache-first", query, variables })
      .catch(() => {});
  };
  const memberList = MEMBER_LISTS[segment];

  if (memberList && hasSession && !id) {
    ask(...memberList);
    return;
  }

  if (!id || subpage || isServerViewOnScreen()) {
    return;
  }

  const askProfileFeed = (
    address: string | undefined,
    pinnedPostId?: string
  ): void => {
    if (!address) {
      return;
    }

    if (pinnedPostId) {
      ask(PostDocument, { request: { post: pinnedPostId } });
    }

    landingFeed = { address: address.toLowerCase(), at: performance.now() };
    ask(feedPostsDocument, {
      request: buildAccountFeedPostsRequest(address, AccountFeedType.Feed)
    });
    void import("@/helpers/prefetchPinnedProfilePost")
      .then(({ prefetchPinnedProfilePost }) =>
        prefetchPinnedProfilePost(client, address)
      )
      .catch(() => {});
  };

  switch (segment) {
    case "account":
      ask(AccountDocument, { request: { address: id } });
      askProfileFeed(id);
      break;
    case "g": {
      const address = readGroupBootstrap({})?.address;

      if (address) {
        ask(GroupDocument, { request: { group: address } });
      }
      break;
    }
    case "posts":
      ask(PostDocument, { request: { post: id } });
      break;
    case "u":
      // Nobody may read a hidden profile, so nothing of it is fetched.
      if (!isHiddenProfileHandle(id)) {
        const bootstrap = readProfileBootstrap({ username: id });

        ask(AccountDocument, { request: { username: { localName: id } } });
        askProfileFeed(bootstrap?.address, bootstrap?.pinnedPostId);
      }
      break;
    default:
  }
};
