import { describe, expect, it } from "vitest";
import {
  isPushOutranked,
  resolvePushNotificationTag
} from "@/helpers/push/pushNotificationTag";

describe("push notification tag", () => {
  it("puts the comment, quote and mention for one post on one tag", () => {
    expect(resolvePushNotificationTag({ kind: "comment", postId: "0x1" })).toBe(
      "post:0x1"
    );
    expect(
      resolvePushNotificationTag({ kind: "mention", post_id: "0x1" })
    ).toBe("post:0x1");
    expect(
      resolvePushNotificationTag({ kind: "QuoteNotification", postId: "0x1" })
    ).toBe("post:0x1");
  });

  it("keeps other kinds on their own stable id", () => {
    expect(
      resolvePushNotificationTag({
        kind: "follow",
        notificationStableID: "n-1",
        postId: "0x1"
      })
    ).toBe("n-1");
  });

  it("lets a newer loan alert replace the older one", () => {
    const tag = resolvePushNotificationTag({
      kind: "stockLoan",
      notificationStableID: "stockLoan:warn:1"
    });

    expect(tag).toBeTruthy();
    expect(
      resolvePushNotificationTag({
        kind: "stockLoan",
        notificationStableID: "stockLoan:risk:2"
      })
    ).toBe(tag);
  });

  it("never lets a mention replace the comment it belongs to", () => {
    expect(isPushOutranked("mention", ["comment"])).toBe(true);
    expect(isPushOutranked("comment", ["mention"])).toBe(false);
    expect(isPushOutranked("mention", ["mention"])).toBe(false);
    expect(isPushOutranked("follow", ["comment"])).toBe(false);
  });
});
