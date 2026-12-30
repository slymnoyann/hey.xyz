import type { ApolloClient } from "@apollo/client";
import { beforeEach, describe, expect, it } from "vitest";
import {
  accountIntentKey,
  isIntentFresh,
  markIntentFresh,
  postIntentKey,
  resetIntentFreshness
} from "./intentFreshness";
import { refreshAccountIntent, refreshPostIntent } from "./refreshIntentData";

interface RecordedQuery {
  fetchPolicy?: string;
  variables?: unknown;
}

const createFakeClient = (): {
  client: ApolloClient<object>;
  queries: RecordedQuery[];
} => {
  const queries: RecordedQuery[] = [];

  const client = {
    query: (options: RecordedQuery) => {
      queries.push(options);
      return Promise.resolve({ data: {} });
    }
  } as unknown as ApolloClient<object>;

  return { client, queries };
};

const flushPromises = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

describe("refreshPostIntent", () => {
  beforeEach(() => {
    resetIntentFreshness();
  });

  it("revalidates from the network the first time a post is warmed", async () => {
    const { client, queries } = createFakeClient();

    refreshPostIntent(client, "abc");
    expect(queries).toHaveLength(1);
    expect(queries[0]?.fetchPolicy).toBe("network-only");

    await flushPromises();
    expect(isIntentFresh(postIntentKey("abc"))).toBe(true);
  });

  it("does not refetch while the warm result is still fresh", async () => {
    const { client, queries } = createFakeClient();

    refreshPostIntent(client, "abc");
    await flushPromises();
    refreshPostIntent(client, "abc");

    expect(queries).toHaveLength(1);
  });

  it("refetches once the freshness window has passed", async () => {
    const { client, queries } = createFakeClient();
    const key = postIntentKey("abc");

    markIntentFresh(key, 0);
    refreshPostIntent(client, "abc");

    expect(queries).toHaveLength(1);
    expect(queries[0]?.fetchPolicy).toBe("network-only");
  });

  it("ignores an empty slug", () => {
    const { client, queries } = createFakeClient();

    refreshPostIntent(client, "");
    refreshPostIntent(client, null);

    expect(queries).toHaveLength(0);
  });
});

describe("refreshAccountIntent", () => {
  beforeEach(() => {
    resetIntentFreshness();
  });

  it("marks both the username and the address key", async () => {
    const { client } = createFakeClient();

    refreshAccountIntent(client, {
      address: "0xABC",
      username: { localName: "grace" }
    });
    await flushPromises();

    expect(isIntentFresh(accountIntentKey("0xABC", "grace"))).toBe(true);
    expect(isIntentFresh(accountIntentKey("0xABC"))).toBe(true);
    expect(isIntentFresh(accountIntentKey(null, "grace"))).toBe(true);
  });

  it("queries by address when no username is known", async () => {
    const { client, queries } = createFakeClient();

    refreshAccountIntent(client, { address: "0xABC" });
    await flushPromises();

    expect(queries[0]?.variables).toEqual({ request: { address: "0xABC" } });
    expect(isIntentFresh(accountIntentKey("0xABC"))).toBe(true);
  });
});
