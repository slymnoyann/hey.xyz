import { type ComponentType, useCallback, useState } from "react";

export interface LazyMenuProps {
  /** Opens the menu once, right after it replaces the plain button. */
  autoOpen?: boolean;
}

/**
 * Menu components pull in Headless UI and Floating UI (~30 KB gzip), and every
 * post card has several. Cards render a plain button that looks the same; the
 * real menu loads on the first hover or tap.
 *
 * A hoisted `function`, not a `const`: cards call it while their module loads,
 * and merged chunks can import each other in a circle, so a `const` may not
 * exist yet ("is not a function" took the home feed down).
 */
export function createMenuLoader<Props extends LazyMenuProps>(
  load: () => Promise<{ default: ComponentType<Props> }>
) {
  let component: ComponentType<Props> | null = null;
  let pending: Promise<void> | null = null;

  return {
    get: () => component,
    preload: (): Promise<void> => {
      pending ??= load()
        .then((module) => {
          component = module.default;
        })
        .catch((error) => {
          // Let the next tap retry.
          pending = null;
          throw error;
        });

      return pending;
    }
  };
}

export const useLazyMenu = <Props extends LazyMenuProps>(
  loader: ReturnType<typeof createMenuLoader<Props>>
) => {
  const [isRequested, setIsRequested] = useState(false);

  const open = useCallback(() => {
    void loader
      .preload()
      .then(() => setIsRequested(true))
      .catch(() => undefined);
  }, [loader]);

  const preload = useCallback(() => {
    void loader.preload().catch(() => undefined);
  }, [loader]);

  return {
    buttonProps: {
      "aria-expanded": false,
      "aria-haspopup": "menu" as const,
      onFocus: preload,
      onPointerEnter: preload
    },
    Menu: isRequested ? loader.get() : null,
    open,
    preload
  };
};
