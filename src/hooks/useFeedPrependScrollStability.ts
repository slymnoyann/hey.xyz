import { type RefObject, useLayoutEffect, useRef } from "react";
import { HomeFeedType } from "@/data/enums";
import {
  absorbHeightDeltaAboveReader,
  trackScrollTop
} from "@/helpers/feedHeightAnchor";
import { detectFeedListPrepend } from "@/helpers/feedListPrepend";
import { useHomeFeedManualRefreshStore } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";

interface UseFeedPrependScrollStabilityOptions<T extends { id: string }> {
  homeFeedTab?: HomeFeedType;
  isActive?: boolean;
  items: readonly T[];
  itemsFingerprint: string;
  mainColumnScrollRef: RefObject<HTMLElement | null>;
}

/**
 * Keeps the reader in place when a soft refresh prepends posts: the list grows
 * above the viewport, so scrollTop is shifted by the added height. All Posts
 * instead snaps to the head while its own refresh is in flight.
 */
export const useFeedPrependScrollStability = <T extends { id: string }>({
  homeFeedTab,
  isActive = true,
  items,
  itemsFingerprint,
  mainColumnScrollRef
}: UseFeedPrependScrollStabilityOptions<T>): void => {
  const { isRefreshing } = useHomeFeedManualRefreshStore();
  const prevItemsRef = useRef<readonly T[]>(items);
  const prevScrollHeightRef = useRef(0);

  const tabIsRefreshing = homeFeedTab ? isRefreshing[homeFeedTab] : false;

  useLayoutEffect(() => {
    const prevItems = prevItemsRef.current;

    prevItemsRef.current = items;

    // React has just mutated the list, so every scrollHeight read below forces
    // a synchronous layout. Feeds without a home tab never reach the prepend
    // branch, so measuring them would rebuild layout for a baseline no one
    // reads.
    if (!homeFeedTab) {
      return;
    }

    const colEl = mainColumnScrollRef.current;

    if (!colEl) {
      return;
    }

    // Only the visible flag flipped (a page opened over the feed or closed):
    // refresh the baseline with the next frame's own layout instead of forcing
    // one inside the navigation commit.
    if (prevItems === items && prevScrollHeightRef.current > 0) {
      const frame = requestAnimationFrame(() => {
        trackScrollTop(colEl);
        prevScrollHeightRef.current = colEl.scrollHeight;
      });

      return () => cancelAnimationFrame(frame);
    }

    trackScrollTop(colEl);

    // Inactive tabs still track the baseline, otherwise the first prepend after
    // activation would compensate against a stale height.
    if (!isActive) {
      prevScrollHeightRef.current = colEl.scrollHeight;
      return;
    }

    if (prevItems !== items && prevItems.length > 0) {
      if (homeFeedTab === HomeFeedType.ALL_POSTS && tabIsRefreshing) {
        colEl.scrollTop = 0;
      } else if (detectFeedListPrepend(prevItems, items).isPrepend) {
        const delta = colEl.scrollHeight - prevScrollHeightRef.current;

        if (prevScrollHeightRef.current > 0 && delta > 0) {
          // Native anchoring keeps the reader in place for most prepends;
          // add only what it did not (e.g. at scrollTop 0).
          absorbHeightDeltaAboveReader(colEl, delta);
        }
      }
    }

    prevScrollHeightRef.current = colEl.scrollHeight;
  }, [
    homeFeedTab,
    isActive,
    items,
    itemsFingerprint,
    mainColumnScrollRef,
    tabIsRefreshing
  ]);
};

export default useFeedPrependScrollStability;
