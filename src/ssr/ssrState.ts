import type { NormalizedCacheObject } from "@apollo/client";

/**
 * What a server-rendered page hands the client. Present on `window` only when
 * the inline guard has checked every recorded assumption against this browser
 * and they all held; otherwise the page renders on the client as before.
 */
export interface HeySsrState {
  apolloState: NormalizedCacheObject;
  /** Lazy components the server rendered; loaded before hydration. */
  lazyIds?: string[];
}

declare global {
  interface Window {
    __HEY_SSR_STATE__?: HeySsrState;
  }
}
