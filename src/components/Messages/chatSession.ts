import { getFreshLensAccessToken, refreshTokens } from "@/helpers/tokenManager";
import { accountStore } from "@/store/persisted/useAccountStore";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import { createChatClient, normalizeChatAddress } from "./chatClient";

export const getActiveChatAccount = (): null | string => {
  const address = accountStore.getState().currentAccount?.address;

  return address ? normalizeChatAddress(address) : null;
};

/**
 * The account whose inbox session cookie this browser holds. An address, not
 * a credential: it only lets a reload skip the `login` round trip.
 */
const SESSION_HINT_KEY = "hey.chat.session";

const readSessionHint = (): null | string => {
  try {
    return localStorage.getItem(SESSION_HINT_KEY);
  } catch {
    return null;
  }
};

const writeSessionHint = (account: null | string) => {
  try {
    if (account) {
      localStorage.setItem(SESSION_HINT_KEY, account);
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Private mode: every page opens its own session, as before.
  }
};

/** The DM inbox client for the signed-in Hey account. */
export const chatClient = createChatClient({
  fetch: (input, init) => fetch(input, init),
  getAccessToken: getFreshLensAccessToken,
  getActiveAccount: getActiveChatAccount,
  refreshAccessToken: async () => {
    const { refreshToken } = hydrateAuthTokens();

    if (!refreshToken) {
      return null;
    }

    try {
      return await refreshTokens(refreshToken);
    } catch {
      return null;
    }
  },
  sessionHint: {
    clear: () => writeSessionHint(null),
    read: readSessionHint,
    write: writeSessionHint
  }
});
