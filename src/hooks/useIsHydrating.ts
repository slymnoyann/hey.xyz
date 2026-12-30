import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getClientSnapshot = () => false;
const getServerSnapshot = () => true;

/**
 * True while this component renders on the server or hydrates server markup;
 * false in every client-only render (React never calls `getServerSnapshot`
 * for `createRoot`). Values that only the browser knows — "is this image
 * already cached", "did it fail to decode" — must use the server's answer
 * while this is true, or the first client frame differs from the server's and
 * React discards the server markup. After hydration React re-renders with
 * `false`, and the component catches up exactly as a cold client render would.
 */
export const useIsHydrating = (): boolean =>
  useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
