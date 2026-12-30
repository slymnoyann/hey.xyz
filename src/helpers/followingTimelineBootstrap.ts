import type { ApolloClient } from "@apollo/client";
import { addTypenameToDocument } from "@apollo/client/utilities";
import { print } from "graphql";
import { FEED_LITE_FRAGMENT_ENABLED, LENS_API_URL } from "@/data/constants";
import { Localstorage } from "@/data/storage";
import buildFollowingTimelineRequest from "@/helpers/buildFollowingTimelineRequest";
import { compactGraphql } from "@/helpers/compactGraphql";
import { feedTimelineDocument } from "@/helpers/feedQueryDocuments";
import {
  collectFreshPostStatIdsFromGraphqlData,
  markPostActionStatsFresh
} from "@/helpers/postActionFreshness";
import type {
  TimelineItemFragment,
  TimelineRequest
} from "@/indexer/generated";

export const HEY_FOLLOWING_TIMELINE_EVENT = "hey-following-timeline-bootstrap";

export interface FollowingTimelineBootstrap {
  fetchedAt: number;
  items: TimelineItemFragment[];
  pageInfo: { next?: string | null } | null;
  request: TimelineRequest;
}

declare global {
  interface Window {
    __heyFollowingTimelineBootstrap?: FollowingTimelineBootstrap | null;
    __heyFollowingTimelineBootstrapPromise?: Promise<FollowingTimelineBootstrap | null>;
  }
}

const INLINE_MAX_AGE_MS = 60_000;
const BOOTSTRAP_TIMEOUT_MS = 8_000;

/**
 * Apollo adds `__typename` to every selection set it sends; a plain `print`
 * does not. Without it the early page could not be written into the cache
 * (union metadata and entity ids need the typename), the cache-first Timeline
 * found the entry incomplete and asked the network again — twice on a normal
 * load, which defeated the point of starting early. Same text Apollo would
 * send (see feedBootstrapQueries.test.ts for the guest equivalent).
 */
const buildTimelineQuery = (): string =>
  compactGraphql(print(addTypenameToDocument(feedTimelineDocument)));

/** How long a mounting Timeline waits for an early fetch that is in flight. */
export const FOLLOWING_TIMELINE_BOOTSTRAP_WAIT_MS = 3_000;
let isBootstrapSettled = true;

const readStoredAccountAddress = (): string | null => {
  try {
    const raw = localStorage.getItem(Localstorage.AccountStore);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as {
      state?: { currentAccount?: { address?: string } };
    };
    const address = parsed.state?.currentAccount?.address;

    return typeof address === "string" && address.length > 0 ? address : null;
  } catch {
    return null;
  }
};

const readAccessToken = (): string | null => {
  try {
    const raw = localStorage.getItem(Localstorage.AuthStore);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as {
      state?: { accessToken?: string | null };
    };
    const token = parsed.state?.accessToken;

    return typeof token === "string" && token.length > 0 ? token : null;
  } catch {
    return null;
  }
};

const publish = (result: FollowingTimelineBootstrap): void => {
  window.__heyFollowingTimelineBootstrap = result;
  window.dispatchEvent(new Event(HEY_FOLLOWING_TIMELINE_EVENT));
};

const fetchFollowingTimeline = async (
  signal: AbortSignal
): Promise<FollowingTimelineBootstrap | null> => {
  if (!FEED_LITE_FRAGMENT_ENABLED) {
    return null;
  }

  if (typeof window === "undefined" || window.location.pathname !== "/") {
    return null;
  }

  const accessToken = readAccessToken();
  const accountAddress = readStoredAccountAddress();

  if (!accessToken || !accountAddress) {
    return null;
  }

  const request = buildFollowingTimelineRequest(accountAddress);

  try {
    const response = await fetch(LENS_API_URL, {
      body: JSON.stringify({
        query: buildTimelineQuery(),
        variables: { request }
      }),
      credentials: "omit",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json"
      },
      method: "POST",
      signal
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      data?: {
        timeline?: {
          items?: TimelineItemFragment[];
          pageInfo?: { next?: string | null };
        };
      };
      errors?: unknown[];
    };

    if (payload.errors?.length || !payload.data?.timeline) {
      return null;
    }

    const items = Array.isArray(payload.data.timeline.items)
      ? payload.data.timeline.items
      : [];

    if (items.length === 0) {
      return null;
    }

    const result: FollowingTimelineBootstrap = {
      fetchedAt: Date.now(),
      items,
      pageInfo: payload.data.timeline.pageInfo ?? null,
      request
    };

    publish(result);
    return result;
  } catch {
    return null;
  }
};

/**
 * Starts Following timeline fetch in parallel with React mount when a session
 * is already on disk. Result seeds Apollo via `consumeFollowingTimelineBootstrap`.
 */
export const startFollowingTimelineBootstrap = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  if (window.__heyFollowingTimelineBootstrapPromise) {
    return;
  }

  isBootstrapSettled = false;
  window.__heyFollowingTimelineBootstrapPromise = fetchFollowingTimeline(
    AbortSignal.timeout(BOOTSTRAP_TIMEOUT_MS)
  )
    .catch(() => null)
    .finally(() => {
      isBootstrapSettled = true;
    });
};

/** True while the pre-React Following fetch is still on the wire. */
export const isFollowingTimelineBootstrapPending = (): boolean =>
  typeof window !== "undefined" &&
  Boolean(window.__heyFollowingTimelineBootstrapPromise) &&
  !isBootstrapSettled;

/**
 * Resolves when the early fetch settles, or after `timeoutMs` — whichever is
 * first — so a slow early request never holds the feed longer than its own
 * query would have taken to start.
 */
export const waitForFollowingTimelineBootstrap = (
  timeoutMs: number = FOLLOWING_TIMELINE_BOOTSTRAP_WAIT_MS
): Promise<void> => {
  const pending =
    typeof window === "undefined"
      ? undefined
      : window.__heyFollowingTimelineBootstrapPromise;

  if (!pending || isBootstrapSettled) {
    return Promise.resolve();
  }

  return Promise.race([
    pending.then(() => undefined),
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, timeoutMs);
    })
  ]);
};

export const readFollowingTimelineBootstrap =
  (): FollowingTimelineBootstrap | null => {
    if (typeof window === "undefined") {
      return null;
    }

    const candidate = window.__heyFollowingTimelineBootstrap;

    if (
      !candidate ||
      typeof candidate.fetchedAt !== "number" ||
      !Array.isArray(candidate.items) ||
      candidate.items.length === 0
    ) {
      return null;
    }

    if (Date.now() - candidate.fetchedAt > INLINE_MAX_AGE_MS) {
      return null;
    }

    return candidate;
  };

/** Writes the early Following page into Apollo once; subsequent calls are no-ops. */
export const consumeFollowingTimelineBootstrap = (
  client: ApolloClient<object>,
  request: TimelineRequest
): boolean => {
  const boot = readFollowingTimelineBootstrap();

  if (!boot) {
    return false;
  }

  if (
    String(boot.request.account ?? "").toLowerCase() !==
    String(request.account ?? "").toLowerCase()
  ) {
    return false;
  }

  try {
    client.writeQuery({
      data: {
        timeline: {
          __typename: "PaginatedTimelineResult",
          items: boot.items,
          pageInfo: {
            __typename: "PaginatedResultInfo",
            next: boot.pageInfo?.next ?? null,
            prev: null
          }
        }
      },
      query: feedTimelineDocument,
      variables: { request }
    });
    const freshIds = collectFreshPostStatIdsFromGraphqlData({
      timeline: { items: boot.items }
    });
    if (freshIds.length > 0) {
      markPostActionStatsFresh(freshIds, boot.fetchedAt);
    }
    window.__heyFollowingTimelineBootstrap = null;
    return true;
  } catch {
    return false;
  }
};
