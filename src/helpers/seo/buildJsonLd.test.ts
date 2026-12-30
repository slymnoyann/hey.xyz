import { describe, expect, it } from "vitest";
import {
  buildFaqPageJsonLd,
  buildGroupJsonLd,
  buildHomeJsonLd,
  buildHowToPageJsonLd,
  buildMarketingPageJsonLd,
  buildPostJsonLd,
  buildPostQuotesJsonLd,
  buildProfileJsonLd,
  compactJsonLd,
  resolveProfileSameAs
} from "./buildJsonLd";
import type { PostOgMedia } from "./buildPageMeta";

const textMedia = (overrides: Partial<PostOgMedia> = {}): PostOgMedia => ({
  hasContentMedia: false,
  image: "https://static.hey.xyz/images/default.png",
  images: [],
  imageTags: [],
  isSensitive: false,
  kind: "text",
  ...overrides
});

const isSocialMediaPostingType = (type: unknown): boolean => {
  if (type === "SocialMediaPosting") {
    return true;
  }

  return Array.isArray(type) && type.includes("SocialMediaPosting");
};

const collectSocialMediaPostings = (
  value: unknown,
  found: Record<string, unknown>[] = []
): Record<string, unknown>[] => {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectSocialMediaPostings(item, found);
    }
    return found;
  }

  if (!value || typeof value !== "object") {
    return found;
  }

  const record = value as Record<string, unknown>;
  if (isSocialMediaPostingType(record["@type"])) {
    found.push(record);
  }

  for (const entry of Object.values(record)) {
    collectSocialMediaPostings(entry, found);
  }

  return found;
};

const expectValidSocialMediaPostings = (jsonLd: unknown) => {
  const postings = collectSocialMediaPostings(jsonLd);
  expect(postings.length).toBeGreaterThan(0);

  for (const posting of postings) {
    const author = posting.author as Record<string, unknown> | undefined;
    expect(author, "author required").toBeTruthy();
    expect(author?.name, "author.name required").toEqual(expect.any(String));
    expect(String(author?.name).length).toBeGreaterThan(0);
    expect(posting.datePublished, "datePublished required").toEqual(
      expect.any(String)
    );

    const hasText =
      typeof posting.text === "string" && posting.text.trim().length > 0;
    const hasImage = posting.image != null;
    const hasVideo = posting.video != null;
    expect(hasText || hasImage || hasVideo, "text|image|video required").toBe(
      true
    );

    // Referenced parents must stay WebPage stubs — never incomplete SocialMediaPosting.
    for (const key of ["parentItem", "sharedContent"] as const) {
      const related = posting[key] as Record<string, unknown> | undefined;
      if (!related) {
        continue;
      }
      expect(isSocialMediaPostingType(related["@type"])).toBe(false);
    }
  }
};

describe("compactJsonLd", () => {
  it("removes empty values", () => {
    expect(
      compactJsonLd({
        a: 1,
        b: null,
        c: "",
        d: undefined,
        e: { f: null, g: "ok" }
      })
    ).toEqual({ a: 1, e: { g: "ok" } });
  });

  it("strips invalid unicode from JSON-LD strings", () => {
    expect(compactJsonLd({ text: "rocket \\ude80 here" })).toEqual({
      text: "rocket  here"
    });
  });
});

describe("buildHomeJsonLd", () => {
  it("includes Organization and WebSite without SearchAction", () => {
    const jsonLd = buildHomeJsonLd() as {
      "@graph": Array<Record<string, unknown>>;
    };
    const types = jsonLd["@graph"].map((node) => node["@type"]);

    expect(types).toContain("Organization");
    expect(types).toContain("WebSite");

    const website = jsonLd["@graph"].find(
      (node) => node["@type"] === "WebSite"
    );
    expect(website?.potentialAction).toBeUndefined();
    expect(website).toMatchObject({
      "@type": "WebSite",
      description:
        "Hey is a decentralized social media app where users post, interact, and earn through social payments on a permissionless onchain social graph.",
      name: "Hey",
      url: expect.stringContaining("hey.xyz")
    });
  });
});

describe("buildMarketingPageJsonLd", () => {
  it("builds WebPage for static marketing routes", () => {
    expect(
      buildMarketingPageJsonLd("/terms", "Terms • Hey", "Read the terms.")
    ).toMatchObject({
      "@type": "WebPage",
      description: "Read the terms.",
      name: "Terms • Hey",
      url: expect.stringContaining("/terms")
    });
  });
});

describe("buildFaqPageJsonLd", () => {
  it("builds FAQPage with Question entities", () => {
    const jsonLd = buildFaqPageJsonLd(
      "/social-payment",
      "Social Payment",
      "Earn",
      [{ answer: "You earn automatically.", question: "How do I earn?" }]
    ) as { "@graph": Array<Record<string, unknown>> };

    expect(
      jsonLd["@graph"].find((node) => node["@type"] === "FAQPage")
    ).toMatchObject({
      mainEntity: [
        {
          "@type": "Question",
          acceptedAnswer: {
            "@type": "Answer",
            text: "You earn automatically."
          },
          name: "How do I earn?"
        }
      ]
    });
  });
});

describe("buildHowToPageJsonLd", () => {
  it("builds HowTo with ordered steps", () => {
    const jsonLd = buildHowToPageJsonLd(
      "/how-it-works",
      "How Hey works",
      "Guide",
      [{ name: "Connect wallet", text: "Use an EVM wallet." }]
    ) as { "@graph": Array<Record<string, unknown>> };

    expect(
      jsonLd["@graph"].find((node) => node["@type"] === "HowTo")
    ).toMatchObject({
      step: [
        {
          "@type": "HowToStep",
          name: "Connect wallet",
          position: 1,
          text: "Use an EVM wallet."
        }
      ]
    });
  });
});

describe("buildPostJsonLd", () => {
  const author = {
    __typename: "Account" as const,
    address: "0xabc",
    metadata: { name: "Hey", picture: null },
    owner: "0xabc",
    username: {
      id: "1",
      localName: "hey",
      namespace: "lens/",
      value: "lens/hey"
    }
  };

  it("marks text posts with required SocialMediaPosting fields", () => {
    const post = {
      __typename: "Post" as const,
      author,
      id: "1",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "Hello **world**"
      },
      slug: "abc",
      stats: { bookmarks: 4, comments: 2, quotes: 3, reposts: 1, upvotes: 5 },
      timestamp: "2026-01-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/abc",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting).toMatchObject({
      dateCreated: "2026-01-01T00:00:00.000Z",
      dateModified: "2026-01-01T00:00:00.000Z",
      datePublished: "2026-01-01T00:00:00.000Z",
      identifier: "1",
      text: "Hello world",
      url: expect.stringContaining("/posts/abc")
    });
    expect(posting?.image).toBeUndefined();
    expect(posting?.thumbnailUrl).toBeUndefined();
    expect(posting?.author).toMatchObject({
      "@type": "Person",
      alternateName: "hey",
      identifier: "0xabc",
      name: "Hey"
    });
    expect(posting?.interactionStatistic).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          interactionType: "https://schema.org/LikeAction",
          userInteractionCount: 5
        }),
        expect.objectContaining({
          interactionType: "https://schema.org/ShareAction",
          name: "Shares",
          userInteractionCount: 4
        }),
        expect.objectContaining({
          interactionType: "https://schema.org/CommentAction",
          userInteractionCount: 2
        }),
        expect.objectContaining({
          interactionType: "https://schema.org/BookmarkAction",
          userInteractionCount: 4
        })
      ])
    );
    const webPage = jsonLd["@graph"].find(
      (node) => node["@type"] === "WebPage"
    );
    const breadcrumb = jsonLd["@graph"].find(
      (node) => node["@type"] === "BreadcrumbList"
    );
    expect(breadcrumb).toMatchObject({
      "@id": expect.stringContaining("/posts/abc#breadcrumb")
    });
    expect(webPage).toMatchObject({
      breadcrumb: { "@id": expect.stringContaining("/posts/abc#breadcrumb") }
    });
    expect(posting?.potentialAction).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          "@type": "CommentAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: expect.stringContaining("/posts/abc")
          }
        }),
        expect.objectContaining({
          "@type": "LikeAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: expect.stringContaining("/posts/abc")
          }
        }),
        expect.objectContaining({
          "@type": "ShareAction",
          name: "Repost",
          target: {
            "@type": "EntryPoint",
            urlTemplate: expect.stringContaining("/posts/abc")
          }
        })
      ])
    );
    expectValidSocialMediaPostings(jsonLd);
  });

  it("omits zero interaction counters", () => {
    const post = {
      __typename: "Post" as const,
      author,
      id: "zero-stats",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "Quiet post"
      },
      slug: "quiet",
      stats: { bookmarks: 0, comments: 0, quotes: 0, reposts: 0, upvotes: 2 },
      timestamp: "2026-01-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/quiet",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting?.commentCount).toBeUndefined();
    expect(posting?.interactionStatistic).toEqual([
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/LikeAction",
        userInteractionCount: 2
      }
    ]);
    expectValidSocialMediaPostings(jsonLd);
  });

  it("adds keywords, about terms, and Person mentions", () => {
    const post = {
      __typename: "Post" as const,
      author,
      id: "tagged",
      mentions: [
        {
          __typename: "AccountMention" as const,
          account: "0x1111111111111111111111111111111111111111",
          namespace: "0x1aA55B9042f08f45825dC4b651B64c9F98Af4615",
          replace: { from: "@lens/vitalik" }
        },
        {
          __typename: "GroupMention" as const,
          group: "0x2222222222222222222222222222222222222222",
          replace: {
            from: "#0x2222222222222222222222222222222222222222",
            to: "Builders"
          }
        }
      ],
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "gm @lens/vitalik #lens",
        tags: ["Lens"]
      },
      slug: "tagged",
      stats: { bookmarks: 0, comments: 1, quotes: 0, reposts: 0, upvotes: 1 },
      timestamp: "2026-01-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/tagged",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting?.keywords).toEqual(["lens"]);
    expect(posting?.about).toEqual([
      expect.objectContaining({
        "@type": "DefinedTerm",
        name: "#lens",
        url: expect.stringContaining("/search?q=")
      })
    ]);
    expect(posting?.mentions).toEqual([
      expect.objectContaining({
        "@type": "Person",
        identifier: "0x1111111111111111111111111111111111111111",
        name: "@vitalik",
        url: expect.stringContaining("/u/vitalik")
      }),
      expect.objectContaining({
        "@type": "Organization",
        identifier: "0x2222222222222222222222222222222222222222",
        name: "Builders",
        url: expect.stringContaining(
          "/g/0x2222222222222222222222222222222222222222"
        )
      })
    ]);
    expectValidSocialMediaPostings(jsonLd);
  });

  it("adds VoteAction when the post has a poll action", () => {
    const post = {
      __typename: "Post" as const,
      actions: [
        {
          __typename: "UnknownPostAction" as const,
          address: "0x0B9507487800F0c385A240199fDf1d79131E8e25"
        }
      ],
      author,
      id: "poll-1",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "Best snack?"
      },
      slug: "poll-1",
      stats: { bookmarks: 0, comments: 0, quotes: 0, reposts: 0, upvotes: 2 },
      timestamp: "2026-01-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/poll-1",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting?.potentialAction).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          "@type": "VoteAction",
          name: "Vote",
          target: {
            "@type": "EntryPoint",
            urlTemplate: expect.stringContaining("/posts/poll-1")
          }
        })
      ])
    );
    expectValidSocialMediaPostings(jsonLd);
  });

  it("models a Repost document as ShareAction of the original posting", () => {
    const originalAuthor = {
      __typename: "Account" as const,
      address: "0xdef",
      metadata: { name: "Vitalik", picture: null },
      owner: "0xdef",
      username: {
        id: "2",
        localName: "vitalik",
        namespace: "lens/",
        value: "lens/vitalik"
      }
    };
    const post = {
      __typename: "Repost" as const,
      author,
      id: "rt-1",
      repostOf: {
        __typename: "Post" as const,
        author: originalAuthor,
        id: "orig-1",
        metadata: {
          __typename: "TextOnlyMetadata" as const,
          content: "Original take"
        },
        slug: "original-slug",
        stats: { bookmarks: 0, comments: 0, quotes: 0, reposts: 1, upvotes: 2 },
        timestamp: "2026-05-01T00:00:00.000Z"
      },
      slug: "repost-slug",
      timestamp: "2026-05-02T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/repost-slug",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );
    const share = jsonLd["@graph"].find(
      (node) => node["@type"] === "ShareAction" && node.name === "Repost"
    );
    const webPage = jsonLd["@graph"].find(
      (node) => node["@type"] === "WebPage"
    );

    expect(posting).toMatchObject({
      author: expect.objectContaining({
        identifier: "0xdef",
        name: "Vitalik"
      }),
      identifier: "orig-1",
      text: "Original take",
      url: expect.stringContaining("/posts/original-slug")
    });
    expect(String(posting?.url ?? "")).not.toContain("/posts/repost-slug");
    expect(share).toMatchObject({
      "@id": expect.stringContaining("/posts/original-slug#repost-rt-1"),
      agent: expect.objectContaining({
        identifier: "0xabc",
        name: "Hey"
      }),
      object: { "@id": expect.stringContaining("/posts/original-slug#post") },
      startTime: "2026-05-02T00:00:00.000Z"
    });
    expect(webPage).toMatchObject({
      mainEntity: {
        "@id": expect.stringContaining("/posts/original-slug#post")
      },
      url: expect.stringContaining("/posts/repost-slug")
    });
    expectValidSocialMediaPostings(jsonLd);
  });

  it("adds VideoObject for video posts", () => {
    const post = {
      __typename: "Post" as const,
      author,
      id: "2",
      metadata: {
        __typename: "VideoMetadata" as const,
        content: "Watch this",
        video: {
          cover: "https://example.com/cover.jpg",
          item: "https://example.com/video.mp4"
        }
      },
      slug: "vid",
      timestamp: "2026-02-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(post as never, "/posts/vid", {
      contentImage: "https://example.com/cover.jpg",
      durationSeconds: 114,
      hasContentMedia: true,
      image: "https://example.com/cover.jpg",
      images: ["https://example.com/cover.jpg"],
      imageTags: [],
      isSensitive: false,
      kind: "video",
      video: "https://example.com/video.mp4",
      videoHeight: 1280,
      videoWidth: 720
    }) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting?.video).toMatchObject({
      "@id": expect.stringContaining("/posts/vid#video"),
      "@type": "VideoObject",
      contentUrl: "https://example.com/video.mp4",
      description: expect.any(String),
      duration: "PT1M54S",
      embedUrl: expect.stringContaining("/embed/posts/vid"),
      height: 1280,
      name: expect.any(String),
      thumbnailUrl: "https://example.com/cover.jpg",
      uploadDate: "2026-02-01T00:00:00.000Z",
      width: 720
    });
    expect(posting?.image).toMatchObject({
      "@type": "ImageObject",
      contentUrl: "https://example.com/cover.jpg",
      copyrightNotice: "Hey",
      creator: expect.objectContaining({
        "@type": "Person",
        name: "Hey",
        url: expect.stringContaining("/u/hey")
      }),
      creditText: "Hey (@hey)",
      license: expect.stringContaining("/copyright")
    });
    expect(posting?.thumbnailUrl).toBe("https://example.com/cover.jpg");
    expect(posting?.identifier).toBe("2");
    expect(
      jsonLd["@graph"].find((node) => node["@type"] === "WebPage")
    ).toMatchObject({
      video: { "@id": expect.stringContaining("/posts/vid#video") }
    });
    expectValidSocialMediaPostings(jsonLd);
  });

  it("uses the og content image URL for ImageObject", () => {
    const post = {
      __typename: "Post" as const,
      author,
      id: "2b",
      metadata: {
        __typename: "ImageMetadata" as const,
        content: "A photo",
        image: { item: "https://example.com/photo.jpg" }
      },
      slug: "photo-post",
      timestamp: "2026-02-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(post as never, "/posts/photo-post", {
      contentImage: "https://example.com/og-1200.jpg",
      hasContentMedia: true,
      image: "https://example.com/og-1200.jpg",
      images: ["https://example.com/og-1200.jpg"],
      imageTags: [],
      isSensitive: false,
      kind: "image",
      visibleContentImage: "https://example.com/visible-1000.webp"
    }) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting?.image).toMatchObject({
      contentUrl: "https://example.com/og-1200.jpg",
      creditText: "Hey (@hey)",
      license: expect.stringContaining("/copyright")
    });
    expectValidSocialMediaPostings(jsonLd);
  });

  it("marks comments with Comment type and parentItem", () => {
    const post = {
      __typename: "Post" as const,
      author,
      commentOn: { slug: "parent-slug" },
      id: "3",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "A reply"
      },
      root: { slug: "root-slug" },
      slug: "comment-slug",
      timestamp: "2026-03-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/comment-slug",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find((node) =>
      Array.isArray(node["@type"])
        ? node["@type"].includes("Comment")
        : node["@type"] === "Comment"
    );

    expect(posting).toMatchObject({
      "@type": ["Comment", "SocialMediaPosting"],
      author: { "@type": "Person", name: "Hey" },
      datePublished: "2026-03-01T00:00:00.000Z",
      isPartOf: expect.arrayContaining([
        { "@id": expect.stringContaining("/#website") },
        expect.stringContaining("/posts/root-slug")
      ]),
      parentItem: {
        "@type": "WebPage",
        url: expect.stringContaining("/posts/parent-slug")
      }
    });
    expectValidSocialMediaPostings(jsonLd);
  });

  it("embeds relevant reply comments in comment[]", () => {
    const post = {
      __typename: "Post" as const,
      author,
      id: "10",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "Parent post"
      },
      slug: "parent-post",
      stats: { comments: 2, reposts: 0, upvotes: 1 },
      timestamp: "2026-03-01T00:00:00.000Z"
    };
    const replies = [
      {
        __typename: "Post" as const,
        author,
        id: "11",
        isDeleted: false,
        metadata: {
          __typename: "TextOnlyMetadata" as const,
          content: "First reply"
        },
        slug: "reply-1",
        stats: { bookmarks: 0, comments: 1, quotes: 0, reposts: 0, upvotes: 4 },
        timestamp: "2026-03-01T01:00:00.000Z"
      },
      {
        __typename: "Post" as const,
        author,
        id: "12",
        isDeleted: true,
        metadata: {
          __typename: "TextOnlyMetadata" as const,
          content: "Deleted reply"
        },
        slug: "reply-deleted",
        timestamp: "2026-03-01T02:00:00.000Z"
      },
      {
        __typename: "Post" as const,
        author,
        id: "13",
        isDeleted: false,
        metadata: {
          __typename: "TextOnlyMetadata" as const,
          content: "Second reply"
        },
        slug: "reply-2",
        timestamp: "2026-03-01T03:00:00.000Z"
      }
    ];

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/parent-post",
      textMedia(),
      { comments: replies as never }
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting).toMatchObject({
      comment: [
        expect.objectContaining({
          "@type": ["Comment", "SocialMediaPosting"],
          dateCreated: "2026-03-01T01:00:00.000Z",
          dateModified: "2026-03-01T01:00:00.000Z",
          interactionStatistic: expect.arrayContaining([
            expect.objectContaining({
              interactionType: "https://schema.org/LikeAction",
              userInteractionCount: 4
            }),
            expect.objectContaining({
              interactionType: "https://schema.org/CommentAction",
              userInteractionCount: 1
            })
          ]),
          text: "First reply",
          url: expect.stringContaining("/posts/reply-1")
        }),
        expect.objectContaining({
          "@type": ["Comment", "SocialMediaPosting"],
          text: "Second reply",
          url: expect.stringContaining("/posts/reply-2")
        })
      ]
    });
    expectValidSocialMediaPostings(jsonLd);
  });

  it("marks quotes with sharedContent", () => {
    const post = {
      __typename: "Post" as const,
      author,
      id: "4",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "Quoted take"
      },
      quoteOf: { slug: "quoted-slug" },
      slug: "quote-slug",
      timestamp: "2026-04-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/quote-slug",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );

    expect(posting).toMatchObject({
      author: { "@type": "Person", name: "Hey" },
      datePublished: "2026-04-01T00:00:00.000Z",
      isBasedOn: expect.stringContaining("/posts/quoted-slug"),
      sharedContent: {
        "@type": "WebPage",
        url: expect.stringContaining("/posts/quoted-slug")
      }
    });
    expectValidSocialMediaPostings(jsonLd);
  });

  it("links group posts to the group like a community thread", () => {
    const groupAddress = "0x1111111111111111111111111111111111111111";
    const post = {
      __typename: "Post" as const,
      author,
      feed: {
        address: "0x2222222222222222222222222222222222222222",
        group: {
          address: groupAddress,
          metadata: { name: "Movies" }
        }
      },
      id: "5",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "About Kingdom of Heaven"
      },
      slug: "group-post",
      stats: { comments: 4, reposts: 0, upvotes: 1 },
      timestamp: "2026-05-01T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/group-post",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find((node) =>
      Array.isArray(node["@type"])
        ? node["@type"].includes("DiscussionForumPosting")
        : false
    );
    const groupNode = jsonLd["@graph"].find(
      (node) => node["@type"] === "Organization"
    );
    const breadcrumb = jsonLd["@graph"].find(
      (node) => node["@type"] === "BreadcrumbList"
    ) as { itemListElement?: Array<Record<string, unknown>> };

    expect(posting).toMatchObject({
      "@type": ["SocialMediaPosting", "DiscussionForumPosting"],
      commentCount: 4,
      isPartOf: [
        { "@id": expect.stringContaining("/#website") },
        { "@id": expect.stringContaining(`/g/${groupAddress}#page`) }
      ]
    });
    expect(groupNode).toMatchObject({
      "@id": expect.stringContaining(`/g/${groupAddress}#group`),
      name: "Movies",
      url: expect.stringContaining(`/g/${groupAddress}`)
    });
    expect(breadcrumb?.itemListElement?.[1]).toMatchObject({
      item: expect.stringContaining(`/g/${groupAddress}`),
      name: "Movies"
    });
    expect(
      jsonLd["@graph"].find((node) => node["@type"] === "CollectionPage")
    ).toMatchObject({
      "@id": expect.stringContaining(`/g/${groupAddress}#page`)
    });
    expectValidSocialMediaPostings(jsonLd);
  });

  it("does not mark group quotes as DiscussionForumPosting", () => {
    const groupAddress = "0x1111111111111111111111111111111111111111";
    const post = {
      __typename: "Post" as const,
      author,
      feed: {
        address: "0x2222222222222222222222222222222222222222",
        group: {
          address: groupAddress,
          metadata: { name: "Movies" }
        }
      },
      id: "6",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "Quoting in the group"
      },
      quoteOf: { slug: "quoted-slug" },
      slug: "group-quote",
      timestamp: "2026-05-02T00:00:00.000Z"
    };

    const jsonLd = buildPostJsonLd(
      post as never,
      "/posts/group-quote",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    const posting = jsonLd["@graph"].find(
      (node) => node["@type"] === "SocialMediaPosting"
    );
    const forum = jsonLd["@graph"].find((node) =>
      Array.isArray(node["@type"])
        ? node["@type"].includes("DiscussionForumPosting")
        : false
    );

    expect(posting?.["@type"]).toBe("SocialMediaPosting");
    expect(forum).toBeUndefined();
    expectValidSocialMediaPostings(jsonLd);
  });
});

describe("buildPostQuotesJsonLd", () => {
  it("builds CollectionPage about the parent post", () => {
    const author = {
      __typename: "Account" as const,
      address: "0xabc",
      metadata: { name: "Hey", picture: null },
      owner: "0xabc",
      username: {
        id: "1",
        localName: "hey",
        namespace: "lens/",
        value: "lens/hey"
      }
    };
    const post = {
      __typename: "Post" as const,
      author,
      id: "1",
      metadata: {
        __typename: "TextOnlyMetadata" as const,
        content: "Root post"
      },
      slug: "abc",
      stats: { comments: 1, quotes: 4, reposts: 0, upvotes: 2 },
      timestamp: "2026-01-01T00:00:00.000Z"
    };

    const jsonLd = buildPostQuotesJsonLd(
      post as never,
      "/posts/abc/quotes",
      textMedia()
    ) as { "@graph": Array<Record<string, unknown>> };

    expect(
      jsonLd["@graph"].find((node) => node["@type"] === "CollectionPage")
    ).toMatchObject({
      about: { "@id": expect.stringContaining("/posts/abc#post") },
      breadcrumb: {
        "@id": expect.stringContaining("/posts/abc/quotes#breadcrumb")
      },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: 4
      },
      name: "Quotes of hey",
      url: expect.stringContaining("/posts/abc/quotes")
    });
    expectValidSocialMediaPostings(jsonLd);
  });
});

describe("buildProfileJsonLd", () => {
  it("builds ProfilePage graph with X-parity Person fields", () => {
    const account = {
      __typename: "Account" as const,
      address: "0xabc",
      createdAt: "2024-01-01T00:00:00.000Z",
      metadata: {
        attributes: [
          { key: "website", value: "https://example.com" },
          { key: "x", value: "heyxyz" },
          { key: "location", value: "Istanbul" }
        ],
        bio: "Builder",
        name: "Hey",
        picture: "https://example.com/avatar.png"
      },
      owner: "0xabc",
      rules: { anyOf: [], required: [] },
      username: {
        id: "1",
        localName: "hey",
        namespace: "lens/",
        value: "lens/hey"
      }
    };

    const feedPosts = [
      {
        __typename: "Post" as const,
        author: account,
        id: "post-1",
        isDeleted: false,
        metadata: {
          __typename: "TextOnlyMetadata" as const,
          content: "Hello from Hey"
        },
        slug: "0xabc-1",
        stats: { comments: 1, quotes: 0, reposts: 2, upvotes: 3 },
        timestamp: "2024-06-01T12:00:00.000Z"
      },
      {
        __typename: "Post" as const,
        author: account,
        id: "post-empty",
        isDeleted: false,
        metadata: {
          __typename: "TextOnlyMetadata" as const,
          content: ""
        },
        slug: "0xabc-empty",
        stats: { comments: 0, quotes: 0, reposts: 0, upvotes: 0 },
        timestamp: "2024-06-02T12:00:00.000Z"
      },
      {
        __typename: "Repost" as const,
        id: "repost-1",
        isDeleted: false,
        repostOf: {
          __typename: "Post" as const,
          author: {
            __typename: "Account" as const,
            address: "0xdef",
            metadata: { name: "Vitalik", picture: null },
            owner: "0xdef",
            username: {
              id: "2",
              localName: "vitalik",
              namespace: "lens/",
              value: "lens/vitalik"
            }
          },
          id: "orig-1",
          isDeleted: false,
          metadata: {
            __typename: "TextOnlyMetadata" as const,
            content: "Original post"
          },
          slug: "vitalik-1",
          stats: { comments: 4, quotes: 1, reposts: 8, upvotes: 20 },
          timestamp: "2024-05-01T12:00:00.000Z"
        },
        timestamp: "2024-06-03T12:00:00.000Z"
      }
    ];

    const jsonLd = buildProfileJsonLd(
      account as never,
      "/u/hey",
      "https://example.com/avatar.png",
      {
        comments: 3,
        followers: 10,
        following: 2,
        posts: 5,
        quotes: 1,
        reactions: 42,
        reposts: 4
      },
      { isVerified: true, posts: feedPosts as never }
    );

    expect(jsonLd).toMatchObject({
      "@graph": expect.arrayContaining([
        expect.objectContaining({
          "@type": "Organization",
          name: "Hey"
        }),
        expect.objectContaining({
          "@type": "WebSite",
          name: "Hey"
        }),
        expect.objectContaining({
          "@type": "ProfilePage",
          breadcrumb: expect.objectContaining({
            "@id": expect.stringContaining("/u/hey#breadcrumb"),
            "@type": "BreadcrumbList"
          }),
          dateCreated: "2024-01-01T00:00:00.000Z",
          dateModified: "2024-01-01T00:00:00.000Z",
          hasPart: expect.arrayContaining([
            expect.objectContaining({
              "@type": "SocialMediaPosting",
              author: expect.objectContaining({
                name: "Hey"
              }),
              text: "Hello from Hey"
            }),
            expect.objectContaining({
              "@type": "ShareAction",
              agent: expect.objectContaining({
                name: "Hey"
              }),
              name: "Repost",
              object: expect.objectContaining({
                "@type": "SocialMediaPosting",
                author: expect.objectContaining({ name: "Vitalik" }),
                text: "Original post"
              })
            })
          ]),
          isPartOf: expect.objectContaining({
            "@id": expect.stringContaining("/#website")
          }),
          mainEntity: expect.objectContaining({
            "@type": "Person",
            additionalName: "hey",
            agentInteractionStatistic: expect.arrayContaining([
              expect.objectContaining({
                interactionType: "https://schema.org/WriteAction",
                name: "Posts",
                userInteractionCount: 5
              }),
              expect.objectContaining({
                interactionType: "https://schema.org/WriteAction",
                name: "Comments",
                userInteractionCount: 3
              }),
              expect.objectContaining({
                interactionType: "https://schema.org/WriteAction",
                name: "Quotes",
                userInteractionCount: 1
              }),
              expect.objectContaining({
                interactionType: "https://schema.org/ShareAction",
                name: "Reposts",
                userInteractionCount: 4
              }),
              expect.objectContaining({
                interactionType: "https://schema.org/FollowAction",
                name: "Following",
                userInteractionCount: 2
              })
            ]),
            alternateName: "hey",
            description: "Builder",
            disambiguatingDescription: "verified",
            homeLocation: { "@type": "Place", name: "Istanbul" },
            identifier: "0xabc",
            image: expect.objectContaining({
              "@type": "ImageObject",
              contentUrl: "https://example.com/avatar.png",
              url: "https://example.com/avatar.png"
            }),
            interactionStatistic: expect.arrayContaining([
              expect.objectContaining({
                interactionType: "https://schema.org/FollowAction",
                name: "Followers",
                userInteractionCount: 10
              }),
              expect.objectContaining({
                interactionType: "https://schema.org/LikeAction",
                name: "Likes",
                userInteractionCount: 42
              })
            ]),
            name: "Hey",
            owns: expect.objectContaining({
              "@type": "Collection",
              collectionSize: 5,
              hasPart: expect.arrayContaining([
                { "@id": expect.stringContaining("/posts/0xabc-1#post") },
                { "@id": expect.stringContaining("/posts/0xabc-empty#post") }
              ]),
              name: "Posts"
            }),
            reviewedBy: expect.objectContaining({
              "@type": "Organization",
              name: "Hey",
              url: expect.stringContaining("hey.xyz")
            }),
            sameAs: ["https://example.com/", "https://x.com/heyxyz"]
          }),
          potentialAction: expect.objectContaining({
            "@type": "FollowAction",
            target: expect.stringContaining("/u/hey")
          }),
          publisher: expect.objectContaining({
            "@id": expect.stringContaining("/#organization")
          })
        })
      ])
    });
    expectValidSocialMediaPostings(jsonLd);

    const originalPosting = collectSocialMediaPostings(jsonLd).find(
      (posting) => posting.text === "Original post"
    );
    expect(originalPosting?.author).toMatchObject({ name: "Vitalik" });
    expect(originalPosting?.author).not.toMatchObject({ name: "Hey" });

    const profilePage = (
      jsonLd as { "@graph": Array<Record<string, unknown>> }
    )["@graph"].find((node) => node["@type"] === "ProfilePage");
    const ownsHasPart = (
      (profilePage?.mainEntity as Record<string, unknown> | undefined)?.owns as
        | Record<string, unknown>
        | undefined
    )?.hasPart as Array<Record<string, unknown>>;
    expect(
      ownsHasPart.every(
        (item) =>
          Object.keys(item).length === 1 && typeof item["@id"] === "string"
      )
    ).toBe(true);
    expect(
      ownsHasPart.some((item) => String(item["@id"]).includes("#repost-"))
    ).toBe(false);
  });
});

describe("buildGroupJsonLd", () => {
  it("builds a CollectionPage hub with members and recent posts", () => {
    const groupAddress = "0x1111111111111111111111111111111111111111";
    const group = {
      __typename: "Group" as const,
      address: groupAddress,
      metadata: {
        description: "Film talk",
        icon: null,
        name: "Movies"
      },
      timestamp: "2024-01-01T00:00:00.000Z"
    };
    const author = {
      __typename: "Account" as const,
      address: "0xabc",
      metadata: { name: "Hey", picture: null },
      owner: "0xabc",
      username: {
        id: "1",
        localName: "hey",
        namespace: "lens/",
        value: "lens/hey"
      }
    };
    const posts = [
      {
        __typename: "Post" as const,
        author,
        id: "p1",
        metadata: {
          __typename: "TextOnlyMetadata" as const,
          content: "Kingdom of Heaven thoughts"
        },
        slug: "group-hub-post",
        stats: { comments: 4, reposts: 0, upvotes: 1 },
        timestamp: "2026-05-01T00:00:00.000Z"
      }
    ];

    const jsonLd = buildGroupJsonLd(
      group as never,
      `/g/${groupAddress}`,
      undefined,
      { members: 1234, posts: posts as never }
    ) as { "@graph": Array<Record<string, unknown>> };

    const organization = jsonLd["@graph"].find(
      (node) =>
        node["@type"] === "Organization" &&
        String(node["@id"] ?? "").includes("#group")
    );
    const page = jsonLd["@graph"].find(
      (node) => node["@type"] === "CollectionPage"
    );
    const posting = jsonLd["@graph"].find((node) =>
      Array.isArray(node["@type"])
        ? node["@type"].includes("DiscussionForumPosting")
        : node["@type"] === "SocialMediaPosting"
    );

    expect(organization).toMatchObject({
      interactionStatistic: {
        interactionType: "https://schema.org/JoinAction",
        name: "Members",
        userInteractionCount: 1234
      },
      name: "Movies"
    });
    expect(page).toMatchObject({
      mainEntity: {
        "@type": "ItemList",
        itemListElement: [
          expect.objectContaining({
            url: expect.stringContaining("/posts/group-hub-post")
          })
        ],
        numberOfItems: 1
      },
      name: "Movies"
    });
    expect(posting).toBeUndefined();
  });
});

describe("resolveProfileSameAs", () => {
  it("normalizes website and x attributes", () => {
    expect(
      resolveProfileSameAs([
        { key: "website", value: "hey.xyz" },
        { key: "x", value: "@heyxyz" }
      ] as never)
    ).toEqual(["https://hey.xyz/", "https://x.com/heyxyz"]);
  });

  it("accepts x.com and twitter.com profile URLs", () => {
    expect(
      resolveProfileSameAs([
        { key: "x", value: "https://twitter.com/heyxyz" }
      ] as never)
    ).toEqual(["https://x.com/heyxyz"]);
    expect(
      resolveProfileSameAs([{ key: "x", value: "x.com/heyxyz" }] as never)
    ).toEqual(["https://x.com/heyxyz"]);
  });

  it("omits invalid website and x values from sameAs", () => {
    expect(
      resolveProfileSameAs([
        { key: "website", value: "example" },
        { key: "x", value: "my handle" }
      ] as never)
    ).toEqual([]);
    expect(
      resolveProfileSameAs([
        { key: "website", value: "/relative" },
        { key: "x", value: "https://github.com/foo" }
      ] as never)
    ).toEqual([]);
    expect(
      resolveProfileSameAs([
        { key: "website", value: "ftp://files.example.com" },
        { key: "x", value: "vitalik.eth" }
      ] as never)
    ).toEqual([]);
    expect(
      resolveProfileSameAs([
        { key: "website", value: "." },
        { key: "x", value: "https://x.com/" }
      ] as never)
    ).toEqual([]);
  });

  it("keeps a valid website when x is invalid", () => {
    expect(
      resolveProfileSameAs([
        { key: "website", value: "https://example.com" },
        { key: "x", value: "not a handle" }
      ] as never)
    ).toEqual(["https://example.com/"]);
  });
});
