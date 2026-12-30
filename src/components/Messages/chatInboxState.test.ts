import { beforeEach, describe, expect, it } from "vitest";
import {
  baselineChatInbox,
  getChatInboxSeen,
  isChatUnread,
  markChatSeen,
  resetChatInboxState
} from "./chatInboxState";

const OWNER = "0x00000000000000000000000000000000000000aa";

describe("chat inbox unread markers", () => {
  beforeEach(() => resetChatInboxState());

  it("treats the first load as read, except message requests", () => {
    const threads = [
      { peer: "0x01", request: false, updated: 100 },
      { peer: "0x02", request: true, updated: 200 }
    ];

    baselineChatInbox(OWNER, threads);
    const seen = getChatInboxSeen();

    expect(isChatUnread(seen, OWNER, threads[0])).toBe(false);
    expect(isChatUnread(seen, OWNER, threads[1])).toBe(true);
  });

  it("clears a request once it is opened", () => {
    const request = { peer: "0x02", request: true, updated: 200 };

    baselineChatInbox(OWNER, [request]);
    markChatSeen(OWNER, request.peer, request.updated);

    expect(isChatUnread(getChatInboxSeen(), OWNER, request)).toBe(false);
  });

  it("forgets every marker on reset", () => {
    markChatSeen(OWNER, "0x01", 100);
    resetChatInboxState();

    expect(getChatInboxSeen()).toEqual({});
  });
});
