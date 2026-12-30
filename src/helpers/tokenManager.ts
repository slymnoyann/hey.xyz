import {
  findEarlyTokenRefresh,
  isAccessTokenDue,
  isAccessTokenUsable
} from "@/helpers/earlySession";
import apolloClient from "@/indexer/apollo/client";
import { RefreshDocument, type RefreshMutation } from "@/indexer/generated";
import {
  hydrateAuthTokens,
  signIn,
  signOut
} from "@/store/persisted/useAuthStore";

let refreshPromise: Promise<string> | null = null;
const MAX_RETRIES = 5;

const executeTokenRefresh = async (refreshToken: string): Promise<string> => {
  try {
    // Usually sent before the app had loaded (earlySession).
    const early = await findEarlyTokenRefresh(refreshToken);

    if (early) {
      signIn(early);
      return early.accessToken;
    }

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const { data } = await apolloClient.mutate<RefreshMutation>({
        mutation: RefreshDocument,
        variables: { request: { refreshToken } }
      });

      const refreshResult = data?.refresh;

      if (!refreshResult) {
        throw new Error("No response from refresh");
      }

      if (refreshResult.__typename === "AuthenticationTokens") {
        const {
          accessToken: newAccessToken,
          idToken: newIdToken,
          refreshToken: newRefreshToken
        } = refreshResult;

        if (!newAccessToken || !newRefreshToken) {
          throw new Error("Missing tokens in refresh response");
        }

        signIn({
          accessToken: newAccessToken,
          idToken: newIdToken ?? null,
          refreshToken: newRefreshToken
        });

        return newAccessToken;
      }

      if (refreshResult.__typename === "ForbiddenError") {
        signOut();
        throw new Error("Refresh token is invalid or expired");
      }

      if (attempt < MAX_RETRIES - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, 2 ** attempt * 1000)
        );
      }
    }

    throw new Error("Unknown error during token refresh");
  } finally {
    refreshPromise = null;
  }
};

export const refreshTokens = (refreshToken: string): Promise<string> => {
  if (!refreshPromise) {
    refreshPromise = executeTokenRefresh(refreshToken);
  }

  return refreshPromise;
};

/**
 * Renews a token that is about to run out, behind the requests that still use
 * it. They used to wait: half a second on a phone, on the first tap of every
 * five minutes.
 */
export const renewDueToken = async (
  accessToken: string,
  refreshToken: string
): Promise<void> => {
  if (isAccessTokenDue(accessToken)) {
    await refreshTokens(refreshToken);
  }
};

/**
 * The Lens access token for calls made outside Apollo (Supabase edge
 * functions). Apollo's auth link refreshes an expiring token on its own; a
 * direct `fetch` read the stored one as-is, so a session left open past the
 * token's lifetime sent an expired token and got a 401 — about one in ten
 * `daily-hp-claim` calls and most `muted-words` 401s. Returns null when there
 * is no session or the refresh failed; callers then skip the request.
 */
export const getFreshLensAccessToken = async (): Promise<string | null> => {
  const { accessToken, refreshToken } = hydrateAuthTokens();

  if (accessToken && isAccessTokenUsable(accessToken)) {
    if (refreshToken) {
      renewDueToken(accessToken, refreshToken).catch(() => undefined);
    }

    return accessToken;
  }

  if (!refreshToken) {
    return null;
  }

  try {
    return await refreshTokens(refreshToken);
  } catch {
    return null;
  }
};
