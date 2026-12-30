import { useLayoutEffect, useRef } from "react";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { applyFeedScrollAnchor } from "@/helpers/feedScrollRestore";
import { readVisibleFeedPostIdFromColumn } from "@/helpers/navigation/captureVisibleFeedAnchor";
import {
  FEED_POST_ID_ATTR,
  getFeedScrollStickyBarHeight
} from "@/helpers/scroll/feedScrollDom";

interface HeldFeedAnchor {
  postId?: string;
  scrollY: number;
  topOffsetPx?: number;
}

const measureTopOffset = (
  column: HTMLElement,
  postId: string
): number | undefined => {
  const escapedId =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(postId)
      : postId.replace(/"/g, '\\"');
  const target = column.querySelector(
    `[${FEED_POST_ID_ATTR}="${escapedId}"]`
  ) as HTMLElement | null;

  if (!target) {
    return undefined;
  }

  const columnRect = column.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();

  return targetRect.top - columnRect.top - getFeedScrollStickyBarHeight(column);
};

/** Keeps the visible post in place when rows are only reordered. */
const useHoldFeedScrollOnVisiblePost = (
  signature: string,
  virtuaCacheKey: string
): void => {
  const scrollRef = useOptionalMainColumnScrollRef();
  const signatureRef = useRef(signature);
  const anchorRef = useRef<HeldFeedAnchor | null>(null);

  useLayoutEffect(() => {
    const column = scrollRef?.current ?? null;
    const signatureChanged = signatureRef.current !== signature;
    signatureRef.current = signature;

    if (signatureChanged && column && anchorRef.current) {
      applyFeedScrollAnchor({
        anchor: anchorRef.current,
        colEl: column,
        containerEl: column
      });
    }

    if (!column) {
      anchorRef.current = null;
      return;
    }

    const postId = readVisibleFeedPostIdFromColumn(column) ?? undefined;
    anchorRef.current = {
      postId,
      scrollY: column.scrollTop,
      topOffsetPx: postId ? measureTopOffset(column, postId) : undefined
    };
  }, [scrollRef, signature, virtuaCacheKey]);
};

export default useHoldFeedScrollOnVisiblePost;
