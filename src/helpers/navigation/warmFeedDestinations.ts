import { keepFirstScreenModule } from "@/helpers/firstScreenModules";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { onFirstInteraction } from "@/helpers/onFirstInteraction";
import { preloadLinkPreviewCard } from "@/helpers/preloadLinkPreviewCard";
import { preloadViewAccountChunk } from "@/helpers/preloadViewAccountChunk";
import { preloadViewPostChunk } from "@/helpers/preloadViewPostChunk";
import { whenPageSettled } from "@/helpers/whenPageSettled";

/** For a reader who only looks: the first tap may still come. */
const FALLBACK_MS = 4000;

let isScheduled = false;

/**
 * What those pages load lazily themselves. Handed to `React.lazy` finished,
 * they draw with their page; merely downloaded, they still waited 300 ms behind
 * a stand-in, one after the other.
 */
const keepLazyParts = (): void => {
  void Promise.allSettled([
    keepFirstScreenModule(
      "CommentFeed",
      import("@/components/Comment/CommentFeed")
    ),
    keepFirstScreenModule(
      "AccountProfileFeeds",
      import("@/components/Account/AccountProfileFeeds")
    ),
    keepFirstScreenModule(
      "FollowActions",
      import("@/components/Shared/Account/AccountRow/FollowActions")
    ),
    keepFirstScreenModule(
      "FollowUnfollowButton",
      import("@/components/Shared/Account/FollowUnfollowButton")
    )
  ]);
};

/**
 * A post and a profile are one tap away in every feed. Their pages load once,
 * after the feed itself is there and the reader has started to use it, so the
 * first post of a visit opens as fast as the second. Before this only two of
 * the feeds did so, and what they asked for in the first six seconds was
 * dropped: the first post on Discover opened as grey boxes for 300 ms.
 */
export const warmFeedDestinations = (): void => {
  if (isScheduled) {
    return;
  }

  isScheduled = true;
  onFirstInteraction(
    () => {
      // A guess, not a need: a slow or metered line keeps its bandwidth.
      if (shouldSkipNetworkPrefetch()) {
        isScheduled = false;
        return;
      }

      void whenPageSettled().then(() => {
        preloadViewPostChunk({ force: true });
        preloadViewAccountChunk({ force: true });
        void preloadLinkPreviewCard();
        keepLazyParts();
      });
    },
    { fallbackMs: FALLBACK_MS }
  );
};
