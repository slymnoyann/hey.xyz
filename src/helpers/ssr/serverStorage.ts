/**
 * localStorage reads during render, under the same contract as media queries
 * (`serverMediaQueries.ts`).
 *
 * A server render cannot see the visitor's storage, so it renders for a first
 * visit: every key read while rendering is answered "absent" and recorded.
 * The record travels in the HTML, and the server markup may paint only when
 * each recorded key really is absent in this browser — otherwise the page
 * renders on the client exactly as today. During hydration the recorded answer
 * is returned, which the guard has proven equal to the real one; a client
 * render without server markup reads storage directly, as before.
 */

let recordedKeys: Set<string> | null = null;

export const beginServerStorageRecording = (): void => {
  recordedKeys = new Set();
};

/** True only while `renderPage` is rendering. */
export const isServerRenderInProgress = (): boolean => recordedKeys !== null;

export const endServerStorageRecording = (): string[] => {
  const keys = [...(recordedKeys ?? [])].sort();
  recordedKeys = null;

  return keys;
};

declare global {
  interface Window {
    /** Keys the server rendered as absent, present only on an SSR page. */
    __HEY_SSR_ABSENT_STORAGE__?: string[];
  }
}

/**
 * `localStorage.getItem` for values that shape the first render. Use it only
 * where the value decides markup; reads in effects and handlers stay direct.
 */
export const readStorageForRender = (key: string): string | null => {
  if (recordedKeys) {
    recordedKeys.add(key);
    return null;
  }

  if (typeof window === "undefined") {
    throw new Error(
      `serverStorage: "${key}" was read on the server outside a recorded render`
    );
  }

  if (window.__HEY_SSR_ABSENT_STORAGE__?.includes(key)) {
    // Hydrating server markup: the guard verified this key is absent.
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
