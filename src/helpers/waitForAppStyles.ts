const MAX_WAIT_MS = 8000;

/**
 * Resolves once the deferred app stylesheet applies. The boot script
 * (`public/boot-activate-css.js`) loads it as `media="print"`, so fast route
 * code could lay the feed out unstyled and snap into place afterwards (layout
 * shift 1.0). A failed or stuck stylesheet must not block the app for good.
 */
export const waitForAppStyles = (): Promise<void> => {
  const pending = [
    ...document.querySelectorAll<HTMLLinkElement>(
      'link[rel="stylesheet"][data-hey-defer-css]'
    )
  ].filter((link) => !link.sheet);

  if (pending.length === 0) {
    return Promise.resolve();
  }

  const loaded = Promise.all(
    pending.map(
      (link) =>
        new Promise<void>((resolve) => {
          link.addEventListener("load", () => resolve(), { once: true });
          link.addEventListener("error", () => resolve(), { once: true });
        })
    )
  );
  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, MAX_WAIT_MS);
  });

  return Promise.race([loaded.then(() => undefined), timeout]);
};
