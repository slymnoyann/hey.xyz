import { LENS_GLOBAL_FEED } from "@/data/constants";
import type {
  AccountFragment,
  AnyPostFragment,
  PostFragment
} from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

/**
 * The viewer's own publications between "submit" and "the feed query returns
 * them". Feeds render these at the top straight away (as X does) instead of
 * waiting for the Lens indexer, which can take seconds to minutes.
 *
 * Lifecycle: `addPendingPublication` when the composer / repost menu releases,
 * `setPendingPublicationPostId` once the receipt names the post,
 * `attachIndexedPendingPublication` once the indexer returns it, and
 * `removePendingPublication` on any failure (the same paths that roll back the
 * other optimistic state). Feeds drop an entry once their own list holds its
 * post id; anything still around expires on a timer.
 */

export type PendingPublicationKind = "comment" | "post" | "quote" | "repost";

export interface PendingPublicationAttachment {
  previewUri: string;
  type: "Audio" | "Image" | "Video";
}

export interface PendingPublication {
  attachments: PendingPublicationAttachment[];
  author: AccountFragment;
  content: string;
  createdAt: number;
  /** Lens feed the publication was sent to (null = default/global). */
  feedAddress: string | null;
  /** Indexed post, once the indexer has it; rendered as a real post row. */
  indexedPost: AnyPostFragment | null;
  kind: PendingPublicationKind;
  localId: string;
  /** Comment target. */
  parentPostId: string | null;
  /** On-chain post id, known from the receipt. */
  postId: string | null;
  quotedPost: PostFragment | null;
  /** Repost target. */
  repostOf: AnyPostFragment | null;
}

export type PendingPublicationInput = Omit<
  PendingPublication,
  "createdAt" | "indexedPost" | "localId" | "postId"
>;

export type PendingPublicationScope =
  | { type: "account"; address: string; replies: boolean }
  | { type: "comments"; parentPostId: string }
  | { type: "group"; feedAddress: string }
  | { type: "home" };

/** Confirmed entries the feed has not picked up yet stop showing after this. */
export const PENDING_PUBLICATION_CONFIRMED_TTL_MS = 3 * 60_000;
/** Safety net for entries whose publish flow never reported back. */
export const PENDING_PUBLICATION_MAX_TTL_MS = 10 * 60_000;

interface PendingPublicationsState {
  entries: PendingPublication[];
}

const { store: pendingPublicationsStore, useStore: usePendingPublications } =
  createTrackedStore<PendingPublicationsState>(() => ({ entries: [] }));

const expiryTimers = new Map<string, ReturnType<typeof setTimeout>>();
let localIdCounter = 0;

const clearExpiry = (localId: string): void => {
  const timer = expiryTimers.get(localId);

  if (timer !== undefined) {
    clearTimeout(timer);
    expiryTimers.delete(localId);
  }
};

const scheduleExpiry = (localId: string, ms: number): void => {
  clearExpiry(localId);
  expiryTimers.set(
    localId,
    setTimeout(() => {
      expiryTimers.delete(localId);
      removePendingPublication(localId);
    }, ms)
  );
};

const updateEntry = (
  localId: string,
  patch: (entry: PendingPublication) => PendingPublication
): void => {
  pendingPublicationsStore.setState((state) => {
    let changed = false;
    const entries = state.entries.map((entry) => {
      if (entry.localId !== localId) {
        return entry;
      }

      changed = true;
      return patch(entry);
    });

    return changed ? { entries } : state;
  });
};

export const addPendingPublication = (
  input: PendingPublicationInput
): string => {
  localIdCounter += 1;
  const localId = `pending-${Date.now().toString(36)}-${localIdCounter}`;
  const entry: PendingPublication = {
    ...input,
    createdAt: Date.now(),
    indexedPost: null,
    localId,
    postId: null
  };

  pendingPublicationsStore.setState((state) => ({
    entries: [entry, ...state.entries]
  }));
  scheduleExpiry(localId, PENDING_PUBLICATION_MAX_TTL_MS);

  return localId;
};

export const setPendingPublicationPostId = (
  localId: string | null | undefined,
  postId: string
): void => {
  if (!localId) {
    return;
  }

  updateEntry(localId, (entry) =>
    entry.postId === postId ? entry : { ...entry, postId }
  );
  scheduleExpiry(localId, PENDING_PUBLICATION_CONFIRMED_TTL_MS);
};

export const attachIndexedPendingPublication = (
  localId: string | null | undefined,
  indexedPost: AnyPostFragment
): void => {
  if (!localId) {
    return;
  }

  updateEntry(localId, (entry) => ({
    ...entry,
    indexedPost,
    postId: String(indexedPost.id)
  }));
  scheduleExpiry(localId, PENDING_PUBLICATION_CONFIRMED_TTL_MS);
};

export const removePendingPublication = (
  localId: string | null | undefined
): void => {
  if (!localId) {
    return;
  }

  clearExpiry(localId);
  pendingPublicationsStore.setState((state) => {
    const entries = state.entries.filter((entry) => entry.localId !== localId);

    return entries.length === state.entries.length ? state : { entries };
  });
};

/** Drop entries whose post the feed list now renders itself. */
export const removePendingPublicationsByPostIds = (
  postIds: ReadonlySet<string>
): void => {
  for (const entry of pendingPublicationsStore.getState().entries) {
    if (entry.postId && postIds.has(entry.postId)) {
      removePendingPublication(entry.localId);
    }
  }
};

const isSameAddress = (left?: string | null, right?: string | null): boolean =>
  Boolean(left && right && left.toLowerCase() === right.toLowerCase());

const isGroupFeed = (feedAddress: string | null): boolean =>
  Boolean(feedAddress) && !isSameAddress(feedAddress, LENS_GLOBAL_FEED);

export const matchesPendingPublicationScope = (
  entry: PendingPublication,
  scope: PendingPublicationScope
): boolean => {
  switch (scope.type) {
    case "comments":
      return (
        entry.kind === "comment" && entry.parentPostId === scope.parentPostId
      );
    case "account":
      if (!isSameAddress(entry.author.address, scope.address)) {
        return false;
      }

      return scope.replies
        ? entry.kind === "comment"
        : entry.kind !== "comment";
    case "group":
      return (
        entry.kind !== "comment" &&
        entry.kind !== "repost" &&
        isSameAddress(entry.feedAddress, scope.feedAddress)
      );
    case "home":
      return entry.kind !== "comment" && !isGroupFeed(entry.feedAddress);
  }
};

/**
 * Entries for a feed, newest first, minus ones the list already shows. A
 * repost card is also skipped while its original is in the list: that row
 * already carries the optimistic "reposted" state, and a second copy at the
 * top would just duplicate it.
 */
export const selectPendingPublicationsForScope = (
  entries: readonly PendingPublication[],
  scope: PendingPublicationScope,
  listedPostIds: ReadonlySet<string>
): PendingPublication[] =>
  entries.filter(
    (entry) =>
      matchesPendingPublicationScope(entry, scope) &&
      !(entry.postId && listedPostIds.has(entry.postId)) &&
      !(
        entry.kind === "repost" &&
        entry.repostOf &&
        listedPostIds.has(String(entry.repostOf.id))
      )
  );

/** Test helper. */
export const resetPendingPublications = (): void => {
  for (const localId of expiryTimers.keys()) {
    clearExpiry(localId);
  }

  pendingPublicationsStore.setState({ entries: [] });
};

export { pendingPublicationsStore, usePendingPublications };
