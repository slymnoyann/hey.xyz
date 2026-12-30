import { useEffect } from "react";
import { enqueuePostView } from "@/helpers/supabase/enqueuePostView";

const POST_VIEW_DWELL_MS = 250;

const useRecordPostViewOnDwell = (
  postId: string | undefined,
  authorAddress?: string | null,
  enabled = true
): void => {
  useEffect(() => {
    if (!enabled || !postId) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }

      enqueuePostView(postId, authorAddress);
    }, POST_VIEW_DWELL_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [authorAddress, enabled, postId]);
};

export default useRecordPostViewOnDwell;
