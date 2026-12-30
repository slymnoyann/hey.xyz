/**
 * `document.visibilityState` during a server render, under the same contract
 * as media queries and storage: the server renders for a tab being viewed
 * ("visible") and records that it asked; a page opened in a background tab
 * fails the guard and renders on the client as today. During hydration the
 * recorded answer is returned, which the guard has proven equal.
 */
let recorded: { read: boolean } | null = null;

export const beginServerVisibilityRecording = (): void => {
  recorded = { read: false };
};

/** True when the render read visibility, so the guard must check it. */
export const endServerVisibilityRecording = (): boolean => {
  const read = recorded?.read ?? false;
  recorded = null;

  return read;
};

declare global {
  interface Window {
    /** Set on an SSR page whose markup assumed a visible tab. */
    __HEY_SSR_ASSUMED_VISIBLE__?: boolean;
  }
}

export const readServerVisibility = (): DocumentVisibilityState => {
  if (recorded) {
    recorded.read = true;
    return "visible";
  }

  if (typeof document !== "undefined") {
    return window.__HEY_SSR_ASSUMED_VISIBLE__
      ? "visible"
      : document.visibilityState;
  }

  throw new Error(
    "serverVisibility: visibility read on the server outside a recorded render"
  );
};
