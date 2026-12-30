import { describe, expect, it } from "vitest";
import { HEY_TREASURY } from "@/data/constants";
import injectReferrerToUrl, {
  HEY_OUTBOUND_UTM_MEDIUM,
  HEY_OUTBOUND_UTM_SOURCE
} from "@/helpers/injectReferrerToUrl";

describe("injectReferrerToUrl", () => {
  it("adds Hey UTM params to external http(s) links", () => {
    const result = new URL(
      injectReferrerToUrl(
        "https://bitcoinmagazine.com/news/bitcoin-cools-following-etf-investment"
      )
    );

    expect(result.searchParams.get("utm_source")).toBe(HEY_OUTBOUND_UTM_SOURCE);
    expect(result.searchParams.get("utm_medium")).toBe(HEY_OUTBOUND_UTM_MEDIUM);
  });

  it("overwrites existing UTM params on outbound links", () => {
    const result = new URL(
      injectReferrerToUrl("https://example.com/article?utm_source=other")
    );

    expect(result.searchParams.get("utm_source")).toBe(HEY_OUTBOUND_UTM_SOURCE);
    expect(result.searchParams.get("utm_medium")).toBe(HEY_OUTBOUND_UTM_MEDIUM);
  });

  it("does not add UTM to hey.xyz links", () => {
    const result = injectReferrerToUrl("https://hey.xyz/posts/abc");
    expect(result).toBe("https://hey.xyz/posts/abc");
  });

  it("keeps zora referrer and adds UTM", () => {
    const result = new URL(injectReferrerToUrl("https://zora.co/collect/123"));

    expect(result.searchParams.get("referrer")).toBe(HEY_TREASURY);
    expect(result.searchParams.get("utm_source")).toBe(HEY_OUTBOUND_UTM_SOURCE);
    expect(result.searchParams.get("utm_medium")).toBe(HEY_OUTBOUND_UTM_MEDIUM);
  });

  it("returns invalid URLs unchanged", () => {
    expect(injectReferrerToUrl("not a url")).toBe("not a url");
  });

  it("does not rewrite javascript or data urls", () => {
    expect(injectReferrerToUrl("javascript:alert(1)")).toBe(
      "javascript:alert(1)"
    );
    expect(injectReferrerToUrl("data:text/html,hi")).toBe("data:text/html,hi");
  });
});
