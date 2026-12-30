import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  buildPostEmbedSnippet,
  buildPostSharePayload
} from "@/helpers/buildPostSharePayload";
import type { PostFragment } from "@/indexer/generated";

beforeAll(() => {
  vi.stubGlobal("location", { origin: "https://hey.xyz" });
});

afterAll(() => {
  vi.unstubAllGlobals();
});

const makePost = (overrides: Record<string, unknown> = {}): PostFragment =>
  ({
    author: {
      address: "0x1234567890abcdef1234567890abcdef12345678",
      metadata: { name: "OnChainGM" },
      username: {
        localName: "onchaingm",
        value: "lens/onchaingm"
      }
    },
    mentions: [],
    metadata: {
      __typename: "TextOnlyMetadata",
      content: "Hello world 🏆"
    },
    slug: "165029example000001",
    ...overrides
  }) as unknown as PostFragment;

describe("buildPostSharePayload", () => {
  it("builds a clean payload for emoji-rich markdown posts", () => {
    const post = makePost({
      metadata: {
        __typename: "TextOnlyMetadata",
        content:
          "**The December Leaderboard** is live on OnChainGM 🏆\n\n$1,500 USDC pool for the Top 15 🥇 $500 🥈 $350 🥉 $200"
      }
    });
    const payload = buildPostSharePayload(post);

    expect(payload.title).toBe("OnChainGM • Hey");
    expect(payload.url).toMatch(/\/posts\/165029example000001$/);
    expect(payload.text).toContain("🏆");
    expect(payload.text).toContain("🥇");
    expect(payload.text).not.toContain("**");
    expect(payload.text).not.toContain("\uFFFD");
  });

  it("falls back to @handle on Hey when content is empty (image-only post)", () => {
    const post = makePost({
      metadata: {
        __typename: "ImageMetadata",
        content: "",
        image: { item: "https://example.com/photo.jpg" }
      }
    });
    const payload = buildPostSharePayload(post);

    expect(payload.text).toBe("@onchaingm on Hey");
  });

  it("falls back to @handle on Hey when content strips down to empty text", () => {
    const post = makePost({
      metadata: {
        __typename: "TextOnlyMetadata",
        content: "![sticker](https://example.com/sticker.png)"
      }
    });
    const payload = buildPostSharePayload(post);

    expect(payload.text).toBe("sticker");

    const emptyMarkdownPost = makePost({
      metadata: {
        __typename: "TextOnlyMetadata",
        content: "![](https://example.com/sticker.png)"
      }
    });
    expect(buildPostSharePayload(emptyMarkdownPost).text).toBe(
      "@onchaingm on Hey"
    );
  });

  it("uses article title when article content is empty", () => {
    const post = makePost({
      metadata: {
        __typename: "ArticleMetadata",
        content: "",
        title: "Deep Dive into Tokenized Stocks 📈"
      }
    });

    expect(buildPostSharePayload(post).text).toBe(
      "Deep Dive into Tokenized Stocks 📈"
    );
  });

  it("builds valid embed code snippet", () => {
    const snippet = buildPostEmbedSnippet("165029example000001", "dark");

    expect(snippet).toContain('data-hey-post="165029example000001"');
    expect(snippet).toContain('data-theme="dark"');
    expect(snippet).toContain("https://hey.xyz/posts/165029example000001");
  });
});
