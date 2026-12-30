import { afterEach, describe, expect, test, vi } from "vitest";
import { writePersistentPostTranslation } from "@/helpers/translate/postTranslationPersistentCache";
import {
  classifyTranslationError,
  isPostTranslationSkipped,
  readCachedPostTranslation,
  requestPostTranslation,
  resetRecentTranslationFailuresForTests,
  setTranslationBatchCoalesceMsForTests,
  subscribePostTranslationCache
} from "@/helpers/translate/postTranslationService";
import { warmFeedTranslations } from "@/helpers/translate/warmFeedTranslations";

// These tests pin the Edge Function request queue. The database lookup that now
// runs first has its own tests (postTranslationService.stored.test.ts).
vi.mock(
  "@/helpers/translate/storedTranslationLookup",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@/helpers/translate/storedTranslationLookup")
    >()),
    isStoredTranslationLookupAvailable: () => false
  })
);

setTranslationBatchCoalesceMsForTests(0);

interface StubbedRequest {
  items: Array<{ content: string; id: string; targetLocale: string }>;
}

const encoder = new TextEncoder();

const flushMacrotask = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Captures outgoing batches and lets the test emit NDJSON lines by hand. */
const stubNdjsonFetch = () => {
  const requests: StubbedRequest[] = [];
  let controller: ReadableStreamDefaultController<Uint8Array> | null = null;

  globalThis.fetch = vi.fn(async (_url, options) => {
    requests.push(JSON.parse((options as RequestInit).body as string));

    const stream = new ReadableStream<Uint8Array>({
      start(streamController) {
        controller = streamController;
      }
    });

    return new Response(stream, {
      headers: { "content-type": "application/x-ndjson" },
      status: 200
    });
  }) as unknown as typeof fetch;

  return {
    close: () => controller?.close(),
    emit: (result: Record<string, unknown>) => {
      controller?.enqueue(encoder.encode(`${JSON.stringify(result)}\n`));
    },
    requests
  };
};

/** Serves the legacy single-shot json payload, built from the request itself. */
const stubJsonFetch = (
  build: (items: StubbedRequest["items"]) => Array<Record<string, unknown>>
) => {
  const requests: StubbedRequest[] = [];

  globalThis.fetch = vi.fn(async (_url, options) => {
    const body = JSON.parse(
      (options as RequestInit).body as string
    ) as StubbedRequest;
    requests.push(body);

    return new Response(JSON.stringify({ results: build(body.items) }), {
      headers: { "content-type": "application/json" },
      status: 200
    });
  }) as unknown as typeof fetch;

  return { requests };
};

afterEach(() => {
  vi.restoreAllMocks();
  resetRecentTranslationFailuresForTests();
});

describe("recent failures", () => {
  const content =
    "Automatic requests should not pay twice for a run the server already refused.";

  const failOnce = async () => {
    const stub = stubNdjsonFetch();
    const promise = requestPostTranslation(content, "tr");
    await flushMacrotask();
    stub.emit({
      error: "Translation came back partly untranslated",
      id: stub.requests[0].items[0].id
    });
    stub.close();
    await expect(promise).rejects.toThrow();
    return stub;
  };

  test("skips an automatic retry of content that just failed", async () => {
    const stub = await failOnce();

    await expect(requestPostTranslation(content, "tr")).rejects.toThrow(
      "Translation recently failed"
    );
    expect(stub.requests).toHaveLength(1);
  });

  test("still sends a request the reader asked for", async () => {
    await failOnce();
    const stub = stubNdjsonFetch();

    const promise = requestPostTranslation(content, "tr", { manual: true });
    await flushMacrotask();
    expect(stub.requests).toHaveLength(1);

    stub.emit({
      id: stub.requests[0].items[0].id,
      sourceLocale: "en",
      translatedContent:
        "Otomatik istekler, sunucunun zaten reddettiği bir çalıştırma için iki kez ödeme yapmamalı."
    });
    stub.close();
    await expect(promise).resolves.toMatchObject({ sourceLocale: "en" });
  });
});

describe("transient failures", () => {
  // Each test uses its own text: a success is kept in the in-memory cache, and
  // a shared text would answer later tests without a request.
  const stub429 = (retryAfter?: string) => {
    let calls = 0;
    globalThis.fetch = vi.fn(async () => {
      calls += 1;
      return new Response(JSON.stringify({ message: "Too many requests" }), {
        headers: {
          "content-type": "application/json",
          ...(retryAfter ? { "retry-after": retryAfter } : {})
        },
        status: 429
      });
    }) as unknown as typeof fetch;

    return { calls: () => calls };
  };

  test("pauses automatic requests after a rate limit, then retries", async () => {
    const content =
      "A rate limit says nothing about the text, so the next read asks again.";
    const limited = stub429("10");

    await expect(requestPostTranslation(content, "tr")).rejects.toThrow(
      "Too many requests"
    );

    // Inside the Retry-After window no request goes out at all.
    await expect(requestPostTranslation(content, "tr")).rejects.toThrow(
      "Too many requests"
    );
    expect(limited.calls()).toBe(1);

    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 11_000);

    const stub = stubNdjsonFetch();
    const retry = requestPostTranslation(content, "tr");
    await flushMacrotask();

    expect(stub.requests).toHaveLength(1);
    stub.emit({
      id: stub.requests[0].items[0].id,
      sourceLocale: "en",
      translatedContent:
        "Hız sınırı metin hakkında bir şey söylemez, bu yüzden sonraki okuma yeniden sorar."
    });
    stub.close();
    await expect(retry).resolves.toMatchObject({ sourceLocale: "en" });
  });

  test("a manual request is not held back by the pause", async () => {
    const content =
      "The reader tapped translate, so the pause after a 429 does not apply.";
    stub429();

    await expect(requestPostTranslation(content, "tr")).rejects.toThrow();

    const stub = stubNdjsonFetch();
    const retry = requestPostTranslation(content, "tr", { manual: true });
    await flushMacrotask();
    expect(stub.requests).toHaveLength(1);
    stub.close();
    await expect(retry).rejects.toThrow();
  });

  test("retries automatically after the budget was used up", async () => {
    const content =
      "A spent budget is not a verdict on this post, so it is asked for again.";
    const first = stubNdjsonFetch();
    const promise = requestPostTranslation(content, "tr");
    await flushMacrotask();
    first.emit({
      error: "Translation budget exceeded",
      id: first.requests[0].items[0].id
    });
    first.close();
    await expect(promise).rejects.toThrow();

    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 31_000);

    const stub = stubNdjsonFetch();
    const retry = requestPostTranslation(content, "tr");
    await flushMacrotask();
    expect(stub.requests).toHaveLength(1);
    stub.close();
    await expect(retry).rejects.toThrow();
  });
});

describe("streaming batch delivery", () => {
  test("resolves each item as its line arrives", async () => {
    const stub = stubNdjsonFetch();
    const fast = "The first sentence travels on its own line.";
    const slow = "A second unrelated sentence waits much longer.";

    const fastSettled = vi.fn();
    const slowSettled = vi.fn();
    const fastPromise = requestPostTranslation(fast, "tr").then(fastSettled);
    const slowPromise = requestPostTranslation(slow, "tr").then(slowSettled);

    await flushMacrotask();

    expect(stub.requests).toHaveLength(1);
    expect(stub.requests[0].items).toHaveLength(2);

    const [fastItem, slowItem] = stub.requests[0].items;
    stub.emit({
      id: fastItem.id,
      sourceLocale: "en",
      translatedContent: "Birinci"
    });
    await flushMacrotask();

    expect(fastSettled).toHaveBeenCalledTimes(1);
    expect(slowSettled).not.toHaveBeenCalled();

    stub.emit({
      id: slowItem.id,
      sourceLocale: "en",
      translatedContent: "Ikinci"
    });
    stub.close();
    await Promise.all([fastPromise, slowPromise]);

    expect(slowSettled).toHaveBeenCalledTimes(1);
    expect(readCachedPostTranslation(fast, "tr")).toBe("Birinci");
    expect(readCachedPostTranslation(slow, "tr")).toBe("Ikinci");
  });

  test("fails only the items the server never reported", async () => {
    const stub = stubNdjsonFetch();
    const delivered = "This delivered sentence gets a real translation.";
    const dropped = "This dropped sentence never comes back at all.";

    const deliveredPromise = requestPostTranslation(delivered, "tr");
    const droppedOutcome = requestPostTranslation(dropped, "tr").then(
      () => "resolved",
      (error: Error) => error.message
    );

    await flushMacrotask();

    const [deliveredItem] = stub.requests[0].items;
    stub.emit({
      id: deliveredItem.id,
      sourceLocale: "en",
      translatedContent: "Teslim edildi"
    });
    stub.close();

    await expect(deliveredPromise).resolves.toMatchObject({
      translatedContent: "Teslim edildi"
    });
    await expect(droppedOutcome).resolves.toBe("Translation failed");
  });

  test("still works against a buffered json response", async () => {
    const content = "A buffered response sentence for older servers.";
    const stub = stubJsonFetch((items) =>
      items.map((item) => ({
        id: item.id,
        sourceLocale: "en",
        translatedContent: "Tamponlu"
      }))
    );

    await expect(requestPostTranslation(content, "tr")).resolves.toMatchObject({
      sourceLocale: "en",
      translatedContent: "Tamponlu"
    });
    expect(stub.requests).toHaveLength(1);
    expect(readCachedPostTranslation(content, "tr")).toBe("Tamponlu");
  });
});

describe("negative cache", () => {
  test("remembers a skip verdict and never asks again", async () => {
    const stub = stubNdjsonFetch();
    const content = "merhaba bu bir gönderi ve daha fazla";

    const promise = requestPostTranslation(content, "tr");
    await flushMacrotask();

    const item = stub.requests[0].items[0];
    stub.emit({
      id: item.id,
      noTranslationNeeded: true,
      sourceLocale: "tr"
    });
    stub.close();

    await expect(promise).resolves.toMatchObject({
      translatedContent: content
    });

    expect(isPostTranslationSkipped(content, "tr")).toBe(true);
    expect(readCachedPostTranslation(content, "tr")).toBeNull();

    const secondStub = stubNdjsonFetch();
    await expect(requestPostTranslation(content, "tr")).resolves.toMatchObject({
      translatedContent: content
    });

    expect(secondStub.requests).toHaveLength(0);
  });

  test("forgets a skip the strict language check would still translate", async () => {
    const stub = stubNdjsonFetch();
    const content = "The market is moving fast and people are watching.";

    const promise = requestPostTranslation(content, "tr");
    await flushMacrotask();
    stub.emit({
      id: stub.requests[0].items[0].id,
      noTranslationNeeded: true,
      sourceLocale: "tr"
    });
    stub.close();
    await promise;

    expect(isPostTranslationSkipped(content, "tr")).toBe(false);

    const secondStub = stubNdjsonFetch();
    const second = requestPostTranslation(content, "tr");
    await flushMacrotask();

    expect(secondStub.requests).toHaveLength(1);
    secondStub.emit({
      id: secondStub.requests[0].items[0].id,
      sourceLocale: "en",
      translatedContent: "Piyasa hizli hareket ediyor."
    });
    secondStub.close();

    await expect(second).resolves.toMatchObject({
      translatedContent: "Piyasa hizli hareket ediyor."
    });
  });

  test("rejects a translation that is really the source text", async () => {
    const stub = stubNdjsonFetch();
    const content = "An unchanged sentence returned verbatim by the model.";

    const promise = requestPostTranslation(content, "tr");
    await flushMacrotask();

    const item = stub.requests[0].items[0];
    stub.emit({ id: item.id, sourceLocale: "en", translatedContent: content });
    stub.close();

    // The server gates same-language content before it reaches the provider, so
    // a translation identical to the source means the run produced nothing.
    // Caching it rendered English posts behind a "translated" label, and
    // recording a skip verdict rendered them as "already in your language".
    await expect(promise).rejects.toThrow("Translation failed");
    expect(readCachedPostTranslation(content, "tr")).toBeNull();
    expect(isPostTranslationSkipped(content, "tr")).toBe(false);
  });

  test("rejects a translation that kept a paragraph in the source language", async () => {
    const stub = stubNdjsonFetch();
    const content =
      "Can someone help me with link to track @hey revenue please.\n\nI need it asap";

    const promise = requestPostTranslation(content, "tr");
    await flushMacrotask();

    const item = stub.requests[0].items[0];
    stub.emit({
      id: item.id,
      sourceLocale: "en",
      translatedContent:
        "Can someone help me with link to track @hey revenue please.\n\nBir an önce lazım"
    });
    stub.close();

    // Half English under a "translated from English" label is not a
    // translation; the reader keeps the original and can retry.
    await expect(promise).rejects.toThrow("partly untranslated");
    expect(readCachedPostTranslation(content, "tr")).toBeNull();
  });

  test("drops a stored row that kept a paragraph in the source language", async () => {
    const content =
      "Can someone help me with link to track @hey revenue please.\n\nI need it asap";

    // Rows written before the server refused mixed output are already in the
    // reader's cache; they must not render as translated.
    writePersistentPostTranslation(content, "tr", {
      sourceLocale: "en",
      translatedContent:
        "Can someone help me with link to track @hey revenue please.\n\nBir an önce lazım"
    });

    expect(readCachedPostTranslation(content, "tr")).toBeNull();
  });

  test("drops a stored row that kept a glued sentence boundary", async () => {
    const content =
      "Does anyone know the name of this bird?Does anyone know the name of this bird? @hey";

    // Rows written before the pipeline put the missing space back render as
    // "…var mı?Bu kuşun…", which reads as one broken sentence.
    writePersistentPostTranslation(content, "tr", {
      sourceLocale: "en",
      translatedContent:
        "Bu kuşun adını bilen var mı?Bu kuşun adını bilen var mı? @hey"
    });

    expect(readCachedPostTranslation(content, "tr")).toBeNull();
  });

  test("keeps a row whose sentence boundaries are spaced", async () => {
    const content =
      "Does anyone know the name of this bird?Does anyone know the name of this bird? @hey";

    writePersistentPostTranslation(content, "tr", {
      sourceLocale: "en",
      translatedContent:
        "Bu kuşun adını bilen var mı? Bu kuşun adını bilen var mı? @hey"
    });

    expect(readCachedPostTranslation(content, "tr")).toBe(
      "Bu kuşun adını bilen var mı? Bu kuşun adını bilen var mı? @hey"
    );
  });
});

describe("warmup deduplication", () => {
  test("a visible post joins the warm request instead of paying twice", async () => {
    const stub = stubNdjsonFetch();
    const content = "A warming sentence that also becomes visible right away.";

    const warmPromise = warmFeedTranslations([content], "tr");
    const visiblePromise = requestPostTranslation(content, "tr", {
      immediate: true
    });

    await flushMacrotask();

    expect(stub.requests).toHaveLength(1);
    expect(stub.requests[0].items).toHaveLength(1);

    stub.emit({
      id: stub.requests[0].items[0].id,
      sourceLocale: "en",
      translatedContent: "Isitilmis"
    });
    stub.close();

    await Promise.all([warmPromise, visiblePromise]);

    expect(stub.requests).toHaveLength(1);
    expect(readCachedPostTranslation(content, "tr")).toBe("Isitilmis");
  });

  test("skips content with a cached skip verdict", async () => {
    const stub = stubNdjsonFetch();
    const content = "selam bu bir gönderi ve daha sonra konusuruz";

    const promise = requestPostTranslation(content, "tr");
    await flushMacrotask();
    stub.emit({
      id: stub.requests[0].items[0].id,
      noTranslationNeeded: true,
      sourceLocale: "tr"
    });
    stub.close();
    await promise;

    const warmStub = stubNdjsonFetch();
    await warmFeedTranslations([content], "tr");

    expect(warmStub.requests).toHaveLength(0);
  });

  test("warms only the first screen of feed contents", async () => {
    const stub = stubNdjsonFetch();
    const contents = Array.from(
      { length: 12 },
      (_, index) =>
        `People are watching the market move around number ${index} today.`
    );

    const warmPromise = warmFeedTranslations(contents, "tr");
    await flushMacrotask();

    expect(stub.requests).toHaveLength(1);
    expect(stub.requests[0].items).toHaveLength(8);
    expect(stub.requests[0].items.map((item) => item.content)).toEqual(
      contents.slice(0, 8)
    );

    for (const item of stub.requests[0].items) {
      stub.emit({
        id: item.id,
        sourceLocale: "en",
        translatedContent: `TR:${item.content}`
      });
    }

    stub.close();
    await warmPromise;
  });
});

describe("fast-lane priority, cache pub/sub, and error classification", () => {
  test("notifies cache subscribers immediately when a translation lands", async () => {
    const content =
      "Event driven cache listeners wake cards with zero polling.";
    const listener = vi.fn();
    const unsubscribe = subscribePostTranslationCache(content, "tr", listener);

    try {
      const stub = stubNdjsonFetch();
      const promise = requestPostTranslation(content, "tr");
      await flushMacrotask();

      stub.emit({
        id: stub.requests[0].items[0].id,
        sourceLocale: "en",
        translatedContent: "Olay tabanlı önbellek dinleyicileri anında uyanır."
      });
      stub.close();
      await promise;

      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      unsubscribe();
    }
  });

  test("sends manual translations in a dedicated fast-lane batch", async () => {
    const requests: StubbedRequest[] = [];
    globalThis.fetch = vi.fn(async (_url, options) => {
      const body = JSON.parse(
        (options as RequestInit).body as string
      ) as StubbedRequest;
      requests.push(body);

      return new Response(
        JSON.stringify({
          results: body.items.map((item) => ({
            id: item.id,
            sourceLocale: "en",
            translatedContent: `TR:${item.content}`
          }))
        }),
        { headers: { "content-type": "application/json" }, status: 200 }
      );
    }) as unknown as typeof fetch;

    const bg1 = requestPostTranslation(
      "Background feed sentence one queued for auto translation.",
      "tr"
    );
    const bg2 = requestPostTranslation(
      "Background feed sentence two queued for auto translation.",
      "tr"
    );
    const manual = requestPostTranslation(
      "Reader clicked translate right now and expects immediate speed.",
      "tr",
      { immediate: true, manual: true }
    );

    await Promise.all([bg1, bg2, manual]);

    expect(requests.length).toBe(2);
    expect(requests[0].items).toHaveLength(1);
    expect(requests[0].items[0].content).toContain("Reader clicked translate");
    expect(requests[1].items).toHaveLength(2);
  });

  test("classifies offline, rate-limit, timeout, and generic failures", () => {
    const rateLimited = Object.assign(new Error("Too many requests"), {
      status: 429
    });

    expect(classifyTranslationError(new TypeError("Failed to fetch"))).toBe(
      "offline"
    );
    expect(classifyTranslationError(rateLimited)).toBe("rate-limited");
    expect(
      classifyTranslationError(new Error("Translation budget exceeded"))
    ).toBe("rate-limited");
    expect(classifyTranslationError(new Error("Translation timed out"))).toBe(
      "timeout"
    );
    expect(
      classifyTranslationError(new DOMException("Aborted", "AbortError"))
    ).toBe("timeout");
    expect(classifyTranslationError(new Error("Translation failed"))).toBe(
      "failed"
    );
  });
});
