import { encodeFunctionData, zeroAddress } from "viem";
import { describe, expect, it } from "vitest";
import { CREATE_POST_ABI } from "@/helpers/createPostAbi";
import {
  resolveCreatePostFeedFromLensTransaction,
  withResolvedCreatePostFeed
} from "@/helpers/decodeCreatePostAuthorFromLensTx";
import { encodeLensAccountExecuteTransactions } from "@/helpers/lensAccountTx";

const ACCOUNT = "0x1111111111111111111111111111111111111111";
const FEED = "0x3333333333333333333333333333333333333333";

const encodeCreatePost = () =>
  encodeFunctionData({
    abi: CREATE_POST_ABI,
    args: [
      {
        author: ACCOUNT,
        contentURI: "lens://test",
        extraData: [],
        quotedPostId: 0n,
        repliedPostId: 0n,
        repostedPostId: 0n,
        ruleChanges: []
      },
      [],
      [],
      [],
      []
    ],
    functionName: "createPost"
  });

describe("resolveCreatePostFeedFromLensTransaction", () => {
  it("reads the inner createPost target from executeTransactions", () => {
    const data = encodeLensAccountExecuteTransactions([
      { data: encodeCreatePost(), target: FEED, value: 0n }
    ]);

    expect(resolveCreatePostFeedFromLensTransaction({ data })).toBe(FEED);
  });

  it("reads a direct createPost to address", () => {
    expect(
      resolveCreatePostFeedFromLensTransaction({
        data: encodeCreatePost(),
        to: FEED
      })
    ).toBe(FEED);
  });

  it("ignores a zero inner target", () => {
    const data = encodeLensAccountExecuteTransactions([
      { data: encodeCreatePost(), target: zeroAddress, value: 0n }
    ]);

    expect(resolveCreatePostFeedFromLensTransaction({ data })).toBeNull();
  });
});

describe("withResolvedCreatePostFeed", () => {
  it("keeps an already usable feed", () => {
    expect(
      withResolvedCreatePostFeed({ feedAddress: FEED }, { data: "0x" })
        .feedAddress
    ).toBe(FEED);
  });

  it("fills a zero feed from the Lens createPost target", () => {
    const data = encodeLensAccountExecuteTransactions([
      { data: encodeCreatePost(), target: FEED, value: 0n }
    ]);

    expect(
      withResolvedCreatePostFeed({ feedAddress: zeroAddress }, { data })
        .feedAddress
    ).toBe(FEED);
  });
});
