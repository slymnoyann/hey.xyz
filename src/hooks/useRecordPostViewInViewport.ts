import { type RefObject, useEffect } from "react";
import { enqueuePostView } from "@/helpers/supabase/enqueuePostView";

const DWELL_MS = 250;
const MIN_VISIBLE_RATIO = 0.5;

/**
 * Records a view once the element has been half on screen for a moment. For
 * places that show a post's text outside the feed (a reply or mention in
 * notifications): that reader did see it.
 */
const useRecordPostViewInViewport = (
  ref: RefObject<Element | null>,
  postId: string | undefined,
  authorAddress: string | null | undefined,
  enabled = true
): void => {
  useEffect(() => {
    const element = ref.current;

    if (
      !enabled ||
      !postId ||
      !element ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    let timeoutId = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          window.clearTimeout(timeoutId);

          if (
            entry.isIntersecting &&
            entry.intersectionRatio >= MIN_VISIBLE_RATIO
          ) {
            timeoutId = window.setTimeout(() => {
              enqueuePostView(postId, authorAddress);
            }, DWELL_MS);
          }
        }
      },
      { threshold: [0, MIN_VISIBLE_RATIO, 1] }
    );

    observer.observe(element);

    return () => {
      window.clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [authorAddress, enabled, postId, ref]);
};

export default useRecordPostViewInViewport;
