/**
 * The API answers the server drew this document from
 * (heySvSeedResponses in public/og/serverViewPage.inc.php). The queries are the
 * app's own, asked as a guest, so React can start from them.
 */
interface ServerResponse {
  /** `data` of the answer. */
  d: Record<string, unknown>;
  /** Operation name. */
  o: string;
  /** The `request` variable. */
  r: Record<string, unknown>;
}

interface ServerResponses {
  at: number;
  q: ServerResponse[];
}

/** Longest life of a stored guest document; older answers are not painted. */
const MAX_PAINT_AGE_MS = 60 * 60_000;
/** Within this the answer also stands in for the page's own first request. */
const MAX_NETWORK_AGE_MS = 60_000;

const read = (maxAgeMs: number): ServerResponse[] => {
  if (typeof window === "undefined") {
    return [];
  }

  const seeded = (
    window as Window & { __HEY_SV_SEED__?: { r?: ServerResponses } }
  ).__HEY_SV_SEED__?.r;

  return seeded &&
    Array.isArray(seeded.q) &&
    Math.abs(Date.now() - seeded.at) < maxAgeMs
    ? seeded.q
    : [];
};

export const readServerResponses = (): ServerResponse[] =>
  read(MAX_PAINT_AGE_MS);

/** Key order differs between PHP and the app; the content must not. */
const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, inner) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(
          Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1))
        )
      : inner
  );

/** Each answer is used once: a refetch must reach the network. */
export const takeServerResponse = (
  operationName: string,
  request: unknown
): Record<string, unknown> | null => {
  const responses = read(MAX_NETWORK_AGE_MS);

  if (responses.length === 0 || !request) {
    return null;
  }

  const wanted = stable(request);
  const index = responses.findIndex(
    ({ o, r }) => o === operationName && stable(r) === wanted
  );

  return index < 0 ? null : responses.splice(index, 1)[0].d;
};
