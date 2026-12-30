import { ApolloLink, execute, gql, Observable } from "@apollo/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildPostCommentsRequest } from "@/helpers/buildPostCommentsRequest";
import { buildEarlyCommentsRequest } from "@/helpers/earlyPostData";
import {
  putEarlyPostResponse,
  takeEarlyPostResponse
} from "@/helpers/earlyPostResponses";
import { earlyPostLink } from "@/indexer/apollo/earlyPostLink";

const query = gql`
  query Post($request: PostRequest!) {
    post(request: $request) {
      id
    }
  }
`;

const run = (headers: Record<string, string> = {}) => {
  const network = vi.fn(() => Observable.of({ data: { from: "network" } }));
  const result = new Promise((resolve, reject) => {
    execute(ApolloLink.from([earlyPostLink, new ApolloLink(network)]), {
      context: { headers },
      query,
      variables: { request: { post: "abc" } }
    }).subscribe(resolve, reject);
  });

  return { network, result };
};

const put = (payload: unknown, accessToken: string | null = null) =>
  putEarlyPostResponse(
    "Post",
    { post: "abc" },
    { accessToken },
    Promise.resolve(payload)
  );

describe("early post data", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks for the same comments page the panel reads", () => {
    expect(buildEarlyCommentsRequest("1")).toEqual(
      buildPostCommentsRequest("1")
    );
  });

  it("answers the first matching operation only", async () => {
    put({ data: { from: "early" } });

    const first = run();
    expect(await first.result).toEqual({ data: { from: "early" } });
    expect(first.network).not.toHaveBeenCalled();

    const second = run();
    expect(await second.result).toEqual({ data: { from: "network" } });
  });

  it.each([
    null,
    { errors: [{ message: "x" }] }
  ])("falls back to the network when the early answer is %j", async (payload) => {
    put(payload);
    expect(await run().result).toEqual({ data: { from: "network" } });
  });

  it("never mixes sessions", async () => {
    put({ data: { from: "early" } });
    expect(await run({ "X-Access-Token": "t" }).result).toEqual({
      data: { from: "network" }
    });
  });

  it("waits for an early request that is about to leave", async () => {
    window.__heyEarlyPostStart = new Promise((resolve) => {
      setTimeout(() => {
        put({ data: { from: "early" } });
        resolve(undefined);
      }, 5);
    });

    const first = run();
    expect(await first.result).toEqual({ data: { from: "early" } });
    expect(first.network).not.toHaveBeenCalled();
    expect(await run().result).toEqual({ data: { from: "network" } });
  });

  it("knows a renewed token of the same sign-in, and no other", async () => {
    const token = (exp: number, account: string) =>
      `x.${btoa(JSON.stringify({ act: { sub: account }, exp, sub: "0x1" }))}.x`;

    put({ data: { from: "early" } }, token(1, "0xa"));
    expect(await run({ "X-Access-Token": token(2, "0xa") }).result).toEqual({
      data: { from: "early" }
    });

    put({ data: { from: "early" } }, token(1, "0xa"));
    expect(await run({ "X-Access-Token": token(1, "0xb") }).result).toEqual({
      data: { from: "network" }
    });
  });

  it("ignores key order and undefined fields", () => {
    putEarlyPostResponse(
      "PostReferences",
      { a: 1, b: 2 },
      { accessToken: null },
      Promise.resolve(null)
    );

    expect(
      takeEarlyPostResponse(
        "PostReferences",
        { a: 1, b: 2, cursor: undefined },
        null
      )
    ).not.toBeNull();
  });
});
