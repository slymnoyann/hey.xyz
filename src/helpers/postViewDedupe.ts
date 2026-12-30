/**
 * Which post views this tab has already recorded, per viewer.
 *
 * A view is one person seeing a post, so the key is the viewer plus the post:
 * switching to another account (or signing in from a guest session) is a new
 * viewer and their views count. The same viewer seeing the post again after
 * `REVIEW_WINDOW_MS` is a fresh visit and counts again; scrolling back and
 * forth within that window does not.
 */
const STORAGE_KEY = "hey:recorded-post-views:v3";
const LEGACY_STORAGE_KEYS = ["hey:seen-posts", "hey:seen-posts:v2"];
export const REVIEW_WINDOW_MS = 30 * 60_000;
const MAX_TRACKED = 2000;

const GUEST_VIEWER = "guest";

let recordedAt: Map<string, number> | null = null;

const storage = (): Storage | null => {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
};

const load = (): Map<string, number> => {
  if (recordedAt) {
    return recordedAt;
  }

  recordedAt = new Map();
  const store = storage();

  if (!store) {
    return recordedAt;
  }

  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      store.removeItem(key);
    }

    const parsed = JSON.parse(store.getItem(STORAGE_KEY) ?? "[]");

    if (Array.isArray(parsed)) {
      for (const entry of parsed) {
        if (
          Array.isArray(entry) &&
          typeof entry[0] === "string" &&
          typeof entry[1] === "number"
        ) {
          recordedAt.set(entry[0], entry[1]);
        }
      }
    }
  } catch {
    // A corrupt entry only means a few views may be counted again.
  }

  return recordedAt;
};

const persist = (map: Map<string, number>): void => {
  const store = storage();

  if (!store) {
    return;
  }

  const entries = [...map.entries()];
  const trimmed =
    entries.length > MAX_TRACKED
      ? entries.slice(entries.length - MAX_TRACKED)
      : entries;

  try {
    store.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage full or unavailable: dedupe stays in memory for this page.
  }
};

const keyFor = (viewer: string | null | undefined, postId: string): string =>
  `${viewer?.toLowerCase() || GUEST_VIEWER}|${postId}`;

export const wasPostViewRecordedRecently = (
  viewer: string | null | undefined,
  postId: string,
  now = Date.now()
): boolean => {
  const at = load().get(keyFor(viewer, postId));

  return at !== undefined && now - at < REVIEW_WINDOW_MS;
};

export const rememberRecordedPostViews = (
  viewer: string | null | undefined,
  postIds: readonly string[],
  now = Date.now()
): void => {
  if (postIds.length === 0) {
    return;
  }

  const map = load();

  for (const postId of postIds) {
    const key = keyFor(viewer, postId);
    // Re-insert so the newest entries survive trimming.
    map.delete(key);
    map.set(key, now);
  }

  persist(map);
};

/** Tests only. */
export const resetPostViewDedupeForTests = (): void => {
  recordedAt = null;
};
