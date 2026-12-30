import { Localstorage } from "@/data/storage";
import clearLocalStorage from "@/helpers/clearLocalStorage";
import { syncHeyBootCookies } from "@/helpers/heyBootCookies";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface Tokens {
  accessToken: null | string;
  idToken: null | string;
  refreshToken: null | string;
}

interface State {
  accessToken: Tokens["accessToken"];
  hydrateAuthTokens: () => Tokens;
  idToken: Tokens["idToken"];
  refreshToken: Tokens["refreshToken"];
  signIn: (tokens: {
    accessToken: string;
    idToken?: string | null;
    refreshToken: string;
  }) => void;
  signOut: () => void;
}

const emptyTokens = (): Tokens => ({
  accessToken: null,
  idToken: null,
  refreshToken: null
});

/** Sync read — zustand persist may still be rehydrating on cold boot. */
const readStoredAuthTokens = (): Tokens => {
  if (typeof window === "undefined") {
    return emptyTokens();
  }

  try {
    const raw = window.localStorage.getItem(Localstorage.AuthStore);

    if (!raw) {
      return emptyTokens();
    }

    const parsed = JSON.parse(raw) as { state?: Partial<Tokens> };
    const accessToken =
      typeof parsed.state?.accessToken === "string"
        ? parsed.state.accessToken
        : null;
    const idToken =
      typeof parsed.state?.idToken === "string" ? parsed.state.idToken : null;
    const refreshToken =
      typeof parsed.state?.refreshToken === "string"
        ? parsed.state.refreshToken
        : null;

    return { accessToken, idToken, refreshToken };
  } catch {
    return emptyTokens();
  }
};

const { store, useStore: useAuthStore } = createPersistedTrackedStore<State>(
  (set, get) => ({
    accessToken: null,
    hydrateAuthTokens: () => {
      const { accessToken, idToken, refreshToken } = get();

      if (accessToken) {
        return { accessToken, idToken, refreshToken };
      }

      return readStoredAuthTokens();
    },
    idToken: null,
    refreshToken: null,
    signIn: ({ accessToken, idToken = null, refreshToken }) => {
      set({ accessToken, idToken, refreshToken });
      syncHeyBootCookies({ hasSession: true });
    },
    signOut: async () => {
      // End the DM inbox session too. Sent before any await: callers reload
      // right after signOut(), and `keepalive` lets the request outlive it.
      // The bridge answers at once when this browser never opened a session.
      if (typeof fetch === "function") {
        void fetch("/api/chat/logout", {
          body: "{}",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          method: "POST"
        }).catch(() => undefined);
      }

      // The inbox session ends above; a reload must not assume it still exists.
      try {
        localStorage.removeItem("hey.chat.session");
      } catch {
        //
      }

      try {
        const { unregisterWebPushOnSignOut } = await import(
          "@/helpers/push/webPushController"
        );
        await unregisterWebPushOnSignOut();
      } catch {
        //
      }

      set({ accessToken: null, idToken: null, refreshToken: null });
      clearLocalStorage();
      syncHeyBootCookies({ hasSession: false });
    }
  }),
  { name: Localstorage.AuthStore }
);

export { useAuthStore };
export const signIn = (tokens: {
  accessToken: string;
  idToken?: string | null;
  refreshToken: string;
}) => store.getState().signIn(tokens);
export const signOut = () => store.getState().signOut();
export const hydrateAuthTokens = () => store.getState().hydrateAuthTokens();
