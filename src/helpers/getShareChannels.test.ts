import { describe, expect, it } from "vitest";
import { getShareChannels } from "@/helpers/getShareChannels";
import {
  encodeURIComponentSafe,
  sanitizeUnpairedSurrogates
} from "@/helpers/sanitizeUnpairedSurrogates";

describe("sanitizeUnpairedSurrogates", () => {
  it("keeps valid emoji surrogate pairs", () => {
    expect(sanitizeUnpairedSurrogates("hello 😀 world")).toBe("hello 😀 world");
  });

  it("strips unpaired high and low surrogates", () => {
    expect(sanitizeUnpairedSurrogates("a\uD800b\uDC00c")).toBe("abc");
  });

  it("strips JSON-style unpaired surrogate escapes copied into text", () => {
    expect(sanitizeUnpairedSurrogates("sonra **\\ude80** İnan")).toBe(
      "sonra  İnan"
    );
  });

  it("strips leftover bold-backslash wrappers after a broken emoji", () => {
    expect(sanitizeUnpairedSurrogates("düşünme.**\\\uDE80** İnan bana")).toBe(
      "düşünme. İnan bana"
    );
    expect(sanitizeUnpairedSurrogates("düşünme.**\\** İnan")).toBe(
      "düşünme. İnan"
    );
    expect(sanitizeUnpairedSurrogates("düşünme.**\uFFFD\\** İnan")).toBe(
      "düşünme. İnan"
    );
    expect(sanitizeUnpairedSurrogates("düşünme.\uFFFD\\ İnan bana")).toBe(
      "düşünme. İnan bana"
    );
  });

  it("repairs JSON-style surrogate pairs into a real emoji", () => {
    expect(sanitizeUnpairedSurrogates("go \\ud83d\\ude80 now")).toBe(
      "go 🚀 now"
    );
  });

  it("strips leftover backslash and variation selector before markdown", () => {
    expect(
      sanitizeUnpairedSurrogates(
        "word.\\\uFE0F**#CaptivatingAura #silentlanguage**"
      )
    ).toBe("word.**#CaptivatingAura #silentlanguage**");
    expect(
      sanitizeUnpairedSurrogates(
        String.raw`anlatıyor.\ufe0f**#CaptivatingAura**`
      )
    ).toBe("anlatıyor.**#CaptivatingAura**");
    expect(sanitizeUnpairedSurrogates("I ❤️ you")).toBe("I ❤️ you");
  });

  it("inserts a space when a hashtag is glued to punctuation", () => {
    expect(
      sanitizeUnpairedSurrogates("anlatıyor.#CaptivatingAura #silentlanguage")
    ).toBe("anlatıyor. #CaptivatingAura #silentlanguage");
  });
});

describe("encodeURIComponentSafe", () => {
  it("encodes normal text", () => {
    expect(encodeURIComponentSafe("hello world")).toBe("hello%20world");
  });

  it("does not throw on unpaired surrogates", () => {
    expect(() => encodeURIComponentSafe("bad\uD800text")).not.toThrow();
    expect(encodeURIComponentSafe("bad\uD800text")).toBe(
      encodeURIComponent("badtext")
    );
  });
});

describe("getShareChannels", () => {
  it("builds share hrefs when text contains unpaired surrogates", () => {
    const channels = getShareChannels({
      text: "Share me \uD800 please",
      title: "Author \uDC00 • Hey",
      url: "https://hey.xyz/posts/abc"
    });

    const x = channels.find((channel) => channel.id === "x");
    const telegram = channels.find((channel) => channel.id === "telegram");

    expect(x?.href).toContain("https://x.com/intent/tweet?text=");
    expect(telegram?.href).toContain("https://t.me/share/url?url=");
    expect(telegram?.href).toContain("text=");
  });

  it("only offers the embed channel when the caller opts in", () => {
    const payload = {
      text: "Hey",
      title: "Author • Hey",
      url: "https://hey.xyz/posts/abc"
    };

    expect(getShareChannels(payload).some((c) => c.id === "embed")).toBe(false);
    expect(
      getShareChannels(payload, { includeEmbed: true }).some(
        (c) => c.id === "embed"
      )
    ).toBe(true);
    expect(getShareChannels(payload, { target: "group" })).toHaveLength(5);
  });

  it("scopes analytics events to the share target", () => {
    const postChannels = getShareChannels({
      text: "Hey",
      title: "Author • Hey",
      url: "https://hey.xyz/posts/abc"
    });
    const groupChannels = getShareChannels(
      { text: "Hey", title: "Group • Hey", url: "https://hey.xyz/g/0xabc" },
      { target: "group" }
    );

    expect(postChannels.map((c) => c.trackEvent)).toContain("share_post_copy");
    expect(groupChannels.map((c) => c.trackEvent)).toContain(
      "share_group_copy"
    );
    expect(
      groupChannels.some((c) => c.trackEvent.startsWith("share_post_"))
    ).toBe(false);
  });

  it("uses api.whatsapp.com/send and preserves 4-byte emojis across all channels", () => {
    const text =
      "The December Leaderboard is live on OnChainGM 🏆 $1,500 USDC pool for the Top 15 🥇 $500 🥈 $350 🥉 $200 🔄…";
    const url = "https://hey.xyz/posts/165029example000001";
    const title = "OnChainGM • Hey";
    const channels = getShareChannels({ text, title, url });

    const x = channels.find((c) => c.id === "x");
    const whatsapp = channels.find((c) => c.id === "whatsapp");
    const telegram = channels.find((c) => c.id === "telegram");
    const email = channels.find((c) => c.id === "email");

    // WhatsApp must use api.whatsapp.com/send (never wa.me) so UTF-8 emojis survive
    expect(whatsapp?.href).toMatch(
      /^https:\/\/api\.whatsapp\.com\/send\?text=/
    );
    expect(whatsapp?.href).not.toContain("wa.me");
    const waUrl = new URL(whatsapp?.href ?? "");
    expect(waUrl.searchParams.get("text")).toBe(`${text}\n\n${url}`);
    expect(waUrl.searchParams.get("text")).not.toContain("\uFFFD");

    // X uses separate text & url query parameters
    const xUrl = new URL(x?.href ?? "");
    expect(xUrl.origin + xUrl.pathname).toBe("https://x.com/intent/tweet");
    expect(xUrl.searchParams.get("text")).toBe(text);
    expect(xUrl.searchParams.get("url")).toBe(url);

    // Telegram preserves url & text with emojis
    const tgUrl = new URL(telegram?.href ?? "");
    expect(tgUrl.origin + tgUrl.pathname).toBe("https://t.me/share/url");
    expect(tgUrl.searchParams.get("url")).toBe(url);
    expect(tgUrl.searchParams.get("text")).toBe(text);

    // Email preserves subject & body
    expect(email?.href).toMatch(/^mailto:\?subject=/);
    const mailQuery = (email?.href ?? "").split("?")[1] ?? "";
    const mailParams = new URLSearchParams(mailQuery);
    expect(mailParams.get("subject")).toBe(title);
    expect(mailParams.get("body")).toBe(`${text}\n\n${url}`);
  });

  it("handles empty text/title cleanly without leading blank lines", () => {
    const url = "https://hey.xyz/posts/empty";
    const channels = getShareChannels({ text: "   ", title: "  ", url });

    const x = channels.find((c) => c.id === "x");
    const whatsapp = channels.find((c) => c.id === "whatsapp");
    const telegram = channels.find((c) => c.id === "telegram");
    const email = channels.find((c) => c.id === "email");

    expect(x?.href).toBe(
      `https://x.com/intent/tweet?url=${encodeURIComponent(url)}`
    );
    expect(whatsapp?.href).toBe(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(url)}`
    );
    expect(telegram?.href).toBe(
      `https://t.me/share/url?url=${encodeURIComponent(url)}`
    );
    expect(email?.href).toBe(`mailto:?body=${encodeURIComponent(url)}`);
  });

  it("safely encodes special URL characters and Turkish diacritics", () => {
    const text = "Fiyat %50 + #kripto & $AAPL? Çok iyi! ğüşiöçİĞÜŞÖÇ";
    const url = "https://hey.xyz/posts/special?tl=tr";
    const channels = getShareChannels({ text, title: "Başlık & Test", url });

    const waUrl = new URL(
      channels.find((c) => c.id === "whatsapp")?.href ?? ""
    );
    expect(waUrl.searchParams.get("text")).toBe(`${text}\n\n${url}`);

    const xUrl = new URL(channels.find((c) => c.id === "x")?.href ?? "");
    expect(xUrl.searchParams.get("text")).toBe(text);
    expect(xUrl.searchParams.get("url")).toBe(url);
  });
});
