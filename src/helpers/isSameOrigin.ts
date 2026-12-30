interface OriginLike {
  isSameOrigin: (other: OriginLike) => boolean;
}

interface OriginConstructor {
  from: (value: unknown) => OriginLike;
}

const getOriginApi = (): OriginConstructor | null => {
  const candidate = (globalThis as { Origin?: OriginConstructor }).Origin;

  return candidate && typeof candidate.from === "function" ? candidate : null;
};

const extractOrigin = (
  originApi: OriginConstructor,
  candidate: unknown
): OriginLike => {
  try {
    return originApi.from(candidate);
  } catch (error) {
    // Synthetic `new MessageEvent("message", { origin })` objects in tests lack
    // an internal browser origin; fall back to parsing `candidate.origin`.
    if (
      typeof MessageEvent !== "undefined" &&
      candidate instanceof MessageEvent
    ) {
      return originApi.from(candidate.origin);
    }

    throw error;
  }
};

const extractUrlString = (candidate: unknown): string => {
  if (typeof candidate === "string") {
    return candidate;
  }

  if (
    typeof MessageEvent !== "undefined" &&
    candidate instanceof MessageEvent
  ) {
    return candidate.origin;
  }

  if (candidate instanceof URL) {
    return candidate.href;
  }

  if (candidate === globalThis) {
    return globalThis.location?.href ?? "";
  }

  if (
    candidate !== null &&
    typeof candidate === "object" &&
    "href" in candidate &&
    typeof (candidate as { href?: unknown }).href === "string"
  ) {
    return (candidate as { href: string }).href;
  }

  return "";
};

/**
 * Checks whether `candidate` (a URL string, `URL`, `MessageEvent`, or link
 * element) has the exact same `(scheme, host, port)` origin as `reference`
 * (defaults to the current `globalThis` context).
 *
 * Uses the standard `Origin` API when available, and falls back to `new URL()`
 * while explicitly rejecting opaque `"null"` origins so two unrelated sandboxed
 * or `data:` contexts never compare equal.
 */
export const isSameOrigin = (
  candidate: unknown,
  reference: unknown = globalThis
): boolean => {
  try {
    const originApi = getOriginApi();

    if (originApi) {
      return extractOrigin(originApi, candidate).isSameOrigin(
        extractOrigin(originApi, reference)
      );
    }

    const candidateUrl = new URL(extractUrlString(candidate));
    const referenceUrl = new URL(extractUrlString(reference));

    return (
      candidateUrl.origin !== "null" &&
      referenceUrl.origin !== "null" &&
      candidateUrl.origin === referenceUrl.origin
    );
  } catch {
    return false;
  }
};
