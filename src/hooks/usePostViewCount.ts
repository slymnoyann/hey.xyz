import { useEffect } from "react";
import { useStore } from "zustand";
import {
  fetchPostViewCounts,
  isRecordablePostViewId,
  settlePostViewCounts,
  shouldRefreshPostViewCount
} from "@/helpers/supabase/postViewCounts";
import { postViewCountStore } from "@/store/non-persisted/post/usePostViewCountStore";

const FETCH_DEBOUNCE_MS = 300;
const CARRY_ALONG_WAIT_MS = 2500;
/** `fetchPostViewCounts` reads at most this many ids per request. */
const MAX_IDS_PER_FETCH = 50;
const pendingFetchIds = new Set<string>();
/**
 * Ids whose read is on the wire. `fetchedAt` is only written when the response
 * lands, so without this a row that mounts (or remounts) during the request
 * queued the same ids again and the whole list was read twice back to back.
 */
const inFlightFetchIds = new Set<string>();
let fetchTimer = 0;
let fetchDueAt = 0;
let isFetching = false;

const flushPendingViewCountFetches = async (): Promise<void> => {
  if (isFetching || pendingFetchIds.size === 0) {
    return;
  }

  isFetching = true;
  // Leave anything past the per-request cap queued for the next round instead
  // of dropping it: those rows would otherwise never get a count.
  const postIds = [...pendingFetchIds].slice(0, MAX_IDS_PER_FETCH);

  for (const postId of postIds) {
    pendingFetchIds.delete(postId);
    inFlightFetchIds.add(postId);
  }

  try {
    await fetchPostViewCounts(postIds);
  } finally {
    for (const postId of postIds) {
      inFlightFetchIds.delete(postId);
    }

    isFetching = false;

    if (pendingFetchIds.size > 0) {
      scheduleViewCountFetch();
    }
  }
};

const scheduleViewCountFetch = (delayMs = FETCH_DEBOUNCE_MS): void => {
  const dueAt = Date.now() + delayMs;

  if (fetchTimer !== 0 && fetchDueAt <= dueAt) {
    return;
  }

  window.clearTimeout(fetchTimer);
  fetchDueAt = dueAt;
  fetchTimer = window.setTimeout(() => {
    fetchTimer = 0;
    void flushPendingViewCountFetches();
  }, delayMs);
};

export const ensurePostViewCounts = (
  postIds: readonly string[],
  options?: { force?: boolean }
): void => {
  const force = options?.force === true;
  let queued = false;

  for (const postId of postIds) {
    if (
      !isRecordablePostViewId(postId) ||
      inFlightFetchIds.has(postId) ||
      (!force && pendingFetchIds.has(postId)) ||
      (!force && !shouldRefreshPostViewCount(postId))
    ) {
      continue;
    }

    pendingFetchIds.add(postId);
    queued = true;
  }

  if (queued) {
    scheduleViewCountFetch();
  }
};

/**
 * Asks for a whole page of rows ahead of the reader. The ids wait a moment, so
 * the page's translation lookup can carry them along (`postExtras.ts`).
 */
export const queuePostViewCounts = (postIds: readonly string[]): void => {
  let queued = false;

  for (const postId of postIds) {
    if (
      isRecordablePostViewId(postId) &&
      !inFlightFetchIds.has(postId) &&
      shouldRefreshPostViewCount(postId)
    ) {
      pendingFetchIds.add(postId);
      queued = true;
    }
  }

  if (queued) {
    scheduleViewCountFetch(CARRY_ALONG_WAIT_MS);
  }
};

/** Hands the waiting ids to a request that is about to leave anyway. */
export const takeQueuedPostViewIds = (): string[] => {
  const postIds = [...pendingFetchIds].slice(0, MAX_IDS_PER_FETCH);

  for (const postId of postIds) {
    pendingFetchIds.delete(postId);
    inFlightFetchIds.add(postId);
  }

  return postIds;
};

export const settlePostViewIds = (
  postIds: readonly string[],
  rows: readonly unknown[]
): void => {
  settlePostViewCounts(postIds, rows);

  for (const postId of postIds) {
    inFlightFetchIds.delete(postId);
  }
};

/** The carrying request failed: read them on their own. */
export const requeuePostViewIds = (postIds: readonly string[]): void => {
  for (const postId of postIds) {
    inFlightFetchIds.delete(postId);
    pendingFetchIds.add(postId);
  }

  if (postIds.length > 0) {
    scheduleViewCountFetch();
  }
};

interface PostViewChipState {
  count: number;
  showInlineCount: boolean;
}

export const usePostViewChipState = (
  postId: string | undefined
): PostViewChipState => {
  const count = usePostViewCount(postId);

  return {
    count,
    showInlineCount: count > 0
  };
};

const usePostViewCount = (postId: string | undefined): number => {
  const count = useStore(postViewCountStore, (state) =>
    postId ? (state.counts[postId] ?? 0) : 0
  );

  useEffect(() => {
    if (!postId) {
      return;
    }

    ensurePostViewCounts([postId]);
  }, [postId]);

  return count;
};

export default usePostViewCount;
