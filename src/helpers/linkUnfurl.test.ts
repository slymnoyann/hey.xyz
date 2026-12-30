import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildUnfurlRequestUrl,
  fetchLinkUnfurl,
  isLinkUnfurlPayload,
  LINK_UNFURL_NEGATIVE_STALE_MS,
  LINK_UNFURL_STALE_MS,
  LINK_UNFURL_TIMEOUT_MS,
  linkUnfurlStaleTime,
  resetDefinitiveNoPreviewCache,
  resetFailedUnfurlUrls,
  resetUnfurlFailureReports
} from "@/helpers/linkUnfurl";

describe("buildUnfurlRequestUrl", () => {
  it("encodes the target url on the same-origin unfurl path", () => {
    expect(
      buildUnfurlRequestUrl("https://apnews.com/article/saudi-arabia")
    ).toBe("/unfurl?url=https%3A%2F%2Fapnews.com%2Farticle%2Fsaudi-arabia");
    expect(buildUnfurlRequestUrl("https://x.com/jack/status/20")).toBe(
      "/unfurl?url=https%3A%2F%2Fx.com%2Fjack%2Fstatus%2F20&cv=2"
    );
    expect(buildUnfurlRequestUrl("https://hey.xyz/stock")).toBe(
      "/unfurl?url=https%3A%2F%2Fhey.xyz%2Fstock&cv=2"
    );
  });

  it("rejects non-http urls", () => {
    expect(buildUnfurlRequestUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("isLinkUnfurlPayload", () => {
  it("accepts a title-only payload", () => {
    expect(isLinkUnfurlPayload({ title: "Houthi attacks" })).toBe(true);
  });

  it("rejects empty objects", () => {
    expect(isLinkUnfurlPayload({})).toBe(false);
    expect(
      isLinkUnfurlPayload({
        provider_name: "Hey",
        title: "Visitor anti-robot validation"
      })
    ).toBe(false);
    expect(
      isLinkUnfurlPayload({
        provider_name: "CoinDesk",
        title: "Vercel Security Checkpoint"
      })
    ).toBe(false);
    expect(
      isLinkUnfurlPayload({
        provider_name: "Arkham",
        title: "Bir dakika lütfen..."
      })
    ).toBe(false);
    expect(isLinkUnfurlPayload({ error: "No metadata found" })).toBe(false);
  });

  it("rejects a bare bot-wall title but keeps stories that mention one", () => {
    expect(
      isLinkUnfurlPayload({
        provider_name: "Arstechnica",
        title: "Human Verification"
      })
    ).toBe(false);
    expect(isLinkUnfurlPayload({ title: "Security check…" })).toBe(false);
    expect(
      isLinkUnfurlPayload({ title: "İnsan olduğunuzu doğrulayalım" })
    ).toBe(false);
    expect(
      isLinkUnfurlPayload({ title: "Inside the airport security check" })
    ).toBe(true);
  });
});

describe("linkUnfurlStaleTime", () => {
  it("keeps successful payloads warm for an hour", () => {
    expect(
      linkUnfurlStaleTime({
        state: { data: { title: "Headline" }, status: "success" }
      })
    ).toBe(LINK_UNFURL_STALE_MS);
  });

  it("keeps a definitive miss short enough to recover", () => {
    expect(
      linkUnfurlStaleTime({ state: { data: null, status: "success" } })
    ).toBe(LINK_UNFURL_NEGATIVE_STALE_MS);
    expect(LINK_UNFURL_NEGATIVE_STALE_MS).toBe(5 * 60 * 1000);
  });

  it("holds a failure for the rest of the page load", () => {
    expect(linkUnfurlStaleTime({ state: { status: "error" } })).toBe(
      Number.POSITIVE_INFINITY
    );
  });
});

describe("fetchLinkUnfurl", () => {
  afterEach(() => {
    resetFailedUnfurlUrls();
    resetDefinitiveNoPreviewCache();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("returns null for missing metadata", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404
      })
    );

    await expect(
      fetchLinkUnfurl("https://apnews.com/article/saudi-arabia")
    ).resolves.toBeNull();
  });

  it("returns null for invalid urls so they cache as permanent misses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400
      })
    );

    await expect(
      fetchLinkUnfurl("https://apnews.com/article/saudi-arabia")
    ).resolves.toBeNull();
  });

  it("throws on upstream failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502
      })
    );

    await expect(
      fetchLinkUnfurl("https://apnews.com/article/saudi-arabia")
    ).rejects.toThrow("Unfurl upstream failed (502)");
  });

  it("does not request a url again after it fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ reason: "timeout" }),
      ok: false,
      status: 502
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchLinkUnfurl("https://hey.xyz/community")).rejects.toThrow(
      "Unfurl upstream failed (502)"
    );
    await expect(fetchLinkUnfurl("https://hey.xyz/community")).rejects.toThrow(
      "Unfurl upstream failed (502)"
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a url after the local rate limit", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429
      })
      .mockResolvedValueOnce({
        json: async () => ({ title: "Headline" }),
        ok: true,
        status: 200
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchLinkUnfurl("https://sports.yahoo.com/nfl/article/example")
    ).rejects.toThrow("Unfurl upstream failed (429)");
    await expect(
      fetchLinkUnfurl("https://sports.yahoo.com/nfl/article/example")
    ).resolves.toEqual({ title: "Headline" });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("parses a successful payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => ({
          thumbnail_url: "https://cdn.example/a.jpg",
          title: "Headline"
        }),
        ok: true,
        status: 200
      })
    );

    await expect(
      fetchLinkUnfurl("https://apnews.com/article/saudi-arabia")
    ).resolves.toEqual({
      thumbnail_url: "https://cdn.example/a.jpg",
      title: "Headline"
    });
  });

  it("prefers platform oembed over same-origin unfurl", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({
        provider_name: "YouTube",
        thumbnail_url: "https://i.ytimg.com/vi/x/hqdefault.jpg",
        title: "Never Gonna Give You Up"
      }),
      ok: true,
      status: 200
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchLinkUnfurl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    ).resolves.toEqual({
      provider_name: "YouTube",
      thumbnail_url: "https://i.ytimg.com/vi/x/hqdefault.jpg",
      title: "Never Gonna Give You Up"
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      "https://www.youtube.com/oembed?"
    );
  });

  it("falls back to unfurl when platform oembed fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 404
      })
      .mockResolvedValueOnce({
        json: async () => ({
          title: "Fallback from unfurl"
        }),
        ok: true,
        status: 200
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchLinkUnfurl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    ).resolves.toEqual({
      title: "Fallback from unfurl"
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe(
      "/unfurl?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DdQw4w9WgXcQ"
    );
  });

  it("returns null for a JSON 422 so the card can retry after the negative cache", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({
        detail: "dns",
        error: "Upstream fetch failed",
        reason: "dns"
      }),
      ok: false,
      status: 422
    });
    vi.stubGlobal("fetch", fetchMock);

    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    await expect(
      fetchLinkUnfurl("https://apnews.com/article/saudi-arabia")
    ).resolves.toBeNull();
    // Any caller inside the window (card, prefetch, navigation warm-up) reuses
    // the answer instead of asking again.
    await expect(
      fetchLinkUnfurl("https://apnews.com/article/saudi-arabia")
    ).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    nowSpy.mockReturnValue(1_000_000 + LINK_UNFURL_NEGATIVE_STALE_MS);
    await expect(
      fetchLinkUnfurl("https://apnews.com/article/saudi-arabia")
    ).resolves.toBeNull();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    nowSpy.mockRestore();
  });

  it("rejects as transient when the preview takes longer than 5 seconds", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init?: { signal?: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          })
      )
    );

    const pending = fetchLinkUnfurl("https://apnews.com/article/saudi-arabia");
    const assertion = expect(pending).rejects.toThrow(
      "Unfurl request timed out"
    );
    await vi.advanceTimersByTimeAsync(LINK_UNFURL_TIMEOUT_MS);

    await assertion;
  });

  it("rethrows when the query is cancelled", async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init?: { signal?: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            if (init?.signal?.aborted) {
              reject(new DOMException("Aborted", "AbortError"));
              return;
            }

            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          })
      )
    );

    const pending = fetchLinkUnfurl(
      "https://apnews.com/article/saudi-arabia",
      controller.signal
    );
    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("unfurl failure logging", () => {
  const failureBody = {
    detail: "ENOTFOUND",
    error: "Upstream fetch failed",
    reason: "dns"
  };

  afterEach(() => {
    resetFailedUnfurlUrls();
    resetDefinitiveNoPreviewCache();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetUnfurlFailureReports();
  });

  it("does not log unfurl failures to console", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => failureBody,
        ok: false,
        status: 502
      })
    );
    resetUnfurlFailureReports();

    await fetchLinkUnfurl("https://feed.example.com/one").catch(() => null);
    await fetchLinkUnfurl("https://other.example.com/three").catch(() => null);

    expect(warn).not.toHaveBeenCalled();
  });

  it("treats HTTP 200 ok:false responses as definitive no-preview misses", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ ...failureBody, ok: false }),
      ok: true,
      status: 200
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchLinkUnfurl("https://blocked.example.com/post")
    ).resolves.toBeNull();
    await expect(
      fetchLinkUnfurl("https://blocked.example.com/post")
    ).resolves.toBeNull();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
