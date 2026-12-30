import { describe, expect, it } from "vitest";
import {
  fetchXPreview,
  MemoryCache,
  parseOembedHtml,
  parseXStatusUrl,
  toLinkMeta
} from "@/helpers/xPreview";

const SAMPLE = {
  author_name: "jack",
  author_url: "https://twitter.com/jack",
  cache_age: "3153600000",
  html: '<blockquote class="twitter-tweet"><p lang="en" dir="ltr">just setting up my twttr</p>&mdash; jack (@jack) <a href="https://twitter.com/jack/status/20?ref_src=twsrc%5Etfw">March 21, 2006</a></blockquote>\n',
  provider_name: "Twitter",
  type: "rich",
  url: "https://twitter.com/jack/status/20",
  version: "1.0"
};

const MEDIA_HTML =
  '<blockquote class="twitter-tweet"><p lang="tr" dir="ltr">Merhaba &amp; hoş geldin<br>ikinci satır <a href="https://t.co/abc">https://t.co/abc</a> <a href="https://t.co/xyz">pic.twitter.com/xyz123</a></p>&mdash; Ada (@ada) <a href="https://twitter.com/ada/status/1">30 Ekim 2026</a></blockquote>';

const mockFetch = (status: number, body?: unknown) => {
  let calls = 0;
  const fetchImpl = (async (input: string | URL) => {
    calls += 1;
    fetchImpl.lastUrl = String(input);

    return new Response(body === undefined ? "" : JSON.stringify(body), {
      status
    });
  }) as typeof fetch & { calls: () => number; lastUrl?: string };

  fetchImpl.calls = () => calls;

  return fetchImpl;
};

describe("parseXStatusUrl", () => {
  const canonical = (url: string) => parseXStatusUrl(url)?.canonical;

  it("recognizes x, twitter, mobile, and mirror hosts", () => {
    expect(canonical("https://x.com/jack/status/20")).toBe(
      "https://x.com/jack/status/20"
    );
    expect(canonical("https://twitter.com/jack/status/20?s=20&t=abc")).toBe(
      "https://x.com/jack/status/20"
    );
    expect(canonical("https://mobile.twitter.com/jack/status/20/photo/1")).toBe(
      "https://x.com/jack/status/20"
    );
    expect(canonical("https://fxtwitter.com/jack/status/20")).toBe(
      "https://x.com/jack/status/20"
    );
    expect(canonical("https://fixupx.com/jack/status/20")).toBe(
      "https://x.com/jack/status/20"
    );
    expect(canonical("https://twitter.com/jack/statuses/20")).toBe(
      "https://x.com/jack/status/20"
    );
    expect(canonical("https://x.com/i/web/status/20")).toBe(
      "https://x.com/i/status/20"
    );
    expect(canonical("https://x.com/i/status/20")).toBe(
      "https://x.com/i/status/20"
    );
  });

  it("rejects profiles, bad ids, and other hosts", () => {
    expect(canonical("https://x.com/jack")).toBeUndefined();
    expect(canonical("https://x.com/jack/status/abc")).toBeUndefined();
    expect(canonical("https://x.com/kotu-ad!/status/20")).toBeUndefined();
    expect(canonical("https://example.com/jack/status/20")).toBeUndefined();
    expect(canonical("bozuk")).toBeUndefined();
  });
});

describe("parseOembedHtml", () => {
  it("reads the post text and the date link", () => {
    expect(parseOembedHtml(SAMPLE.html)).toEqual({
      dateText: "March 21, 2006",
      hasMedia: false,
      text: "just setting up my twttr"
    });
  });

  it("keeps line breaks, drops pic.twitter.com, and flags media", () => {
    const parsed = parseOembedHtml(MEDIA_HTML);

    expect(parsed.text).toBe(
      "Merhaba & hoş geldin\nikinci satır https://t.co/abc"
    );
    expect(parsed.hasMedia).toBe(true);
    expect(parsed.dateText).toBe("30 Ekim 2026");
  });
});

describe("fetchXPreview", () => {
  it("builds a card from the oEmbed response and requests the canonical url", async () => {
    const fetchImpl = mockFetch(200, SAMPLE);
    const result = await fetchXPreview(
      "https://twitter.com/jack/status/20?s=20",
      { cache: new MemoryCache(), fetchImpl }
    );

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.preview.title).toBe("jack (@jack)");
    expect(result.preview.description).toBe("just setting up my twttr");
    expect(result.preview.url).toBe("https://x.com/jack/status/20");
    expect(result.preview.authorUrl).toBe("https://x.com/jack");

    const requested = new URL(fetchImpl.lastUrl ?? "");
    expect(`${requested.origin}${requested.pathname}`).toBe(
      "https://publish.x.com/oembed"
    );
    expect(requested.searchParams.get("url")).toBe(
      "https://x.com/jack/status/20"
    );
    expect(requested.searchParams.get("omit_script")).toBe("1");
    expect(requested.searchParams.get("dnt")).toBe("true");
    expect(requested.searchParams.get("lang")).toBe("tr");

    const meta = toLinkMeta(result, "https://twitter.com/jack/status/20");
    expect(meta.description).toBe("just setting up my twttr\n\nMarch 21, 2006");
    expect(meta.image).toBeUndefined();
  });

  it("serves the second request from cache", async () => {
    const fetchImpl = mockFetch(200, SAMPLE);
    const cache = new MemoryCache();

    await fetchXPreview("https://x.com/jack/status/20", { cache, fetchImpl });
    await fetchXPreview("https://twitter.com/jack/status/20", {
      cache,
      fetchImpl
    });

    expect(fetchImpl.calls()).toBe(1);
  });

  it("maps deleted, protected, and transport failures", async () => {
    const missing = await fetchXPreview("https://x.com/a/status/1", {
      cache: new MemoryCache(),
      fetchImpl: mockFetch(404)
    });
    expect(missing).toEqual({ ok: false, reason: "not_found", status: 404 });
    expect(toLinkMeta(missing, "u").description).toMatch(/silinmiş/);

    const hidden = await fetchXPreview("https://x.com/a/status/1", {
      cache: new MemoryCache(),
      fetchImpl: mockFetch(403)
    });
    expect(hidden.ok ? hidden.ok : hidden.reason).toBe("unavailable");

    const failed = await fetchXPreview("https://x.com/a/status/1", {
      cache: new MemoryCache(),
      fetchImpl: mockFetch(500)
    });
    expect(failed.ok ? failed.ok : failed.reason).toBe("error");

    const boom = (async () => {
      throw new Error("ağ");
    }) as typeof fetch;
    const network = await fetchXPreview("https://x.com/a/status/1", {
      cache: new MemoryCache(),
      fetchImpl: boom
    });
    expect(network.ok ? network.ok : network.reason).toBe("error");

    const other = await fetchXPreview("https://example.com/x", {
      fetchImpl: mockFetch(200, SAMPLE)
    });
    expect(other.ok ? other.ok : other.reason).toBe("not_x_status");
  });

  it("retries after a network error instead of caching it", async () => {
    const cache = new MemoryCache();
    const boom = (async () => {
      throw new Error("ağ");
    }) as typeof fetch;

    await fetchXPreview("https://x.com/a/status/9", { cache, fetchImpl: boom });

    const fetchImpl = mockFetch(200, SAMPLE);
    const result = await fetchXPreview("https://x.com/a/status/9", {
      cache,
      fetchImpl
    });

    expect(result.ok).toBe(true);
    expect(fetchImpl.calls()).toBe(1);
  });

  it("remembers a deleted post and retries an upstream 500", async () => {
    const missing = mockFetch(404);
    const missingCache = new MemoryCache();
    await fetchXPreview("https://x.com/a/status/3", {
      cache: missingCache,
      fetchImpl: missing
    });
    await fetchXPreview("https://twitter.com/a/status/3", {
      cache: missingCache,
      fetchImpl: missing
    });
    expect(missing.calls()).toBe(1);

    const failed = mockFetch(500);
    const failedCache = new MemoryCache();
    await fetchXPreview("https://x.com/a/status/4", {
      cache: failedCache,
      fetchImpl: failed
    });
    await fetchXPreview("https://x.com/a/status/4", {
      cache: failedCache,
      fetchImpl: failed
    });
    expect(failed.calls()).toBe(2);
  });
});
