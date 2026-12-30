import { scheduleIdle } from "@/helpers/scheduleIdle";
import { createMenuLoader } from "@/hooks/useLazyMenu";
import type { PostMenuProps } from "./PostMenuDropdown";

let postMenuItemsPromise: Promise<typeof import("./PostMenuItems")> | null =
  null;

/** Fetches the menu items chunk once; every menu and every hint shares it. */
export const preloadPostMenuItems = () => {
  postMenuItemsPromise ??= import("./PostMenuItems");
  return postMenuItemsPromise;
};

export const postMenuLoader = createMenuLoader<PostMenuProps>(
  () => import("./PostMenuDropdown")
);

let isIdlePreloadScheduled = false;

/**
 * After the page settles the items are fetched anyway, so the first open does
 * not wait for them: the menu opens with its items exactly as before, the
 * download just no longer sits in front of the first paint.
 */
export const scheduleIdlePreload = () => {
  if (isIdlePreloadScheduled) {
    return;
  }

  isIdlePreloadScheduled = true;
  scheduleIdle(
    () => {
      void preloadPostMenuItems();
      void postMenuLoader.preload().catch(() => undefined);
    },
    { delayMs: 4000, timeoutMs: 8000 }
  );
};
