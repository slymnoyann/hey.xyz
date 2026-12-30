import { describe, expect, it } from "vitest";
import {
  normalizePushNotificationData,
  resolvePushNotificationPath
} from "@/helpers/push/resolvePushNotificationPath";

describe("resolvePushNotificationPath", () => {
  it("routes token payouts to wallet", () => {
    expect(resolvePushNotificationPath({ kind: "tokenDistributed" })).toBe(
      "/wallet"
    );
  });

  it("routes a loan alert to the portfolio, where the loan is paid", () => {
    expect(resolvePushNotificationPath({ kind: "stockLoan" })).toBe("/stock");
  });

  it("routes posts, groups, and actors", () => {
    expect(resolvePushNotificationPath({ postId: "0xabc-1" })).toBe(
      "/posts/0xabc-1"
    );
    expect(resolvePushNotificationPath({ groupAddress: "0xgroup" })).toBe(
      "/g/0xgroup"
    );
    expect(resolvePushNotificationPath({ actorAddress: "0xactor" })).toBe(
      "/account/0xactor"
    );
  });

  it("falls back to notifications inbox", () => {
    expect(resolvePushNotificationPath({})).toBe("/notifications");
  });

  it("reads snake_case and nested data payloads", () => {
    expect(
      normalizePushNotificationData({
        data: { kind: "comment", post_id: "0x1" }
      })
    ).toEqual(expect.objectContaining({ kind: "comment", postId: "0x1" }));

    expect(
      resolvePushNotificationPath({
        actor_address: "0xactor",
        notification_stable_id: "n1"
      })
    ).toBe("/account/0xactor");
  });
});
