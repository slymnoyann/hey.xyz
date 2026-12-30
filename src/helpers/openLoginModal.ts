import type { GuestAuthIntent } from "@/helpers/guestAuthIntent";
import { rememberGuestAction } from "@/helpers/guestAuthIntent";
import { authModalStore } from "@/store/non-persisted/modal/useAuthModalStore";

/**
 * Opens the sign-in wall, optionally naming the action the visitor was trying
 * to perform. Without an intent the dialog keeps its generic title; with one it
 * says why it opened and promises the action will be finished after sign-in.
 */
export const openLoginModal = (intent?: GuestAuthIntent): void => {
  if (intent) {
    rememberGuestAction(intent);
  }

  authModalStore.getState().setShowAuthModal(true, "login", intent);
};

export const openSignupModal = (intent?: GuestAuthIntent): void => {
  if (intent) {
    rememberGuestAction(intent);
  }

  authModalStore.getState().setShowAuthModal(true, "signup", intent);
};

/** Clears the recorded action when the visitor leaves the dialog on purpose. */
export { forgetGuestAction } from "@/helpers/guestAuthIntent";
