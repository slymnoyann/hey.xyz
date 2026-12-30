import { LENS_API_URL } from "@/data/constants";
import { Localstorage } from "@/data/storage";
import parseJwt from "@/helpers/parseJwt";

/**
 * The stored session, for code that runs before the app does.
 *
 * A Lens access token lives ten minutes, so nearly every visit of a member
 * begins with an expired one. The app renewed it with its first request, once
 * it had loaded, and everything a member sees waited for that answer. Here it
 * is asked for while the app is still downloading.
 *
 * Never touches React or Apollo (enforced by check-early-feed-graph).
 */
export interface SessionTokens {
  accessToken: string;
  idToken: string | null;
  refreshToken: string;
}

export interface EarlySession {
  /** Null for a guest. */
  accessToken: string | null;
}

declare global {
  interface Window {
    /** Shared by two chunks, so it lives on `window`, not in module state. */
    __heyEarlyTokenRefresh?: {
      refreshToken: string;
      tokens: Promise<SessionTokens | null>;
    };
  }
}

/** Renewed behind the requests from here on. */
const RENEW_BEFORE_MS = 5 * 60_000;
/** Used until here. The rest covers a request on its way and a slow clock. */
const USABLE_BEFORE_MS = 2 * 60_000;
const TIMEOUT_MS = 8000;

/** Same text as `RefreshDocument` (a test compares them). */
export const REFRESH_MUTATION = `mutation Refresh($request: RefreshRequest!) {
  refresh(request: $request) {
    ... on AuthenticationTokens {
      accessToken
      refreshToken
      idToken
      __typename
    }
    ... on ForbiddenError {
      reason
      __typename
    }
    __typename
  }
}`;

const lifetimeLeftMs = (accessToken: string | null | undefined): number =>
  accessToken ? (parseJwt(accessToken).exp || 0) * 1000 - Date.now() : 0;

export const isAccessTokenUsable = (
  accessToken: string | null | undefined
): boolean => lifetimeLeftMs(accessToken) > USABLE_BEFORE_MS;

export const isAccessTokenDue = (
  accessToken: string | null | undefined
): boolean => lifetimeLeftMs(accessToken) <= RENEW_BEFORE_MS;

/** The same for every token of one sign-in, also after a renewal. */
export const accessTokenOwner = (accessToken: string | null): string | null => {
  if (!accessToken) {
    return null;
  }

  const { act, sub } = parseJwt(accessToken);

  return `${sub}:${act?.sub ?? ""}`;
};

const readStore = (): { state?: Partial<SessionTokens> } | null => {
  try {
    return JSON.parse(localStorage.getItem(Localstorage.AuthStore) ?? "null");
  } catch {
    return null;
  }
};

const renew = async (refreshToken: string): Promise<SessionTokens | null> => {
  const response = await fetch(LENS_API_URL, {
    body: JSON.stringify({
      operationName: "Refresh",
      query: REFRESH_MUTATION,
      variables: { request: { refreshToken } }
    }),
    // Plain text needs no CORS preflight (see lensFetch).
    headers: { "content-type": "text/plain;charset=UTF-8" },
    method: "POST",
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  const tokens = (await response.json())?.data?.refresh as
    | (Partial<SessionTokens> & { __typename?: string })
    | null
    | undefined;

  if (
    tokens?.__typename !== "AuthenticationTokens" ||
    !tokens.accessToken ||
    !tokens.refreshToken
  ) {
    return null;
  }

  const renewed = {
    accessToken: tokens.accessToken,
    idToken: tokens.idToken ?? null,
    refreshToken: tokens.refreshToken
  };
  const store = readStore();

  // Kept at once: the app may start after this, or not at all. Not when the
  // reader has signed out or renewed in another tab meanwhile.
  if (store?.state?.refreshToken === refreshToken) {
    localStorage.setItem(
      Localstorage.AuthStore,
      JSON.stringify({ ...store, state: { ...store.state, ...renewed } })
    );
  }

  return renewed;
};

export const startEarlyTokenRefresh = (): void => {
  const { accessToken, refreshToken } = readStore()?.state ?? {};

  if (
    !accessToken ||
    !refreshToken ||
    window.__heyEarlyTokenRefresh ||
    !isAccessTokenDue(accessToken)
  ) {
    return;
  }

  window.__heyEarlyTokenRefresh = {
    refreshToken,
    tokens: renew(refreshToken).catch(() => null)
  };
};

/** The renewal already sent for this refresh token, if there is one. */
export const findEarlyTokenRefresh = (
  refreshToken: string
): Promise<SessionTokens | null> | null => {
  const early =
    typeof window === "undefined" ? undefined : window.__heyEarlyTokenRefresh;

  return early?.refreshToken === refreshToken ? early.tokens : null;
};

/** Guest, or a token a request may use. Null when the renewal failed. */
export const readEarlySession = async (): Promise<EarlySession | null> => {
  const accessToken = readStore()?.state?.accessToken ?? null;

  if (!accessToken || isAccessTokenUsable(accessToken)) {
    return { accessToken };
  }

  const renewed = await window.__heyEarlyTokenRefresh?.tokens;

  return renewed ? { accessToken: renewed.accessToken } : null;
};
