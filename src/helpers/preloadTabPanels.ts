import { keepFirstScreenModule } from "@/helpers/firstScreenModules";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { preloadHomeTimelineChunk } from "@/helpers/prefetchGuestHomeFeed";
import { whenPageSettled } from "@/helpers/whenPageSettled";

const asked = new Set<string>();

/** A page opened in a background tab loads this once the reader turns to it. */
const whenVisible = (): Promise<void> =>
  new Promise((resolve) => {
    if (!document.hidden) {
      resolve();
      return;
    }

    document.addEventListener("visibilitychange", () => resolve(), {
      once: true
    });
  });

/**
 * The code behind the tabs that are not open yet, handed to `React.lazy`
 * finished. When the tap itself asked for it, a new tab stayed grey for 300 ms
 * although the code took five: React holds back what replaces a stand-in it has
 * just shown, and a tab asks for its posts only once it is drawn.
 */
const keepOnceSettled = (
  name: string,
  load: () => Promise<unknown>[]
): void => {
  if (asked.has(name)) {
    return;
  }

  asked.add(name);
  void Promise.all([whenPageSettled(), whenVisible()]).then(() => {
    // A guess, not a need: a slow or metered line keeps its bandwidth.
    if (shouldSkipNetworkPrefetch()) {
      asked.delete(name);
      return;
    }

    void Promise.allSettled(load());
  });
};

export const preloadHomeTabPanels = ({
  isMember
}: {
  /** Only members have a Following tab and communities of their own. */
  isMember: boolean;
}): void => {
  keepOnceSettled("home", () => [
    keepFirstScreenModule(
      "HomePinnedAllPosts",
      import("@/components/Home/HomePinnedAllPosts")
    )
  ]);

  if (isMember) {
    keepOnceSettled("member-home", () => [
      keepFirstScreenModule("HomeTimeline", preloadHomeTimelineChunk()),
      keepFirstScreenModule("GroupFeed", import("@/components/Group/GroupFeed"))
    ]);
  }
};

/** The same for Replies and Media on a profile or a community. */
export const preloadProfileTabPanels = (): void => {
  keepOnceSettled("profile", () => [
    keepFirstScreenModule(
      "AccountMediaGrid",
      import("@/components/Account/AccountMediaGrid")
    ),
    keepFirstScreenModule(
      "DiscussionFeedThread",
      import("@/components/Post/DiscussionFeedThread")
    )
  ]);
};
