import { describe, expect, it } from "vitest";
import { shouldTranslatePostContent } from "@/helpers/translate/detectPostContentLanguage";

describe("shouldTranslatePostContent", () => {
  it("translates short Lojban that only shares the token mi with Turkish", () => {
    expect(shouldTranslatePostContent("mi pinxe lo crino tcati", "tr")).toBe(
      true
    );
  });

  it("does not translate clear Turkish into Turkish UI", () => {
    expect(
      shouldTranslatePostContent("merhaba bu bir gönderi ve daha fazla", "tr")
    ).toBe(false);
  });

  it("translates English into Turkish UI", () => {
    expect(
      shouldTranslatePostContent(
        "hello friends this is really something about the market today",
        "tr"
      )
    ).toBe(true);
  });

  it("does not translate a domain-only bio", () => {
    expect(shouldTranslatePostContent("hey.xyz lens.xyz", "en")).toBe(false);
    expect(
      shouldTranslatePostContent(
        "onchaingm.com / infinityname.com / hey.xyz",
        "tr"
      )
    ).toBe(false);
    expect(
      shouldTranslatePostContent("hey.xyz | lens.xyz · base.org", "tr")
    ).toBe(false);
  });

  it("does not translate plain English prose into English UI", () => {
    expect(
      shouldTranslatePostContent(
        "Builder and investor writing about markets.",
        "en"
      )
    ).toBe(false);
  });

  it("does not translate clear English into English UI", () => {
    expect(
      shouldTranslatePostContent(
        "The market is moving fast and people are watching.",
        "en"
      )
    ).toBe(false);
  });

  it("does not treat jargon or a single Turkish letter as the reader's language", () => {
    expect(
      shouldTranslatePostContent(
        "Bugün bitcoin ve market hakkında uzun bir konuşma yaptık arkadaşlarla beraber",
        "en"
      )
    ).toBe(true);
    expect(
      shouldTranslatePostContent(
        "The schedule changed after a single çağrı from the office today",
        "tr"
      )
    ).toBe(true);
  });

  it("does not decide Malay or Indonesian from shared words", () => {
    const shared =
      "yang dan ini itu dengan saya kami mereka juga sudah dari akan";

    expect(shouldTranslatePostContent(shared, "id")).toBe(true);
    expect(shouldTranslatePostContent(shared, "ms")).toBe(true);
  });

  it("does not translate gm/gn greeting slang", () => {
    expect(shouldTranslatePostContent("gm", "tr")).toBe(false);
    expect(shouldTranslatePostContent("GN", "tr")).toBe(false);
    expect(shouldTranslatePostContent("gm 🔥", "tr")).toBe(false);
    expect(shouldTranslatePostContent("gm gn", "tr")).toBe(false);
    expect(shouldTranslatePostContent("gngngngn", "tr")).toBe(false);
    expect(shouldTranslatePostContent("GNGN", "tr")).toBe(false);
  });

  it("does not translate posts with fewer than 8 letters", () => {
    expect(shouldTranslatePostContent("hi", "tr")).toBe(false);
    expect(shouldTranslatePostContent("ok", "tr")).toBe(false);
    expect(shouldTranslatePostContent("hello", "tr")).toBe(false);
    expect(shouldTranslatePostContent("a", "tr")).toBe(false);
  });
});
