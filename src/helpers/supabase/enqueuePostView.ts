import { isCrawler } from "@/helpers/isCrawler";
import {
  rememberRecordedPostViews,
  wasPostViewRecordedRecently
} from "@/helpers/postViewDedupe";
import {
  isRecordablePostViewId,
  recordPostViews
} from "@/helpers/supabase/postViewCounts";
import { postViewCountStore } from "@/store/non-persisted/post/usePostViewCountStore";
import { accountStore } from "@/store/persisted/useAccountStore";

/**
 * Views travel together: the first one waits this long for the others. Every
 * pause of two seconds used to send its own request. Leaving the page sends
 * what is waiting.
 */
const FLUSH_WINDOW_MS = 20_000;
/** A fast scroller does not wait that long. */
const FLUSH_BATCH_SIZE = 30;

const pendingIds = new Set<string>();
const inFlightIds = new Set<string>();
const pendingAuthors = new Map<string, string>();
let flushTimer = 0;
let isFlushing = false;
let didBindVisibility = false;

const currentViewer = (): string | null =>
  accountStore.getState().currentAccount?.address ?? null;

const isDocumentVisible = (): boolean =>
  typeof document === "undefined" || document.visibilityState === "visible";

const clearFlushTimer = (): void => {
  if (flushTimer === 0) {
    return;
  }

  window.clearTimeout(flushTimer);
  flushTimer = 0;
};

const takeBatch = (): {
  authors: Record<string, string>;
  postIds: string[];
} => {
  const postIds = [...pendingIds];
  const authors: Record<string, string> = {};

  for (const postId of postIds) {
    pendingIds.delete(postId);
    inFlightIds.add(postId);
    const author = pendingAuthors.get(postId);

    if (author) {
      authors[postId] = author;
      pendingAuthors.delete(postId);
    }
  }

  return { authors, postIds };
};

const restoreBatch = (
  postIds: readonly string[],
  authors: Record<string, string>
): void => {
  for (const postId of postIds) {
    pendingIds.add(postId);

    if (authors[postId]) {
      pendingAuthors.set(postId, authors[postId]);
    }
  }
};

const flushPendingPostViews = async (options?: {
  ignoreVisibility?: boolean;
}): Promise<void> => {
  if (
    isFlushing ||
    pendingIds.size === 0 ||
    (!options?.ignoreVisibility && !isDocumentVisible())
  ) {
    return;
  }

  isFlushing = true;
  // The viewer at send time: a batch never straddles an account switch,
  // because switching reloads the page.
  const viewer = currentViewer();
  const { authors, postIds } = takeBatch();

  try {
    const counts = await recordPostViews(postIds, authors);

    if (counts) {
      rememberRecordedPostViews(viewer, postIds);
    } else {
      restoreBatch(postIds, authors);
    }
  } catch {
    restoreBatch(postIds, authors);
  } finally {
    for (const postId of postIds) {
      inFlightIds.delete(postId);
    }
    isFlushing = false;

    if (pendingIds.size > 0 && isDocumentVisible()) {
      scheduleFlush();
    }
  }
};

const scheduleFlush = (): void => {
  if (!isDocumentVisible()) {
    clearFlushTimer();
    return;
  }

  if (pendingIds.size >= FLUSH_BATCH_SIZE) {
    clearFlushTimer();
    void flushPendingPostViews();
    return;
  }

  if (flushTimer !== 0) {
    return;
  }

  flushTimer = window.setTimeout(() => {
    flushTimer = 0;
    void flushPendingPostViews();
  }, FLUSH_WINDOW_MS);
};

const bindVisibility = (): void => {
  if (didBindVisibility || typeof document === "undefined") {
    return;
  }

  didBindVisibility = true;

  const handleHide = () => {
    clearFlushTimer();
    void flushPendingPostViews({ ignoreVisibility: true });
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      handleHide();
      return;
    }

    if (pendingIds.size > 0) {
      scheduleFlush();
    }
  });
  window.addEventListener("pagehide", handleHide);
};

export const enqueuePostView = (
  postId: string | undefined,
  authorAddress?: string | null
): void => {
  if (
    !postId ||
    // A crawler render is not a view, and the request spends its budget.
    isCrawler() ||
    !isRecordablePostViewId(postId) ||
    wasPostViewRecordedRecently(currentViewer(), postId) ||
    pendingIds.has(postId) ||
    inFlightIds.has(postId)
  ) {
    return;
  }

  bindVisibility();
  pendingIds.add(postId);
  postViewCountStore.getState().ensureMinimumCount(postId, 1);

  if (authorAddress) {
    pendingAuthors.set(postId, authorAddress);
  }

  scheduleFlush();
};
