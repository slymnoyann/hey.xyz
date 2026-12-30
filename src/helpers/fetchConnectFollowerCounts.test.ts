import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchConnectFollowerCounts } from "@/helpers/fetchConnectFollowerCounts";

const address = (index: number): string =>
  `0x${index.toString(16).padStart(40, "0")}`;

interface Operation {
  query: string;
}

/** Answers each alias with a follower count derived from its address. */
const answerOperation = (operation: Operation) => {
  const data: Record<string, { graphFollowStats: { followers: number } }> = {};
  const aliasPattern =
    /(c\d+): accountStats\(request: \{ account: "(0x[0-9a-f]+)" \}\)/g;

  for (const match of operation.query.matchAll(aliasPattern)) {
    const [, alias, account] = match;

    if (alias && account) {
      data[alias] = {
        graphFollowStats: { followers: Number.parseInt(account, 16) * 2 }
      };
    }
  }

  return { data };
};

const stubFetch = (options: { refuseArrays?: boolean } = {}) => {
  const bodies: unknown[] = [];
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as Operation | Operation[];
    bodies.push(body);

    if (Array.isArray(body)) {
      if (options.refuseArrays) {
        return new Response(JSON.stringify({ errors: [{ message: "no" }] }));
      }

      return new Response(JSON.stringify(body.map(answerOperation)));
    }

    return new Response(JSON.stringify(answerOperation(body)));
  });
  vi.stubGlobal("fetch", fetchMock);

  return { bodies, fetchMock };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchConnectFollowerCounts", () => {
  it("sends up to ten alias batches per request", async () => {
    const addresses = Array.from({ length: 205 }, (_, index) =>
      address(index + 1)
    );
    const { bodies, fetchMock } = stubFetch();

    const counts = await fetchConnectFollowerCounts(addresses);

    // 205 addresses → 21 alias batches → 3 requests (10 + 10 + 1).
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(bodies.filter(Array.isArray).map((body) => body.length)).toEqual([
      10, 10
    ]);
    expect(counts.size).toBe(205);
    expect(counts.get(address(1))).toBe(2);
    expect(counts.get(address(205))).toBe(410);
  });

  it("falls back to one request per batch when arrays are refused", async () => {
    const addresses = Array.from({ length: 30 }, (_, index) =>
      address(index + 1)
    );
    const { fetchMock } = stubFetch({ refuseArrays: true });

    const counts = await fetchConnectFollowerCounts(addresses);

    // One refused array request, then three single-operation requests.
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(counts.size).toBe(30);
    expect(counts.get(address(30))).toBe(60);
  });
});
