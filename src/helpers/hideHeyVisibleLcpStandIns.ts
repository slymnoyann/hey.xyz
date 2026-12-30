const VISIBLE_LCP_STAND_IN_SELECTOR =
  "[data-hey-content-image], [data-hey-watch-video], [data-hey-cover-image]";

/** Hide SSR LCP stand-ins in the same frame as React replacement media. */
export const hideHeyVisibleLcpStandIns = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  const shell = document.getElementById("_hey_");

  if (!shell) {
    return;
  }

  for (const node of shell.querySelectorAll(VISIBLE_LCP_STAND_IN_SELECTOR)) {
    const element = node as HTMLElement;
    element.hidden = true;
    element.style.setProperty("display", "none", "important");
  }
};
