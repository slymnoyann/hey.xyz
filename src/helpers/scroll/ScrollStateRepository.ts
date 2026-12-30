/**
 * Saved scroll positions in sessionStorage. `layout` holds one offset per
 * history entry, `feed-anchor` one post anchor per feed list.
 */
type ScrollStateNamespace = "feed-anchor" | "layout";

const NAMESPACES: Record<
  ScrollStateNamespace,
  { maxKeys: number; prefix: string }
> = {
  "feed-anchor": { maxKeys: 20, prefix: "hey:feed-anchor:" },
  layout: { maxKeys: 50, prefix: "hey:scroll:" }
};

/** Start mark of a back navigation (navScrollMetrics). */
export const BACK_NAV_START_KEY = "hey:nav-back-start";

const FEED_ANCHOR_TTL_MS = 30 * 60 * 1000;

export const isFeedAnchorExpired = (capturedAt?: number): boolean =>
  Boolean(capturedAt) && Date.now() - Number(capturedAt) > FEED_ANCHOR_TTL_MS;

/** Storage can be missing or blocked: scroll memory is then simply off. */
const withStorage = <Result>(
  fallback: Result,
  run: (store: Storage) => Result
): Result => {
  try {
    return typeof sessionStorage === "undefined"
      ? fallback
      : run(sessionStorage);
  } catch {
    return fallback;
  }
};

const storedKeys = (store: Storage, prefix: string): string[] =>
  Array.from({ length: store.length }, (_, index) => store.key(index)).filter(
    (key): key is string => Boolean(key?.startsWith(prefix))
  );

const readCapturedAt = (raw: string | null): number => {
  try {
    const capturedAt = Number(JSON.parse(raw ?? "null")?.capturedAt);

    return Number.isFinite(capturedAt) ? capturedAt : 0;
  } catch {
    return 0;
  }
};

/** Drops the oldest entries over the limit, never the one just written. */
const prune = (
  store: Storage,
  namespace: ScrollStateNamespace,
  keepKey: string
): void => {
  const { maxKeys, prefix } = NAMESPACES[namespace];
  const keys = storedKeys(store, prefix);
  const excess = keys.length - maxKeys;

  if (excess <= 0) {
    return;
  }

  const oldestFirst = keys
    .filter((key) => key !== keepKey)
    .map((key) => ({ capturedAt: readCapturedAt(store.getItem(key)), key }))
    .sort((left, right) => left.capturedAt - right.capturedAt);

  for (const { key } of oldestFirst.slice(0, excess)) {
    store.removeItem(key);
  }
};

export const ScrollStateRepository = {
  clear(): void {
    withStorage(undefined, (store) => {
      store.removeItem(BACK_NAV_START_KEY);

      for (const { prefix } of Object.values(NAMESPACES)) {
        for (const key of storedKeys(store, prefix)) {
          store.removeItem(key);
        }
      }
    });
  },

  /** Keys stored under `namespace`, without their prefix. */
  listKeys(namespace: ScrollStateNamespace): string[] {
    const { prefix } = NAMESPACES[namespace];

    return withStorage<string[]>([], (store) =>
      storedKeys(store, prefix).map((key) => key.slice(prefix.length))
    );
  },

  read(namespace: ScrollStateNamespace, key: string): string | null {
    return withStorage<string | null>(null, (store) =>
      store.getItem(`${NAMESPACES[namespace].prefix}${key}`)
    );
  },

  remove(namespace: ScrollStateNamespace, key: string): void {
    withStorage(undefined, (store) =>
      store.removeItem(`${NAMESPACES[namespace].prefix}${key}`)
    );
  },

  write(namespace: ScrollStateNamespace, key: string, value: string): void {
    withStorage(undefined, (store) => {
      const storageKey = `${NAMESPACES[namespace].prefix}${key}`;
      store.setItem(storageKey, value);
      prune(store, namespace, storageKey);
    });
  }
};
