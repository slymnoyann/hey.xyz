import { type RefObject, useEffect } from "react";
import { registerFeedScrollResetHandler } from "@/helpers/feedScrollControlRegistry";

interface UseFeedScrollResetHandlerOptions {
  scrollRef: RefObject<HTMLElement | null>;
  virtuaCacheKey?: string;
}

const useFeedScrollResetHandler = ({
  scrollRef,
  virtuaCacheKey
}: UseFeedScrollResetHandlerOptions): void => {
  useEffect(() => {
    if (!virtuaCacheKey) {
      return;
    }

    return registerFeedScrollResetHandler(virtuaCacheKey, () => {
      const scrollEl = scrollRef.current;

      if (scrollEl) {
        scrollEl.scrollTop = 0;
      }
    });
  }, [scrollRef, virtuaCacheKey]);
};

export default useFeedScrollResetHandler;
