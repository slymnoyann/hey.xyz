import { describe, expect, it } from "vitest";
import { collectComposerThreadMentionContext } from "./collectComposerThreadAccounts";

describe("collectComposerThreadMentionContext", () => {
  it("collects comment and quote authors and skips the viewer", () => {
    const context = collectComposerThreadMentionContext({
      commentOn: {
        author: {
          address: "0x1",
          username: { localName: "ada", value: "lens/ada" }
        },
        commentOn: {
          author: {
            address: "0x2",
            username: { localName: "bob", value: "lens/bob" }
          }
        },
        mentions: [{ __typename: "AccountMention", account: "0x3" }]
      },
      quotedPost: {
        author: {
          address: "0x4",
          username: { localName: "cara", value: "lens/cara" }
        }
      },
      viewerAddress: "0x1"
    });

    expect(context.suggestions.map((item) => item.username)).toEqual([
      "bob",
      "cara"
    ]);
    expect(context.suggestions[0]?.source).toBe("thread");
    expect(context.mentionedAddresses).toEqual(["0x1", "0x3", "0x2", "0x4"]);
  });
});
