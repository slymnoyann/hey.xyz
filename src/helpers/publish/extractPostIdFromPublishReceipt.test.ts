import { describe, expect, it } from "vitest";
import { CONTRACTS } from "@/data/contracts";
import {
  extractPostIdFromPublishReceipt,
  extractPublishMetadataFromReceipt,
  HEY_APP_POST_PUBLISHED_TOPIC0,
  HEY_PUBLISH_FEED_REFERENCE_TOPIC0,
  LENS_FEED_POST_CREATED_TOPIC0
} from "@/helpers/publish/extractPostIdFromPublishReceipt";

describe("extractPostIdFromPublishReceipt", () => {
  const feedAddress = "0xcb5e109ffc0e15565082d78e68dddf2573703580";

  const buildReceipt = (postId: string) => ({
    logs: [
      {
        address: "0x100100000000000000000000000000000000000000",
        blockHash: "0x0",
        blockNumber: 1n,
        data: "0x",
        logIndex: 7,
        removed: false,
        topics: [
          HEY_PUBLISH_FEED_REFERENCE_TOPIC0,
          `0x000000000000000000000000${feedAddress.slice(2)}`
        ],
        transactionHash:
          "0x3d397e539d7917fc9f02e2c0756dc5d0336524954824b7c25ec28a30adbb859d",
        transactionIndex: 0
      },
      {
        address: CONTRACTS.app,
        blockHash: "0x0",
        blockNumber: 1n,
        data: `0x${BigInt(postId).toString(16).padStart(64, "0")}`,
        logIndex: 3,
        removed: false,
        topics: [HEY_APP_POST_PUBLISHED_TOPIC0],
        transactionHash:
          "0x3d397e539d7917fc9f02e2c0756dc5d0336524954824b7c25ec28a30adbb859d",
        transactionIndex: 0
      }
    ]
  });

  it("reads the Hey app post id stamp from a repost receipt", () => {
    const postId = "2155199206655975763410274401072952400";

    expect(extractPostIdFromPublishReceipt(buildReceipt(postId))).toBe(postId);
  });

  it("reads feed address from publish receipt metadata", () => {
    const postId = "2155199206655975763410274401072952400";

    expect(extractPublishMetadataFromReceipt(buildReceipt(postId))).toEqual({
      feedAddress: feedAddress.toLowerCase(),
      postId
    });
  });

  it("returns null when the Hey app stamp is missing", () => {
    expect(extractPostIdFromPublishReceipt({ logs: [] })).toBeNull();
  });

  const lensFeedLog = (postIdHex: string) => ({
    address: "0xe9247c91cd12bbc2ead2a2a1f883e6c98bc1532b",
    blockHash: "0x0",
    blockNumber: 1n,
    data: "0x",
    logIndex: 6,
    removed: false,
    topics: [
      LENS_FEED_POST_CREATED_TOPIC0,
      postIdHex,
      "0x00000000000000000000000058c5d09e4a0f08a67ea9ee8ceeb7ea55fbd821a3"
    ],
    transactionHash:
      "0x043420c7f68af5c504b1e562512266f9983ae56b20915eabc77bcf2bd0466cc8",
    transactionIndex: 0
  });

  it("reads a repost's id from the Lens feed PostCreated log when the Hey stamp is absent", () => {
    // Topics from a real repost receipt (no Hey app stamp in it).
    const receipt = {
      logs: [
        lensFeedLog(
          "0xc2c8e5b07c195f94bee0a9d80165577e12ba71d234e5578b2d8159395d9ad9f7"
        )
      ]
    };

    expect(extractPostIdFromPublishReceipt(receipt as never)).toBe(
      "88103647296042546831151388055045823860557490215760101671766198099864507308535"
    );
  });

  it("prefers the Hey app stamp over the Lens feed log", () => {
    const postId = "2155199206655975763410274401072952400";
    const receipt = buildReceipt(postId);
    receipt.logs.unshift(
      lensFeedLog(
        "0xc2c8e5b07c195f94bee0a9d80165577e12ba71d234e5578b2d8159395d9ad9f7"
      ) as never
    );

    expect(extractPostIdFromPublishReceipt(receipt)).toBe(postId);
  });
});
