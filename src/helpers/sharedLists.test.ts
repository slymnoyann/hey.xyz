import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  parseSharedLists,
  readSharedLists,
  resetSharedListsForTests
} from "./sharedLists";

const PAYLOAD = {
  excluded: { all: ["cccccccccccc"], some: { dddddddddddd: "hr" } },
  members: [["0xaa", 3, 99]],
  views: { postCount: 2, totalCount: 5 }
};

beforeEach(resetSharedListsForTests);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("parseSharedLists", () => {
  it("reads members, exclusions and totals", () => {
    const lists = parseSharedLists(PAYLOAD);

    expect(lists?.memberByAddress.get("0xaa")).toEqual({
      address: "0xaa",
      expiry: 99,
      tier: 3
    });
    expect(lists?.excluded).toEqual([
      { address: "cccccccccccc", localName: "" },
      {
        address: "dddddddddddd",
        excludeConnect: false,
        excludeHp: true,
        excludeRewards: true,
        localName: ""
      }
    ]);
    expect(lists?.views).toEqual({ postCount: 2, totalCount: 5 });
  });

  it("refuses an answer without members", () => {
    expect(parseSharedLists({ ...PAYLOAD, members: [] })).toBeNull();
    expect(parseSharedLists("<!doctype html>")).toBeNull();
  });
});

describe("readSharedLists", () => {
  it("shares one request and keeps the answer", async () => {
    const fetchMock = vi.fn(async () => Response.json(PAYLOAD));
    vi.stubGlobal("fetch", fetchMock);

    await Promise.all([readSharedLists(), readSharedLists()]);
    await readSharedLists();

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("keeps older lists when a refresh fails", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json(PAYLOAD))
        .mockResolvedValueOnce(new Response("{}", { status: 503 }))
    );
    await readSharedLists();
    vi.advanceTimersByTime(6 * 60_000);

    expect((await readSharedLists())?.members).toHaveLength(1);
  });
});
