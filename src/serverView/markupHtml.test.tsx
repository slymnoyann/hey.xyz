import { ApolloClient, ApolloProvider, InMemoryCache } from "@apollo/client";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import Markup from "@/components/Shared/Markup";
import type { PostMentionFragment } from "@/indexer/generated";
import { markupHtml } from "./markupHtml";

const client = new ApolloClient({ cache: new InMemoryCache() });

const react = (
  content: string,
  keepInlineEmphasis: boolean,
  options: { linkPreviewUrl?: string; mentions?: PostMentionFragment[] } = {}
): string => {
  const html = renderToStaticMarkup(
    <ApolloProvider client={client}>
      <MemoryRouter>
        <Markup
          className="x"
          keepInlineEmphasis={keepInlineEmphasis}
          {...options}
        >
          {content}
        </Markup>
      </MemoryRouter>
    </ApolloProvider>
  );

  return html
    .replace(/^<div class="x">/, "")
    .replace(/<\/div>$/, "")
    .replace(/<br\/>/g, "<br>")
    .replace(/<img([^>]*)\/>/g, "<img$1>");
};

const CORPUS = [
  "plain text",
  "I made the JUMP. 4,421 JUMP, blue pill. <https://checker.jumper.xyz>",
  "line one\nline two\n\nnew paragraph",
  "first\n\n\n\nafter blank lines",
  "**bold** and *italic* and ~~gone~~ and `code`",
  "snake_case_name and __strong__",
  "#hashtag and #Çay and $ETH and $1,000",
  "visit https://example.com/a/very/long/path/that/keeps/going/on/and/on?x=1#frag now",
  "hey.xyz/posts/abc and https://hey.xyz/u/someone",
  "- one\n- two\n\n1. first\n2. second",
  "> quoted\n# Heading text",
  "escaped \\*star\\* and \\#tag",
  "[label](https://example.org) and ![e](https://example.org/x.png)",
  "end with link https://a.io .",
  "emoji 😀 and astral 𝒜 text",
  "&amp; entities &lt;b&gt;"
];

const CARD = "https://decrypt.co/1/most-hyped-crypto-projects";

const MENTIONS = [
  {
    __typename: "AccountMention",
    account: "0x1014000000000000000000000000000000000014",
    namespace: "0x1aA55B9042f08f45825dC4b651B64c9F98Af4615",
    replace: {
      __typename: "MentionReplace",
      from: "@lens/hey",
      to: "@lens/hey"
    }
  }
] as unknown as PostMentionFragment[];

describe("markupHtml with what a post brings along", () => {
  for (const content of [
    `A headline.\n\nWhat it says.\n\n${CARD}`,
    `A headline.\n${CARD}`,
    CARD,
    `${CARD}\n\nA comment on it`,
    "no link in the text"
  ]) {
    it(`hides the card's link: ${content.slice(0, 32)}`, () => {
      expect(markupHtml(content, { linkPreviewUrl: CARD })).toBe(
        react(content, true, { linkPreviewUrl: CARD })
      );
    });
  }

  it("draws a tagged account", () => {
    const content = "thanks @lens/hey for this";

    expect(markupHtml(content, { mentions: MENTIONS })).toBe(
      react(content, true, { mentions: MENTIONS })
    );
  });
});

describe("markupHtml", () => {
  for (const content of CORPUS) {
    for (const keep of [true, false]) {
      it(`${keep ? "detail" : "feed"}: ${content.slice(0, 40)}`, () => {
        expect(markupHtml(content, { keepInlineEmphasis: keep })).toBe(
          react(content, keep)
        );
      });
    }
  }
});
