import { describe, expect, it } from "vitest";
import { isCrawlerUserAgent } from "./isCrawler";

describe("isCrawlerUserAgent", () => {
  it("matches Google's smartphone crawler and URL Inspection", () => {
    expect(
      isCrawlerUserAgent(
        "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
      )
    ).toBe(true);
    expect(
      isCrawlerUserAgent("Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)")
    ).toBe(true);
    expect(
      isCrawlerUserAgent(
        "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)"
      )
    ).toBe(true);
  });

  it("does not match ordinary browsers", () => {
    expect(
      isCrawlerUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
      )
    ).toBe(false);
    expect(
      isCrawlerUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      )
    ).toBe(false);
  });
});
