import { useEffect, useState } from "react";
import { firstLinkPreviewUrls } from "@/helpers/firstLinkPreviews";
import {
  loadLinkUnfurls,
  unknownLinkUnfurls
} from "@/helpers/prefetchLinkUnfurls";
import {
  isLinkPreviewCardReady,
  preloadLinkPreviewCard
} from "@/helpers/preloadLinkPreviewCard";

/** A slow site must not hold back the posts. */
const WAIT_MS = 400;

interface AwaitedPreviews {
  isWaiting: boolean;
  unknownUrls: string[];
}

const NOTHING: AwaitedPreviews = { isWaiting: false, unknownUrls: [] };

const previewsToAwait = (items: readonly unknown[]): AwaitedPreviews => {
  const urls = firstLinkPreviewUrls(items);
  const unknownUrls = unknownLinkUnfurls(urls);

  return {
    isWaiting:
      unknownUrls.length > 0 || (urls.length > 0 && !isLinkPreviewCardReady()),
    unknownUrls
  };
};

/**
 * True for a moment while the first rows of a feed still wait for their link
 * cards. A card that came later grew from 64px to 290px under the reader's
 * eyes. Only for a list that shows its skeleton anyway: one just opened.
 */
const useFirstLinkPreviews = (
  items: readonly unknown[],
  isWanted: boolean
): boolean => {
  // Decided with the first rows; what is appended later is warmed elsewhere.
  const [awaited, setAwaited] = useState<AwaitedPreviews | null>(null);

  if (awaited === null && items.length > 0) {
    setAwaited(isWanted ? previewsToAwait(items) : NOTHING);
  }

  useEffect(() => {
    if (!awaited?.isWaiting) {
      return;
    }

    let isGone = false;
    const show = (): void => {
      if (!isGone) {
        setAwaited(NOTHING);
      }
    };
    const timer = window.setTimeout(show, WAIT_MS);
    void Promise.all([
      loadLinkUnfurls(awaited.unknownUrls),
      preloadLinkPreviewCard()
    ]).then(show);

    return () => {
      isGone = true;
      window.clearTimeout(timer);
    };
  }, [awaited]);

  return awaited?.isWaiting ?? false;
};

export default useFirstLinkPreviews;
