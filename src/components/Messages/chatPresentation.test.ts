import { describe, expect, it } from "vitest";
import {
  baselineChatInbox,
  getChatInboxSeen,
  isChatUnread,
  markChatSeen
} from "./chatInboxState";
import {
  chatBlockOf,
  chatStatusMeta,
  layoutChatMessages,
  shortChatAddress,
  visibleChatThreads
} from "./chatPresentation";

const message = (id: string, own: boolean, status = "delivered") => ({
  id,
  own,
  status,
  text: id
});

describe("layoutChatMessages", () => {
  it("groups runs from the same side", () => {
    const rows = layoutChatMessages([
      message("a", false),
      message("b", false),
      message("c", true),
      message("d", true),
      message("e", true),
      message("f", false)
    ]);

    expect(rows.map(({ isFirst, isLast }) => [isFirst, isLast])).toEqual([
      [true, false],
      [false, true],
      [true, false],
      [false, false],
      [false, true],
      [true, true]
    ]);
  });

  it("shows the status once, under the newest own message", () => {
    const rows = layoutChatMessages([
      message("a", true, "delivered"),
      message("b", true, "delivered"),
      message("c", false, "sent")
    ]);

    expect(rows.map((row) => row.showStatus)).toEqual([false, true, false]);
  });

  it("also shows older own messages that need attention", () => {
    const rows = layoutChatMessages([
      message("a", true, "failed"),
      message("b", true, "sending"),
      message("c", true, "queued"),
      message("d", true, "delivered")
    ]);

    // A queued first message is saved for delivery, not stuck: no extra line.
    expect(rows.map((row) => row.showStatus)).toEqual([
      true,
      true,
      false,
      true
    ]);
  });
});

describe("chatStatusMeta", () => {
  it("reads unknown statuses as sent and warnings as failed", () => {
    expect(chatStatusMeta("mystery").labelKey).toBe("messages.sent");
    expect(chatStatusMeta("warning").tone).toBe("danger");
  });

  it("reads a queued first message as sent", () => {
    expect(chatStatusMeta("queued")).toEqual({
      labelKey: "messages.sent",
      tone: "muted"
    });
  });
});

describe("shortChatAddress", () => {
  it("shortens addresses only", () => {
    expect(shortChatAddress("0x1013000000000000000000000000000000000013")).toBe(
      "0x1013…0013"
    );
    expect(shortChatAddress("ann")).toBe("ann");
  });
});

describe("chat inbox read state", () => {
  const owner = "0xOWNER";

  it("treats the first load as read and later changes as unread", () => {
    baselineChatInbox(owner, [{ peer: "0xA", updated: 100 }]);
    const state = getChatInboxSeen;

    expect(isChatUnread(state(), owner, { peer: "0xa", updated: 100 })).toBe(
      false
    );
    expect(isChatUnread(state(), owner, { peer: "0xa", updated: 200 })).toBe(
      true
    );
    expect(isChatUnread(state(), owner, { peer: "0xb", updated: 50 })).toBe(
      true
    );

    markChatSeen(owner, "0xA", 200);
    expect(isChatUnread(state(), owner, { peer: "0xa", updated: 200 })).toBe(
      false
    );
  });

  it("sets the baseline once per account", () => {
    baselineChatInbox(owner, [{ peer: "0xC", updated: 999 }]);
    const state = getChatInboxSeen();

    expect(isChatUnread(state, owner, { peer: "0xc", updated: 999 })).toBe(
      true
    );
  });
});

describe("chat blocks", () => {
  const blockedByMe = {
    operations: { hasBlockedMe: false, isBlockedByMe: true }
  };
  const blockedMe = {
    operations: { hasBlockedMe: true, isBlockedByMe: false }
  };
  const friend = { operations: { hasBlockedMe: false, isBlockedByMe: false } };

  it("names which side placed the block", () => {
    expect(chatBlockOf(blockedByMe)).toBe("blockedByMe");
    expect(chatBlockOf(blockedMe)).toBe("blockedMe");
    expect(chatBlockOf(friend)).toBeNull();
    expect(chatBlockOf(null)).toBeNull();
  });

  it("leaves blocked accounts out of the inbox, either way round", () => {
    const accounts: Record<string, object> = {
      "0xa": friend,
      "0xb": blockedByMe,
      "0xc": blockedMe
    };
    const threads = ["0xa", "0xb", "0xc", "0xd"].map((peer) => ({ peer }));

    expect(
      visibleChatThreads(threads, (peer) => accounts[peer], false).map(
        (thread) => thread.peer
      )
    ).toEqual(["0xa", "0xd"]);
  });

  it("holds back peers still being looked up", () => {
    const threads = [{ peer: "0xa" }, { peer: "0xd" }];

    expect(
      visibleChatThreads(
        threads,
        (peer) => (peer === "0xa" ? friend : undefined),
        true
      ).map((thread) => thread.peer)
    ).toEqual(["0xa"]);
  });
});
