import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";

/**
 * Tracks the minimum number of visible direct comments already loaded in the UI
 * for a given post (from post detail `postReferences`, expanded reply branches,
 * or timeline comment rows). Used to floor `Post.stats.comments` when Lens
 * indexer aggregates lag behind or exclude moderator-flagged comments that are
 * still visibly rendered in the thread.
 *
 * Bounded to prevent unbounded growth across long sessions.
 */
const MAX_TRACKED_POST_IDS = 2000;

const floorByPostId = new Map<string, number>();
let revision = 0;
const listeners = new Set<() => void>();

const notify = (): void => {
  revision += 1;

  for (const listener of listeners) {
    listener();
  }
};

const pruneIfNeeded = (): void => {
  if (floorByPostId.size <= MAX_TRACKED_POST_IDS) {
    return;
  }

  const removeCount = floorByPostId.size - MAX_TRACKED_POST_IDS;
  let removed = 0;

  for (const key of floorByPostId.keys()) {
    floorByPostId.delete(key);
    removed += 1;

    if (removed >= removeCount) {
      break;
    }
  }
};

const isTrackablePostId = (
  postId: string | null | undefined
): postId is string =>
  typeof postId === "string" &&
  postId.length > 0 &&
  !postId.startsWith("pending:");

export const getObservedPostCommentFloor = (
  postId: string | null | undefined
): number => {
  if (!isTrackablePostId(postId)) {
    return 0;
  }

  return floorByPostId.get(postId) ?? 0;
};

/**
 * Raises the observed visible direct-comment floor for `postId` without ever
 * lowering a higher floor already observed elsewhere (e.g. partial timeline
 * previews should not overwrite a full post detail count).
 */
export const raiseObservedPostCommentFloor = (
  postId: string | null | undefined,
  count: number
): void => {
  if (!isTrackablePostId(postId)) {
    return;
  }

  const sanitized = sanitizePostStatCount(count);
  const current = floorByPostId.get(postId) ?? 0;

  if (sanitized <= current) {
    return;
  }

  floorByPostId.delete(postId);
  floorByPostId.set(postId, sanitized);
  pruneIfNeeded();
  notify();
};

/**
 * Sets the exact observed visible direct-comment floor for `postId` from an
 * authoritative loaded comment list (e.g. post detail or expanded reply branch),
 * allowing the floor to drop if a visible comment is deleted.
 */
export const setObservedPostCommentFloor = (
  postId: string | null | undefined,
  count: number
): void => {
  if (!isTrackablePostId(postId)) {
    return;
  }

  const sanitized = sanitizePostStatCount(count);
  const current = floorByPostId.get(postId) ?? 0;

  if (sanitized === current) {
    return;
  }

  if (sanitized === 0) {
    floorByPostId.delete(postId);
  } else {
    floorByPostId.delete(postId);
    floorByPostId.set(postId, sanitized);
    pruneIfNeeded();
  }

  notify();
};

export const getObservedPostCommentFloorRevision = (): number => revision;

export const subscribeObservedPostCommentFloor = (
  listener: () => void
): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const resetObservedPostCommentFloorsForTests = (): void => {
  floorByPostId.clear();
  revision = 0;
};
