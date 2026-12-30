import { describe, expect, it } from "vitest";
import {
  buildAccountAuthIntent,
  buildPostAuthIntent
} from "@/helpers/buildGuestAuthIntent";
import type { PostFragment } from "@/indexer/generated";
import type { AccountLike } from "@/types/lensFragments";

describe("buildGuestAuthIntent", () => {
  it("strips bold, italic, and link markdown from post auth preview", () => {
    const post = {
      author: {
        address: "0x1234567890abcdef1234567890abcdef12345678",
        metadata: { name: "OnChainGM" },
        username: { localName: "onchaingm", value: "lens/onchaingm" }
      },
      id: "post-1",
      mentions: [],
      metadata: {
        __typename: "TextOnlyMetadata",
        content:
          "**The December Leaderboard is live on OnChainGM 🏆** $1,500 USDC pool for [Top 15](https://hey.xyz)"
      }
    } as unknown as PostFragment;

    const intent = buildPostAuthIntent(post, "like");
    expect(intent.preview?.text).not.toContain("**");
    expect(intent.preview?.text).not.toContain("[Top 15]");
    expect(intent.preview?.text).toContain(
      "The December Leaderboard is live on OnChainGM 🏆"
    );
  });

  it("strips markdown from account bio in auth preview", () => {
    const account = {
      address: "0x1234567890abcdef1234567890abcdef12345678",
      metadata: {
        bio: "**Building** _cool_ things at [Hey](https://hey.xyz)",
        name: "OnChainGM"
      },
      username: { localName: "onchaingm", value: "lens/onchaingm" }
    } as unknown as AccountLike;

    const intent = buildAccountAuthIntent(account, "follow");
    expect(intent.preview?.text).toBe("Building cool things at Hey");
  });
});
