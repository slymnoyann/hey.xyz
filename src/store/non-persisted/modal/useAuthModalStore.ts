import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import type { GuestAuthIntent } from "@/helpers/guestAuthIntent";
import { createTrackedStore } from "@/store/createTrackedStore";

type AuthModalType = "login" | "signup";

interface State {
  showAuthModal: boolean;
  authModalType: AuthModalType;
  /**
   * What the visitor was doing when the wall appeared. Cleared on close, so the
   * next plain "Log in" click cannot inherit the previous action's wording.
   */
  guestIntent: GuestAuthIntent | null;
  setShowAuthModal: (
    showAuthModal: boolean,
    authModalType?: AuthModalType,
    guestIntent?: GuestAuthIntent
  ) => void;
}

const { store: authModalStore, useStore: useAuthModalStore } =
  createTrackedStore<State>((set) => ({
    authModalType: "login",
    guestIntent: null,
    setShowAuthModal: (showAuthModal, authModalType, guestIntent) => {
      if (showAuthModal) {
        void preloadWeb3Provider();
      }

      set((state) => ({
        authModalType:
          authModalType ?? (showAuthModal ? "login" : state.authModalType),
        guestIntent: showAuthModal ? (guestIntent ?? null) : null,
        showAuthModal
      }));
    },
    showAuthModal: false
  }));

export { authModalStore, useAuthModalStore };
