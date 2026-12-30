import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import { filterHeyAppNotifications } from "@/helpers/notifications/filterHeyAppNotifications";
import type { AnyNotificationFragment } from "@/types/notifications";

const pollVoteNotification = (
  postApp: string | null
): AnyNotificationFragment =>
  ({
    __typename: "PostActionExecutedNotification",
    actions: [
      {
        __typename: "UnknownPostActionExecuted",
        action: { address: CONTRACTS.pollVoteAction },
        executedAt: "2026-09-08T00:00:00.000Z",
        executedBy: { __typename: "Account", address: "0xabc" }
      }
    ],
    id: "poll-1",
    post: {
      __typename: "Post",
      app: postApp ? { address: postApp } : null,
      id: "post-1",
      slug: "post-1"
    }
  }) as AnyNotificationFragment;

describe("filterHeyAppNotifications poll votes", () => {
  it("keeps poll vote notifications even when the post app is not Hey", () => {
    const filtered = filterHeyAppNotifications([
      pollVoteNotification("0x0000000000000000000000000000000000000001")
    ]);

    expect(filtered).toHaveLength(1);
  });

  it("keeps poll vote notifications for Hey posts", () => {
    const filtered = filterHeyAppNotifications([pollVoteNotification(HEY_APP)]);

    expect(filtered).toHaveLength(1);
  });
});
