import { forgetLandingScroll } from "@/helpers/navigationScrollCoordinator";
import { readNavigationType } from "@/helpers/readNavigationType";
import { ScrollStateRepository } from "@/helpers/scroll/ScrollStateRepository";

let hardReloadScrollResetApplied = false;

/**
 * The router reports the first entry of every page load as a back navigation.
 * Only Back and Forward return to a saved place: a reload forgets all of them,
 * a new visit its own.
 */
export const applyHardReloadScrollReset = (): void => {
  const type = readNavigationType();

  if (type === "navigate") {
    forgetLandingScroll(window.location.pathname);
    return;
  }

  if (type !== "reload") {
    return;
  }

  ScrollStateRepository.clear();

  if (typeof history !== "undefined" && "scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  if (typeof window !== "undefined") {
    window.scrollTo(0, 0);
  }
};

export const applyHardReloadScrollResetOnce = (): void => {
  if (hardReloadScrollResetApplied) {
    return;
  }

  hardReloadScrollResetApplied = true;
  applyHardReloadScrollReset();
};
