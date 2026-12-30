import { describe, expect, it } from "vitest";
import { parseLightMarkup } from "@/helpers/markup/parseLightMarkup";

const inlineOf = (content: string) => {
  const [block] = parseLightMarkup(content);

  return block?.type === "paragraph" ? block.children : [];
};

const textOf = (content: string): string => {
  const parts: string[] = [];

  const walk = (nodes: ReturnType<typeof inlineOf>): void => {
    for (const node of nodes) {
      if (node.type === "text") {
        parts.push(node.value);
      } else if (node.type === "link") {
        parts.push(node.label);
      } else if (node.type === "emoji") {
        parts.push(`!${node.alt}`);
      } else if (node.type === "break") {
        parts.push("\n");
      } else {
        walk(node.children);
      }
    }
  };

  walk(inlineOf(content));

  return parts.join("");
};

describe("parseLightMarkup blocks", () => {
  it("keeps a plain paragraph", () => {
    expect(parseLightMarkup("hello world")).toEqual([
      { children: [{ type: "text", value: "hello world" }], type: "paragraph" }
    ]);
  });

  it("turns single newlines into hard breaks", () => {
    const [block] = parseLightMarkup("first\nsecond");

    expect(block?.type).toBe("paragraph");
    expect(block?.type === "paragraph" ? block.children : []).toEqual([
      { type: "text", value: "first" },
      { type: "break" },
      { type: "text", value: "second" }
    ]);
  });

  it("emits a spacer for the zero-width placeholder line", () => {
    expect(parseLightMarkup("a\n\u200B\nb")).toEqual([
      { children: [{ type: "text", value: "a" }], type: "paragraph" },
      { type: "spacer" },
      { children: [{ type: "text", value: "b" }], type: "paragraph" }
    ]);
  });

  it("reads unordered and ordered lists", () => {
    expect(parseLightMarkup("- one\n- two")).toEqual([
      {
        items: [
          [{ type: "text", value: "one" }],
          [{ type: "text", value: "two" }]
        ],
        ordered: false,
        type: "list"
      }
    ]);

    expect(parseLightMarkup("1. first\n2. second")).toEqual([
      {
        items: [
          [{ type: "text", value: "first" }],
          [{ type: "text", value: "second" }]
        ],
        ordered: true,
        type: "list"
      }
    ]);
  });

  it("splits paragraphs on blank lines", () => {
    expect(parseLightMarkup("a\n\nb")).toEqual([
      { children: [{ type: "text", value: "a" }], type: "paragraph" },
      { children: [{ type: "text", value: "b" }], type: "paragraph" }
    ]);
  });
});

describe("parseLightMarkup inline", () => {
  it("marks strong, emphasis, and delete", () => {
    expect(inlineOf("**bold** and *ital* and ~~gone~~")).toEqual([
      { children: [{ type: "text", value: "bold" }], type: "strong" },
      { type: "text", value: " and " },
      { children: [{ type: "text", value: "ital" }], type: "emphasis" },
      { type: "text", value: " and " },
      { children: [{ type: "text", value: "gone" }], type: "delete" }
    ]);
  });

  it("does not emphasize intraword underscores", () => {
    expect(textOf("snake_case_name")).toBe("snake_case_name");
    expect(inlineOf("snake_case_name")).toEqual([
      { type: "text", value: "snake_case_name" }
    ]);
  });

  it("drops inline code backticks", () => {
    expect(inlineOf("run `pnpm test` now")).toEqual([
      { type: "text", value: "run pnpm test now" }
    ]);
  });

  it("drops an explicit markdown link target and keeps the label", () => {
    expect(inlineOf("[Hey docs](https://docs.hey.xyz/a)")).toEqual([
      { type: "text", value: "Hey docs" }
    ]);
  });

  it("linkifies urls, mentions, hashtags, and cashtags", () => {
    expect(inlineOf("see https://hey.xyz/x now")).toEqual([
      { type: "text", value: "see " },
      { label: "https://hey.xyz/x", type: "link" },
      { type: "text", value: " now" }
    ]);

    expect(inlineOf("hi @lens/alice")).toEqual([
      { type: "text", value: "hi " },
      { label: "@lens/alice", type: "link" }
    ]);

    expect(inlineOf("@alice hi")).toEqual([
      { label: "@alice", type: "link" },
      { type: "text", value: " hi" }
    ]);

    expect(inlineOf("tag #robot here")).toEqual([
      { type: "text", value: "tag " },
      { label: "#robot", type: "link" },
      { type: "text", value: " here" }
    ]);

    expect(inlineOf("buy $ETH now")).toEqual([
      { type: "text", value: "buy " },
      { label: "$ETH", type: "link" },
      { type: "text", value: " now" }
    ]);
  });

  it("keeps a lens group address as one link", () => {
    expect(inlineOf("#0x1234567890abcdef1234567890abcdef12345678")).toEqual([
      {
        label: "#0x1234567890abcdef1234567890abcdef12345678",
        type: "link"
      }
    ]);
  });

  it("renders a CommonMark angle autolink as a link without its brackets", () => {
    expect(inlineOf("👉 <https://basescan.org/tx/0xabc> done")).toEqual([
      { type: "text", value: "👉 " },
      { label: "https://basescan.org/tx/0xabc", type: "link" },
      { type: "text", value: " done" }
    ]);
  });

  it("keeps a lone angle bracket as text", () => {
    expect(inlineOf("a < b and c > d")).toEqual([
      { type: "text", value: "a < b and c > d" }
    ]);
  });

  it("does not treat a bare domain in brackets as an autolink", () => {
    expect(inlineOf("<onchaingm.com/leaderboard>")).toEqual([
      { type: "text", value: "<onchaingm.com/leaderboard>" }
    ]);
  });

  it("renders custom emoji images", () => {
    expect(
      inlineOf("hi ![pink-blossom](/emojis/custom/pink-blossom.webp)")
    ).toEqual([
      { type: "text", value: "hi " },
      {
        alt: "pink-blossom",
        src: "/emojis/custom/pink-blossom.webp",
        type: "emoji"
      }
    ]);
  });

  it("does not linkify inside a mention or url twice", () => {
    expect(textOf("https://hey.xyz/@alice")).toBe("https://hey.xyz/@alice");
  });

  it("strips heading and quote markers", () => {
    expect(parseLightMarkup("## Title")).toEqual([
      { children: [{ type: "text", value: "Title" }], type: "paragraph" }
    ]);
    expect(parseLightMarkup("> quoted")).toEqual([
      { children: [{ type: "text", value: "quoted" }], type: "paragraph" }
    ]);
  });

  it("drops the markdown escape before a topic tag", () => {
    expect(inlineOf("\\#heyyz \\#lens \\#web3social")).toEqual([
      { label: "#heyyz", type: "link" },
      { type: "text", value: " " },
      { label: "#lens", type: "link" },
      { type: "text", value: " " },
      { label: "#web3social", type: "link" }
    ]);
    expect(inlineOf("\\$ETH")).toEqual([{ type: "text", value: "$ETH" }]);
  });

  it("keeps group mentions linkified after an escape", () => {
    expect(
      inlineOf(`\\#${"0x1234567890abcdef1234567890abcdef12345678"}`)
    ).toEqual([
      {
        label: "#0x1234567890abcdef1234567890abcdef12345678",
        type: "link"
      }
    ]);
  });

  it("renders escaped punctuation as the literal character", () => {
    expect(inlineOf("\\*not bold\\*")).toEqual([
      { type: "text", value: "*not bold*" }
    ]);
    expect(inlineOf("2 \\> 1")).toEqual([{ type: "text", value: "2 > 1" }]);
  });

  /**
   * A markdown link whose label is itself a URL — what the portfolio share draft
   * used to build — must collapse into one link. The linkify pass used to jump
   * from the start of the line straight to the URL inside the brackets, leaving
   * `[`, `](`, a second copy and `)` as literal text around it.
   */
  it("unwraps a sentence period that was glued onto the next domain", () => {
    expect(
      textOf(
        "This happens from time to time; they'll open it [soon.\nlens.xyz/bridge](soon.lens.xyz/bridge)"
      )
    ).toBe(
      "This happens from time to time; they'll open it soon.\nhttps://lens.xyz/bridge"
    );
    expect(
      inlineOf(
        "This happens from time to time; they'll open it [soon.\nlens.xyz/bridge](soon.lens.xyz/bridge)"
      )
    ).toEqual([
      {
        type: "text",
        value: "This happens from time to time; they'll open it soon."
      },
      { type: "break" },
      { label: "https://lens.xyz/bridge", type: "link" }
    ]);
  });

  it("keeps a URL-labelled markdown link as one link", () => {
    expect(
      inlineOf(
        "Start buying tokenized stocks on Hey: [https://hey.xyz/stock](https://hey.xyz/stock)"
      )
    ).toEqual([
      { type: "text", value: "Start buying tokenized stocks on Hey: " },
      { label: "https://hey.xyz/stock", type: "link" }
    ]);
  });

  it("keeps an image wrapper intact when its alt text holds a URL", () => {
    // Rendered as the inline image node, not as literal brackets around it.
    expect(
      inlineOf("![https://a.example/x.png](https://a.example/x.png)")
    ).toEqual([
      {
        alt: "https://a.example/x.png",
        src: "https://a.example/x.png",
        type: "emoji"
      }
    ]);
  });

  it("splits a mention glued directly to an https URL", () => {
    expect(
      inlineOf("on @ethos_networkhttps://app.ethos.network/review/1")
    ).toEqual([
      { type: "text", value: "on " },
      { label: "@ethos_network", type: "link" },
      { type: "text", value: " " },
      { label: "https://app.ethos.network/review/1", type: "link" }
    ]);

    expect(
      inlineOf("on @lens/ethos_networkhttps://app.ethos.network/review/1")
    ).toEqual([
      { type: "text", value: "on " },
      { label: "@lens/ethos_network", type: "link" },
      { type: "text", value: " " },
      { label: "https://app.ethos.network/review/1", type: "link" }
    ]);

    expect(
      inlineOf("on @ethos\\_networkhttps://app.ethos.network/review/1")
    ).toEqual([
      { type: "text", value: "on " },
      { label: "@ethos_network", type: "link" },
      { type: "text", value: " " },
      { label: "https://app.ethos.network/review/1", type: "link" }
    ]);

    expect(
      inlineOf("on @ethos\\_networkhttps\\://app.ethos.network/review/1")
    ).toEqual([
      { type: "text", value: "on " },
      { label: "@ethos_network", type: "link" },
      { type: "text", value: " " },
      { label: "https://app.ethos.network/review/1", type: "link" }
    ]);

    expect(
      inlineOf("on @ethos_network<https://app.ethos.network/review/1>")
    ).toEqual([
      { type: "text", value: "on " },
      { label: "@ethos_network", type: "link" },
      { type: "text", value: " " },
      { label: "https://app.ethos.network/review/1", type: "link" }
    ]);

    expect(
      inlineOf(
        "on [@ethos_networkhttps://app.ethos.network/review/1](https://app.ethos.network/review/1)"
      )
    ).toEqual([
      { type: "text", value: "on " },
      { label: "@ethos_network", type: "link" },
      { type: "text", value: " " },
      { label: "https://app.ethos.network/review/1", type: "link" }
    ]);
  });

  it("keeps space-separated trailing punctuation glued to the preceding link", () => {
    expect(inlineOf("reviewed on @ethos_network .")).toEqual([
      { type: "text", value: "reviewed on " },
      { label: "@ethos_network", type: "link" },
      { type: "text", value: "\u00A0." }
    ]);
  });
});
