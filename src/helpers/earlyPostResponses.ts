import { accessTokenOwner, type EarlySession } from "@/helpers/earlySession";

export type EarlyPostOperation =
  | "Post"
  | "PostReferences"
  | "PostsHighlightsFeedLite";

interface EarlyPostResponse {
  accessToken: string | null;
  response: Promise<unknown>;
  startedAt: number;
}

/** An answer older than this is not worth painting. */
const MAX_AGE_MS = 60_000;

declare global {
  interface Window {
    /** Shared by two chunks, so it lives on `window`, not in module state. */
    __heyEarlyPostResponses?: Record<string, EarlyPostResponse>;
    /** Settles once the post page's early requests are out, or never will be. */
    __heyEarlyPostStart?: Promise<unknown>;
  }
}

const buildKey = (operationName: string, request: object): string => {
  const entries = Object.entries(request).filter(
    ([, value]) => value !== undefined
  );
  entries.sort(([a], [b]) => (a < b ? -1 : 1));

  return `${operationName}:${JSON.stringify(entries)}`;
};

export const putEarlyPostResponse = (
  operationName: EarlyPostOperation,
  request: object,
  session: EarlySession,
  response: Promise<unknown>
): void => {
  window.__heyEarlyPostResponses ??= {};
  window.__heyEarlyPostResponses[buildKey(operationName, request)] = {
    accessToken: session.accessToken,
    response,
    startedAt: Date.now()
  };
};

const EARLY_START_OPERATIONS = new Set(["Post", "PostReferences"]);

/**
 * The start of the early requests, while it is still to come: their code or a
 * renewed token is on its way. Asked in that gap, the app sent its own copy of
 * the largest query it has.
 */
export const readEarlyPostStart = (
  operationName: string
): Promise<unknown> | null => {
  const start =
    typeof window === "undefined" ? undefined : window.__heyEarlyPostStart;

  if (!start || !EARLY_START_OPERATIONS.has(operationName)) {
    return null;
  }

  // One wait is enough: afterwards an answer is there or it is not.
  void start.finally(() => {
    window.__heyEarlyPostStart = undefined;
  });

  return start;
};

/** Each answer is used once: a refetch must reach the network. */
export const takeEarlyPostResponse = (
  operationName: string,
  request: unknown,
  accessToken: string | null
): Promise<unknown> | null => {
  const responses =
    typeof window === "undefined" ? undefined : window.__heyEarlyPostResponses;

  if (!responses || !request || typeof request !== "object") {
    return null;
  }

  const key = buildKey(operationName, request);
  const entry = responses[key];

  if (!entry) {
    return null;
  }

  delete responses[key];

  // Not the token itself: it may have been renewed in between.
  return accessTokenOwner(entry.accessToken) ===
    accessTokenOwner(accessToken) && Date.now() - entry.startedAt < MAX_AGE_MS
    ? entry.response
    : null;
};
