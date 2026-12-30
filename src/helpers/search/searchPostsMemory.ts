/**
 * First page of post search results, kept across reloads.
 *
 * Lens full-text search on a common word takes 17–37s and has no server-side
 * cache, so searching "bitcoin" again after a reload or a new visit used to
 * mean the same long wait. The first page of each recent search is kept here
 * for a while and written back into the Apollo cache before the Posts tab
 * reads it, so a repeat search paints at once. Pull-to-refresh (re-tapping
 * the tab) still fetches fresh results.
 *
 * Scoped to the signed-in account (results carry viewer state) and cleared
 * when the session ends.
 */

const STORAGE_KEY = "hey:search-posts:v1";
const MAX_AGE_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 6;
/** One page of ten lite posts is ~20–60 KB; skip anything unusually large. */
const MAX_ENTRY_CHARS = 200_000;

interface SearchPostsMemoryEntry {
  account: string;
  data: unknown;
  query: string;
  savedAt: number;
}

const readEntries = (): SearchPostsMemoryEntry[] => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];

    return Array.isArray(parsed) ? (parsed as SearchPostsMemoryEntry[]) : [];
  } catch {
    return [];
  }
};

const writeEntries = (entries: SearchPostsMemoryEntry[]): void => {
  try {
    if (entries.length) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Quota or private mode: drop the memory rather than fail the search.
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
};

const normalizeKey = (value: string): string => value.trim().toLowerCase();

export const readSearchPostsMemory = (
  account: string,
  query: string,
  now = Date.now()
): unknown | null => {
  const accountKey = normalizeKey(account);
  const queryKey = normalizeKey(query);

  if (!accountKey || !queryKey) {
    return null;
  }

  const entry = readEntries().find(
    (item) => item.account === accountKey && item.query === queryKey
  );

  if (!entry || now - entry.savedAt > MAX_AGE_MS) {
    return null;
  }

  return entry.data ?? null;
};

export const rememberSearchPosts = (
  account: string,
  query: string,
  data: unknown,
  now = Date.now()
): void => {
  const accountKey = normalizeKey(account);
  const queryKey = normalizeKey(query);

  if (!accountKey || !queryKey || !data) {
    return;
  }

  let serializedLength = 0;

  try {
    serializedLength = JSON.stringify(data).length;
  } catch {
    return;
  }

  if (serializedLength > MAX_ENTRY_CHARS) {
    return;
  }

  const kept = readEntries().filter(
    (item) =>
      now - item.savedAt <= MAX_AGE_MS &&
      !(item.account === accountKey && item.query === queryKey)
  );

  writeEntries(
    [
      { account: accountKey, data, query: queryKey, savedAt: now },
      ...kept
    ].slice(0, MAX_ENTRIES)
  );
};

export const clearSearchPostsMemory = (): void => {
  writeEntries([]);
};
