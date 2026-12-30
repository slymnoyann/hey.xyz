import { afterEach, describe, expect, it } from "vitest";
import {
  claimFeedVideoPlayback,
  isFeedVideoOverlaySuspended,
  releaseFeedVideoPlayback,
  setFeedVideoOverlaySuspended,
  subscribeFeedVideoOverlaySuspended
} from "@/helpers/feedVideoPlaybackCoordinator";

describe("feedVideoPlaybackCoordinator", () => {
  afterEach(() => {
    setFeedVideoOverlaySuspended(false);
  });
  it("pauses the active feed video when Reels overlay suspends playback", () => {
    setFeedVideoOverlaySuspended(false);
    let paused = false;
    const id = Symbol("feed-video");

    claimFeedVideoPlayback({
      id,
      pause: () => {
        paused = true;
      }
    });

    setFeedVideoOverlaySuspended(true);

    expect(paused).toBe(true);
    expect(isFeedVideoOverlaySuspended()).toBe(true);

    setFeedVideoOverlaySuspended(false);
    releaseFeedVideoPlayback(id);
  });

  it("rejects new feed claims while the overlay is open", () => {
    setFeedVideoOverlaySuspended(true);
    let paused = false;

    const claimed = claimFeedVideoPlayback({
      id: Symbol("feed-video"),
      pause: () => {
        paused = true;
      }
    });

    expect(claimed).toBe(false);
    expect(paused).toBe(true);

    setFeedVideoOverlaySuspended(false);
  });

  it("notifies subscribers when overlay suspension changes", () => {
    setFeedVideoOverlaySuspended(false);
    const seen: boolean[] = [];
    const unsubscribe = subscribeFeedVideoOverlaySuspended(() => {
      seen.push(isFeedVideoOverlaySuspended());
    });

    setFeedVideoOverlaySuspended(true);
    setFeedVideoOverlaySuspended(true);
    setFeedVideoOverlaySuspended(false);
    unsubscribe();

    expect(seen).toEqual([true, false]);
  });
});
