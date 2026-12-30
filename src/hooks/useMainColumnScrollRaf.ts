import { type RefObject, useLayoutEffect, useRef } from "react";
import { subscribeMainColumnScrollRaf } from "@/helpers/mainColumnScrollRafCoordinator";

const useMainColumnScrollRaf = (
  scrollRef: RefObject<HTMLElement | null>,
  onScroll: (scrollTop: number) => void,
  enabled = true
): void => {
  const onScrollRef = useRef(onScroll);
  onScrollRef.current = onScroll;

  useLayoutEffect(() => {
    if (!enabled) {
      return;
    }

    const element = scrollRef.current;

    if (!element) {
      return;
    }

    return subscribeMainColumnScrollRaf(element, (scrollTop) => {
      onScrollRef.current(scrollTop);
    });
  }, [enabled, scrollRef]);
};

export default useMainColumnScrollRaf;
