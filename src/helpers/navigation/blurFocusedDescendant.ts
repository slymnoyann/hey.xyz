/**
 * Blur focus inside a container that is about to become aria-hidden / inert.
 * Chrome warns when a focused descendant is hidden from assistive tech.
 */
export const blurFocusedDescendant = (container: Element | null): void => {
  if (!container) {
    return;
  }

  const focused = document.activeElement;

  if (!(focused instanceof HTMLElement)) {
    return;
  }

  if (!container.contains(focused)) {
    return;
  }

  focused.blur();
};
