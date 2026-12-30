import { ApolloLink, fromPromise, toPromise } from "@apollo/client";
import { isAccessTokenUsable } from "@/helpers/earlySession";
import { endHeySession } from "@/helpers/endHeySession";
import { shouldEndHeySession } from "@/helpers/sessionAuthError";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import { refreshTokens, renewDueToken } from "./tokenManager";

const endSessionIfRefused = (error: unknown): void => {
  if (shouldEndHeySession(error)) {
    endHeySession({ reloadTabs: false });
  }
};

const authLink = new ApolloLink((operation, forward) => {
  const { accessToken, refreshToken } = hydrateAuthTokens();

  if (!accessToken || !refreshToken) {
    return forward(operation);
  }

  if (isAccessTokenUsable(accessToken)) {
    renewDueToken(accessToken, refreshToken).catch(endSessionIfRefused);
    operation.setContext({
      headers: { "X-Access-Token": accessToken }
    });

    return forward(operation);
  }

  return fromPromise(
    refreshTokens(refreshToken)
      .then((newAccessToken) => {
        operation.setContext({
          headers: { "X-Access-Token": newAccessToken }
        });
        return toPromise(forward(operation));
      })
      .catch((error) => {
        endSessionIfRefused(error);
        throw error;
      })
  );
});

export default authLink;
