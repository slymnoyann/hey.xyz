/**
 * True while the server's copy of the page is still in front of React's
 * (`#_hey_sv`). What React draws then must have the same boxes as that copy.
 */
export const isServerViewOnScreen = (): boolean =>
  typeof document !== "undefined" &&
  document.getElementById("_hey_sv") !== null;

/** Settles once React's page is the one on screen (serverViewHandoff.js). */
export const whenServerViewGone = (): Promise<void> =>
  isServerViewOnScreen()
    ? new Promise((resolve) => {
        window.addEventListener("hey:takeover", () => resolve(), {
          once: true
        });
      })
    : Promise.resolve();
