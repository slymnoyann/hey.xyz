import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { resolvePreparedDiscoverLcpImage } from "@/helpers/preloadPreparedDiscoverLcp";
import { resolvePostLcpImage } from "@/helpers/resolvePostLcpImage";
import { resolvePreparedLcpPost } from "@/helpers/resolvePreparedLcpPost";
import type { AnyPostFragment } from "@/indexer/generated";

const LONG_CONTENT = "This is a long enough caption for the highlights feed. "
  .repeat(4)
  .trim();
const SHORT_CONTENT = "gm";

const groveUri = (seed: string): string =>
  `https://api.grove.storage/${seed.repeat(64).slice(0, 64)}`;

interface MockPostOptions {
  author?: string;
  content?: string;
  hasImage?: boolean;
  id: string;
  upvotes?: number;
}

const makePost = ({
  author = "0xauthor",
  content = LONG_CONTENT,
  hasImage = true,
  id,
  upvotes = 20
}: MockPostOptions): AnyPostFragment =>
  ({
    __typename: "Post",
    app: { address: HEY_APP },
    author: { address: author },
    id,
    metadata: {
      __typename: "ImageMetadata",
      attributes: [],
      content,
      image: hasImage
        ? {
            height: 1200,
            item: groveUri(id),
            width: 1600
          }
        : null
    },
    rules: { anyOf: [], required: [] },
    stats: {
      bookmarks: 0,
      comments: 0,
      downvotes: 0,
      quotes: 0,
      reposts: 0,
      tips: 0,
      upvotes
    }
  }) as unknown as AnyPostFragment;

const makeRepost = (id: string, target: AnyPostFragment): AnyPostFragment =>
  ({
    __typename: "Repost",
    app: { address: HEY_APP },
    author: { address: "0xreposter" },
    id,
    repostOf: target
  }) as unknown as AnyPostFragment;

describe("resolvePreparedLcpPost", () => {
  it("returns the first painted post that carries an image", () => {
    const first = makePost({ id: "aaa" });
    const second = makePost({ id: "bbb" });

    expect(resolvePreparedLcpPost([first, second])?.id).toBe("aaa");
  });

  it("skips posts without media", () => {
    const textOnly = makePost({ hasImage: false, id: "aaa" });
    const withImage = makePost({ id: "bbb" });

    expect(resolvePreparedLcpPost([textOnly, withImage])?.id).toBe("bbb");
  });

  it("prefers a first-row link preview over a later attachment", () => {
    const linkOnly = {
      ...makePost({ hasImage: false, id: "aaa" }),
      metadata: {
        __typename: "TextOnlyMetadata",
        attributes: [],
        content: `${LONG_CONTENT}\n\nhttps://www.bbc.com/news/articles/example`
      }
    } as unknown as AnyPostFragment;
    const withImage = makePost({ id: "bbb" });

    expect(resolvePreparedLcpPost([linkOnly, withImage])?.id).toBe("aaa");
    expect(resolvePostLcpImage(linkOnly)?.kind).toBe("link-preview");
  });

  it("skips posts below the engagement threshold", () => {
    const weak = makePost({ id: "aaa", upvotes: 0 });
    const strong = makePost({ id: "bbb" });

    expect(resolvePreparedLcpPost([weak, strong])?.id).toBe("bbb");
  });

  it("skips low-substance posts", () => {
    const thin = makePost({ content: SHORT_CONTENT, id: "aaa" });
    const solid = makePost({ id: "bbb" });

    expect(resolvePreparedLcpPost([thin, solid])?.id).toBe("bbb");
  });

  it("moves suppressed authors behind everyone else", () => {
    const suppressed = makePost({ author: "0xbad", id: "aaa" });
    const allowed = makePost({ author: "0xgood", id: "bbb" });
    const result = resolvePreparedLcpPost([suppressed, allowed], {
      suppressedAuthorAddresses: new Set(["0xbad"])
    });

    expect(result?.id).toBe("bbb");
  });

  it("resolves the painted post out of a collapsed repost row", () => {
    const target = makePost({ id: "aaa" });
    const first = makeRepost("rep1", target);
    const second = makeRepost("rep2", target);

    expect(resolvePreparedLcpPost([first, second])?.id).toBe("aaa");
  });

  it("preloads the filtered image, not the raw first row", () => {
    const textOnly = makePost({ hasImage: false, id: "aaa" });
    const withImage = makePost({ id: "bbb" });

    expect(resolvePreparedDiscoverLcpImage([textOnly, withImage])).toEqual(
      resolvePostLcpImage(withImage)
    );
  });

  it("returns null when nothing survives the pipeline", () => {
    expect(resolvePreparedLcpPost([])).toBeNull();
    expect(
      resolvePreparedLcpPost([makePost({ hasImage: false, id: "aaa" })])
    ).toBeNull();
  });
});
