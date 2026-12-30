/**
 * Carries "the reader just signed out" across the reload that logout performs.
 *
 * The toast used to be shown before `location.reload()`, so it vanished with
 * the document, and the sign-in dialog opened on the fresh page instead. The
 * flag lets the booted app greet the reader with the confirmation they earned
 * and keep the dialog closed.
 */
const LOGGED_OUT_NOTICE_KEY = "hey:logged-out-notice";

export const markLoggedOutNotice = (): void => {
  try {
    sessionStorage.setItem(LOGGED_OUT_NOTICE_KEY, "1");
  } catch {
    //
  }
};

/** Returns true once, then clears the flag. */
export const consumeLoggedOutNotice = (): boolean => {
  try {
    const value = sessionStorage.getItem(LOGGED_OUT_NOTICE_KEY);

    if (!value) {
      return false;
    }

    sessionStorage.removeItem(LOGGED_OUT_NOTICE_KEY);

    return true;
  } catch {
    return false;
  }
};
