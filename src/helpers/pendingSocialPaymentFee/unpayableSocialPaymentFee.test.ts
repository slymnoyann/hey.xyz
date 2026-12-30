import type { PublicClient } from "viem";
import { describe, expect, it, vi } from "vitest";
import {
  isLensDoesNotExistRevert,
  readSocialPaymentFeeUnpayableReason
} from "@/helpers/pendingSocialPaymentFee/unpayableSocialPaymentFee";

const FEED = "0xcb5e109ffc0e15565082d78e68dddf2573703580" as const;
const PUBLICATION_ID =
  102211628849747401823041727030235622939143531937773407369538772248254343875796n;
const EXISTING_ROOT =
  78567374701452287273632221801953648483549971731259200054114461342656665226220n;
const DELETED_ROOT =
  72393775660565248559522156139076115298036945327523853208564538662337376242807n;

const doesNotExistError = (): Error => {
  const error = new Error("execution reverted") as Error & { cause?: unknown };
  error.cause = { data: "0xb0ce7591" };

  return error;
};

const buildPost = (rootPostId: bigint, quotedPostId = 0n) => ({
  author: "0x1001000000000000000000000000000000000001",
  authorPostSequentialId: 1n,
  contentURI: "lens://test",
  creationSource: "0x1efa8f82d9e919f6b6a5f1701131c9cb1a943baa",
  creationTimestamp: 1n,
  isDeleted: false,
  lastUpdatedTimestamp: 1n,
  lastUpdateSource: "0x1efa8f82d9e919f6b6a5f1701131c9cb1a943baa",
  postSequentialId: 1n,
  quotedPostId,
  repliedPostId: 0n,
  repostedPostId: 0n,
  rootPostId
});

const buildClient = (
  resolve: (functionName: string, postId: bigint) => Promise<unknown>
) =>
  ({
    readContract: vi.fn(
      (call: { args: readonly [bigint]; functionName: string }) =>
        resolve(call.functionName, call.args[0])
    )
  }) as unknown as PublicClient;

describe("isLensDoesNotExistRevert", () => {
  it("finds the selector inside a wrapped cause", () => {
    const error = new Error("wrapped") as Error & { cause?: unknown };
    error.cause = { cause: { data: "0xB0CE7591" } };

    expect(isLensDoesNotExistRevert(error)).toBe(true);
  });

  it("ignores unrelated reverts", () => {
    const error = new Error("execution reverted") as Error & {
      cause?: unknown;
    };
    error.cause = { data: "0x3d693ada" };

    expect(isLensDoesNotExistRevert(error)).toBe(false);
  });

  it("ignores non-error values", () => {
    expect(isLensDoesNotExistRevert(null)).toBe(false);
    expect(isLensDoesNotExistRevert("boom")).toBe(false);
  });
});

describe("readSocialPaymentFeeUnpayableReason", () => {
  it("flags a comment whose thread root was deleted on-chain", async () => {
    const publicClient = buildClient((functionName, postId) => {
      if (functionName === "getPost") {
        return Promise.resolve(buildPost(DELETED_ROOT));
      }

      if (postId === DELETED_ROOT) {
        return Promise.reject(doesNotExistError());
      }

      return Promise.resolve(EXISTING_ROOT);
    });

    await expect(
      readSocialPaymentFeeUnpayableReason({
        feedAddress: FEED,
        publicationId: PUBLICATION_ID,
        publicClient
      })
    ).resolves.toBe("post_tree_missing");
  });

  it("keeps a fee payable when the thread root still resolves", async () => {
    const publicClient = buildClient((functionName) =>
      Promise.resolve(
        functionName === "getPost" ? buildPost(EXISTING_ROOT) : EXISTING_ROOT
      )
    );

    await expect(
      readSocialPaymentFeeUnpayableReason({
        feedAddress: FEED,
        publicationId: PUBLICATION_ID,
        publicClient
      })
    ).resolves.toBeNull();
  });

  it("keeps a root post payable without a second lookup", async () => {
    const publicClient = buildClient((functionName) =>
      Promise.resolve(
        functionName === "getPost" ? buildPost(PUBLICATION_ID) : PUBLICATION_ID
      )
    );

    await expect(
      readSocialPaymentFeeUnpayableReason({
        feedAddress: FEED,
        publicationId: PUBLICATION_ID,
        publicClient
      })
    ).resolves.toBeNull();
    expect(publicClient.readContract).toHaveBeenCalledTimes(1);
  });

  it("checks the quoted post root for a quote of its own thread", async () => {
    const publicClient = buildClient((functionName, postId) => {
      if (functionName === "getPost") {
        return Promise.resolve(
          postId === PUBLICATION_ID
            ? buildPost(PUBLICATION_ID, EXISTING_ROOT)
            : buildPost(DELETED_ROOT)
        );
      }

      return postId === DELETED_ROOT
        ? Promise.reject(doesNotExistError())
        : Promise.resolve(EXISTING_ROOT);
    });

    await expect(
      readSocialPaymentFeeUnpayableReason({
        feedAddress: FEED,
        publicationId: PUBLICATION_ID,
        publicClient
      })
    ).resolves.toBe("post_tree_missing");
  });

  it("stays inconclusive on transport errors so the batch is not dropped", async () => {
    const publicClient = buildClient(() =>
      Promise.reject(new Error("rpc unavailable"))
    );

    await expect(
      readSocialPaymentFeeUnpayableReason({
        feedAddress: FEED,
        publicationId: PUBLICATION_ID,
        publicClient
      })
    ).resolves.toBeNull();
  });
});
