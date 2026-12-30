import { type RefObject, useLayoutEffect, useState } from "react";

/**
 * Whether clamped text hides something. It is measured, because a translation
 * or a narrower screen changes how many lines the same post takes.
 */
export const useOverflowsClamp = (
  ref: RefObject<HTMLElement | null>,
  selector: string,
  isEnabled: boolean
): boolean => {
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const root = ref.current;

    if (!isEnabled || !root || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(() => {
      const node = root.querySelector<HTMLElement>(selector);

      if (node) {
        setOverflows(node.scrollHeight > node.clientHeight + 2);
      }
    });
    const content = root.querySelector<HTMLElement>(selector);

    observer.observe(root);

    for (const child of content?.children ?? []) {
      observer.observe(child);
    }

    const mutations = new MutationObserver(() => {
      const node = root.querySelector<HTMLElement>(selector);

      if (node) {
        setOverflows(node.scrollHeight > node.clientHeight + 2);
      }
    });
    mutations.observe(root, {
      characterData: true,
      childList: true,
      subtree: true
    });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [isEnabled, ref, selector]);

  return overflows;
};
