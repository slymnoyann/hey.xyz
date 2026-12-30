import type { QueryClient } from "@tanstack/react-query";
import type { Address } from "viem";
import { PremiumTier } from "@/data/premium";
import { appQueryClient } from "@/helpers/appQueryClient";
import { getLazyLensPublicClient } from "@/helpers/lazyLensPublicClient";
import { pinnedProfilePostQueryKey } from "@/helpers/pinPostQuery";
import { isRepost } from "@/helpers/postHelpers";
import {
  normalizePremiumTierAddress,
  type PremiumTierQueryData,
  premiumTierQueryKey
} from "@/helpers/premiumTierQuery";
import { readPinnedPostIdFast } from "@/helpers/readPinnedPostIdFast";
import { readSharedLists } from "@/helpers/sharedLists";
import type {
  AnyPostFragment,
  TimelineItemFragment
} from "@/indexer/generated";

export {
  DEFAULT_PREMIUM_TIER_STALE_MS,
  normalizePremiumTierAddress,
  type PremiumTierQueryData,
  premiumTierQueryKey
} from "@/helpers/premiumTierQuery";

const HEX_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

interface PremiumTierWaiter {
  reject: (error: unknown) => void;
  resolve: (data: PremiumTierQueryData) => void;
}

interface PinnedPostWaiter {
  reject: (error: unknown) => void;
  resolve: (pinnedPostId: bigint) => void;
}

const pendingAddresses = new Set<string>();
/** Addresses whose cached tier must be ignored on the next flush. */
const forceRefreshAddresses = new Set<string>();
const pendingPinAddresses = new Set<string>();
const waiters = new Map<string, PremiumTierWaiter[]>();
const pinWaiters = new Map<string, PinnedPostWaiter[]>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;

const EMPTY_PREMIUM_TIER: PremiumTierQueryData = {
  expiry: 0n,
  tier: PremiumTier.NONE
};

const isMissingPremiumTier = (
  queryClient: QueryClient,
  address: string
): boolean => {
  const key = premiumTierQueryKey(address);
  if (queryClient.getQueryData<PremiumTierQueryData>(key) != null) {
    return false;
  }

  return queryClient.getQueryState(key)?.fetchStatus !== "fetching";
};

const settlePinWaiters = (
  address: string,
  pinnedPostId: bigint | null,
  error?: unknown
): void => {
  const list = pinWaiters.get(address);
  if (!list) {
    return;
  }

  pinWaiters.delete(address);

  for (const waiter of list) {
    if (pinnedPostId != null) {
      waiter.resolve(pinnedPostId);
      continue;
    }

    waiter.reject(error ?? new Error("Pinned post read failed"));
  }
};

const settleWaiters = (
  address: string,
  data: PremiumTierQueryData | null,
  error?: unknown
): void => {
  const list = waiters.get(address);
  if (!list) {
    return;
  }

  waiters.delete(address);

  for (const waiter of list) {
    if (data != null) {
      waiter.resolve(data);
      continue;
    }

    waiter.reject(error ?? new Error("Premium tier read failed"));
  }
};

const hasPendingChainReads = (): boolean =>
  pendingAddresses.size > 0 || pendingPinAddresses.size > 0;

const applyPremiumStates = (
  queryClient: QueryClient,
  missing: readonly string[],
  states: Map<
    string,
    {
      expiryUnix: bigint;
      tier: PremiumTierQueryData["tier"];
    }
  >
): void => {
  for (const address of missing) {
    const state =
      states.get(address) ?? states.get(normalizePremiumTierAddress(address));

    if (!state) {
      settleWaiters(
        address,
        null,
        new Error("Premium tier batch missed address")
      );
      continue;
    }

    const data: PremiumTierQueryData = {
      expiry: state.expiryUnix,
      tier: state.tier
    };

    queryClient.setQueryData<PremiumTierQueryData>(
      premiumTierQueryKey(address),
      data
    );
    settleWaiters(address, data);
  }
};

const applyPinnedPostIds = (
  queryClient: QueryClient,
  pinAddresses: readonly string[],
  pinnedPostIds: Map<string, bigint>
): void => {
  for (const address of pinAddresses) {
    const pinnedPostId =
      pinnedPostIds.get(address) ??
      pinnedPostIds.get(normalizePremiumTierAddress(address));

    if (pinnedPostId == null) {
      settlePinWaiters(
        address,
        null,
        new Error("Pinned post batch missed address")
      );
      continue;
    }

    queryClient.setQueryData<bigint>(
      pinnedProfilePostQueryKey(address),
      pinnedPostId
    );
    settlePinWaiters(address, pinnedPostId);
  }
};

const flushPendingPremiumTiers = async (
  queryClient: QueryClient
): Promise<void> => {
  if (isFlushing) {
    // A coalesced timer may fire mid-flush; keep pending addresses scheduled.
    if (hasPendingChainReads()) {
      scheduleFlush(queryClient);
    }
    return;
  }

  const addresses = [...pendingAddresses];
  pendingAddresses.clear();
  const pinAddresses = [...pendingPinAddresses];
  pendingPinAddresses.clear();

  if (addresses.length === 0 && pinAddresses.length === 0) {
    return;
  }

  const forced: string[] = [];
  const unknown = addresses.filter((address) => {
    if (forceRefreshAddresses.delete(address)) {
      forced.push(address);
      return false;
    }

    const cached = queryClient.getQueryData<PremiumTierQueryData>(
      premiumTierQueryKey(address)
    );

    if (cached != null) {
      settleWaiters(address, cached);
      return false;
    }

    return true;
  });

  const missingPins = pinAddresses.filter((address) => {
    const cached = queryClient.getQueryData<bigint>(
      pinnedProfilePostQueryKey(address)
    );

    if (typeof cached === "bigint") {
      settlePinWaiters(address, cached);
      return false;
    }

    return true;
  });

  if (forced.length === 0 && unknown.length === 0 && missingPins.length === 0) {
    return;
  }

  isFlushing = true;
  let missing = [...forced, ...unknown];

  try {
    missing = [
      ...forced,
      ...(await settleFromSharedList(queryClient, unknown))
    ];

    if (missing.length === 0 && missingPins.length === 0) {
      return;
    }

    const client = await getLazyLensPublicClient();

    if (missingPins.length > 0) {
      const { readPremiumTiersAndPinnedPostIds } = await import(
        "@/helpers/premiumSubscriptionBatchReads"
      );
      const { pinnedPostIds, states } = await readPremiumTiersAndPinnedPostIds(
        client,
        missing as Address[],
        missingPins as Address[]
      );
      applyPremiumStates(queryClient, missing, states);
      applyPinnedPostIds(queryClient, missingPins, pinnedPostIds);
    } else {
      const { readPremiumSubscriptionStatesBatch } = await import(
        "@/helpers/premiumSubscriptionBatchReads"
      );
      const states = await readPremiumSubscriptionStatesBatch(
        client,
        missing as Address[]
      );
      applyPremiumStates(queryClient, missing, states);
    }
  } catch (error) {
    for (const address of missing) {
      settleWaiters(address, null, error);
    }

    for (const address of missingPins) {
      settlePinWaiters(address, null, error);
    }
  } finally {
    isFlushing = false;

    if (hasPendingChainReads()) {
      scheduleFlush(queryClient);
    }
  }
};

/**
 * A tier from the shared member list: someone not on it has no plan. The list
 * trails the chain by a few minutes, so whoever is about to pay, or has just
 * paid, reads the chain instead (`usePremiumTier`'s `onChain`).
 */
export const readSharedPremiumTier = async (
  address: string
): Promise<PremiumTierQueryData | null> => {
  const lists = await readSharedLists();

  if (!lists) {
    return null;
  }

  const member = lists.memberByAddress.get(
    normalizePremiumTierAddress(address)
  );

  return member
    ? { expiry: BigInt(member.expiry), tier: member.tier }
    : EMPTY_PREMIUM_TIER;
};

/** Answers what it can from the shared list; returns what is left to read. */
const settleFromSharedList = async (
  queryClient: QueryClient,
  addresses: readonly string[]
): Promise<string[]> => {
  const left: string[] = [];

  for (const address of addresses) {
    const data = await readSharedPremiumTier(address);

    if (!data) {
      left.push(address);
      continue;
    }

    queryClient.setQueryData<PremiumTierQueryData>(
      premiumTierQueryKey(address),
      data
    );
    settleWaiters(address, data);
  }

  return left;
};

const scheduleFlush = (queryClient: QueryClient): void => {
  if (flushTimer != null) {
    return;
  }

  // Coalesce rapid nav/feed/scroll warm calls into one multicall.
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushPendingPremiumTiers(queryClient);
  }, 16);
};

const queuePinnedProfilePostId = (normalized: string): Promise<bigint> =>
  new Promise<bigint>((resolve, reject) => {
    const existing = pinWaiters.get(normalized) ?? [];
    existing.push({ reject, resolve });
    pinWaiters.set(normalized, existing);
    pendingPinAddresses.add(normalized);
    scheduleFlush(appQueryClient);
  });

const fastPinReads = new Map<string, Promise<bigint>>();

/**
 * Profile pin id. The feed waits for it, so it does not wait for the shared
 * client; the premium multicall is the fallback. `0n` means no pinned post.
 */
export const ensurePinnedProfilePostId = (address: string): Promise<bigint> => {
  if (!HEX_ADDRESS_PATTERN.test(address)) {
    return Promise.resolve(0n);
  }

  const normalized = normalizePremiumTierAddress(address);
  const cached = appQueryClient.getQueryData<bigint>(
    pinnedProfilePostQueryKey(normalized)
  );

  if (typeof cached === "bigint") {
    return Promise.resolve(cached);
  }

  const inFlight = fastPinReads.get(normalized);

  if (inFlight) {
    return inFlight;
  }

  const read = readPinnedPostIdFast(normalized)
    .then((pinnedPostId) => {
      if (pinnedPostId === null) {
        return queuePinnedProfilePostId(normalized);
      }

      appQueryClient.setQueryData<bigint>(
        pinnedProfilePostQueryKey(normalized),
        pinnedPostId
      );

      return pinnedPostId;
    })
    .finally(() => fastPinReads.delete(normalized));
  fastPinReads.set(normalized, read);

  return read;
};

/** Multicall-warm `premiumTier` React Query entries for the given addresses. */
export const prefetchPremiumTiers = (
  addresses: readonly (string | null | undefined)[],
  queryClient: QueryClient = appQueryClient
): void => {
  let scheduled = false;

  for (const raw of addresses) {
    if (typeof raw !== "string" || !HEX_ADDRESS_PATTERN.test(raw)) {
      continue;
    }

    const address = normalizePremiumTierAddress(raw);
    if (!isMissingPremiumTier(queryClient, address)) {
      continue;
    }

    if (pendingAddresses.has(address)) {
      continue;
    }

    pendingAddresses.add(address);
    scheduled = true;
  }

  if (scheduled) {
    scheduleFlush(queryClient);
  }
};

/**
 * Shared multicall path for badge hooks — coalesces with feed prefetch so
 * scroll-mounted badges do not each fire two slow `readContract` calls.
 *
 * Always schedules a flush when waiters are attached. Do not gate on React
 * Query `fetchStatus === "fetching"`: useQuery marks fetching before queryFn
 * runs, so that gate deadlocks ensure↔queryFn and leaves badge reserve slots
 * stuck empty forever.
 */
export const ensurePremiumTier = (
  address: string,
  queryClient: QueryClient = appQueryClient,
  options?: { fresh?: boolean }
): Promise<PremiumTierQueryData> => {
  if (!HEX_ADDRESS_PATTERN.test(address)) {
    return Promise.resolve(EMPTY_PREMIUM_TIER);
  }

  const normalized = normalizePremiumTierAddress(address);
  const cached = queryClient.getQueryData<PremiumTierQueryData>(
    premiumTierQueryKey(normalized)
  );

  if (options?.fresh) {
    forceRefreshAddresses.add(normalized);
  } else if (cached != null) {
    return Promise.resolve(cached);
  }

  return new Promise<PremiumTierQueryData>((resolve, reject) => {
    const existing = waiters.get(normalized) ?? [];
    existing.push({ reject, resolve });
    waiters.set(normalized, existing);
    pendingAddresses.add(normalized);
    scheduleFlush(queryClient);
  });
};

/** Drop cached tiers so the next badge read hits the chain. */
export const invalidateCachedPremiumTiers = (
  queryClient: QueryClient = appQueryClient
): void => {
  void queryClient.invalidateQueries({ queryKey: ["premiumTier"] });
};

/** Show a confirmed membership before the next chain read lands. */
export const writePremiumTierCache = (
  address: string,
  data: PremiumTierQueryData,
  queryClient: QueryClient = appQueryClient
): void => {
  if (!HEX_ADDRESS_PATTERN.test(address)) {
    return;
  }

  const normalized = normalizePremiumTierAddress(address);
  queryClient.setQueryData(premiumTierQueryKey(normalized), data);
};

/**
 * Warm the first viewport of feed authors. Scroll lookahead in PostFeed
 * covers the rest so cold load does not multicall the whole list.
 */
const idlePrefetchFeedPremiumTiers = (
  addresses: readonly (string | null | undefined)[]
): (() => void) => {
  prefetchPremiumTiers(addresses.slice(0, 10));
  return () => {};
};

export const idlePrefetchFeedPremiumTiersFromAnyPosts = (
  posts: readonly AnyPostFragment[]
): (() => void) =>
  idlePrefetchFeedPremiumTiers(
    posts.map((post) => {
      const target = isRepost(post) ? post.repostOf : post;
      return target?.author?.address;
    })
  );

export const idlePrefetchFeedPremiumTiersFromTimelineItems = (
  items: readonly TimelineItemFragment[]
): (() => void) =>
  idlePrefetchFeedPremiumTiers(
    items.map((item) => item.primary?.author?.address)
  );

/** Best-effort author address from home/profile feed virtual rows. */
export const resolveFeedItemPremiumAuthorAddress = (
  item: unknown
): string | undefined => {
  if (!item || typeof item !== "object") {
    return undefined;
  }

  const row = item as {
    author?: { address?: string };
    post?: {
      author?: { address?: string };
      repostOf?: { author?: { address?: string } };
    };
    primary?: {
      author?: { address?: string };
      repostOf?: { author?: { address?: string } };
    };
    timelineItem?: {
      primary?: {
        author?: { address?: string };
        repostOf?: { author?: { address?: string } };
      };
    };
    __typename?: string;
    repostOf?: { author?: { address?: string } };
  };

  const fromPostLike = (
    post:
      | {
          author?: { address?: string };
          repostOf?: { author?: { address?: string } };
        }
      | undefined
  ): string | undefined => {
    if (!post) {
      return undefined;
    }

    return post.repostOf?.author?.address ?? post.author?.address;
  };

  return (
    fromPostLike(row.post) ??
    fromPostLike(row.primary) ??
    fromPostLike(row.timelineItem?.primary) ??
    row.repostOf?.author?.address ??
    row.author?.address
  );
};
