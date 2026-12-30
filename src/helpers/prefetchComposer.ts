/**
 * Marks a control that opens the composer. `useLinkIntentPrefetch` watches for
 * pointer / focus intent on it and starts downloading the composer chunk
 * (~240KB gz) before the click, so the modal opens without a download wait.
 * Only set it for signed-in viewers: visitors get the sign-up prompt instead.
 */
export const COMPOSER_PREFETCH_SELECTOR = "[data-prefetch-composer]";

let isPrefetching = false;

export const prefetchComposer = (): void => {
  if (isPrefetching) {
    return;
  }

  isPrefetching = true;

  // Same specifier NewPostModalHost lazy-loads, so the later import() resolves
  // from the module cache instead of the network.
  void import("@/components/Composer/ModalComposer").catch(() => {
    // Offline or a deploy swap: let the next intent try again.
    isPrefetching = false;
  });
};
