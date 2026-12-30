import type { ApolloClient } from "@apollo/client";
import { describe, expect, it, vi } from "vitest";
import { prefetchPinnedProfilePost } from "@/helpers/prefetchPinnedProfilePost";
import { PostDocument } from "@/indexer/generated";

const ensurePinnedProfilePostIdMock = vi.fn();

vi.mock("@/helpers/prefetchPremiumTiers", () => ({
  ensurePinnedProfilePostId: (address: string) =>
    ensurePinnedProfilePostIdMock(address)
}));

const createClient = () => {
  const query = vi.fn(async () => ({ data: {} }));

  return { client: { query } as unknown as ApolloClient<object>, query };
};

describe("prefetchPinnedProfilePost", () => {
  it("reads the pinned post as the profile will", async () => {
    ensurePinnedProfilePostIdMock.mockResolvedValue(42n);
    const { client, query } = createClient();

    await prefetchPinnedProfilePost(client, "0xabc");

    expect(query).toHaveBeenCalledWith({
      fetchPolicy: "cache-first",
      query: PostDocument,
      variables: { request: { post: "42" } }
    });
  });

  it("asks for nothing more without a pin or an answer", async () => {
    const { client, query } = createClient();

    ensurePinnedProfilePostIdMock.mockResolvedValue(0n);
    await prefetchPinnedProfilePost(client, "0xabc");
    ensurePinnedProfilePostIdMock.mockRejectedValue(new Error("rpc"));
    await prefetchPinnedProfilePost(client, "0xabc");

    expect(query).not.toHaveBeenCalled();
  });
});
