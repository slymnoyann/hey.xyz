import { afterEach, describe, expect, it, vi } from "vitest";
import { getTranslationRequestId } from "@/helpers/translate/hashTranslationStorageKey";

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

interface RecordedRequest {
  body: {
    cacheOnly?: boolean;
    items: Array<{ content: string; id: string; targetLocale: string }>;
  };
}

const CONTENT = "The market is quiet today, so here is a longer English post.";

const createFetchMock = (
  respond: (body: RecordedRequest["body"]) => Record<string, unknown>
) => {
  const requests: RecordedRequest[] = [];

  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as RecordedRequest["body"];

    requests.push({ body });

    return {
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => respond(body),
      ok: true,
      text: async () => JSON.stringify(respond(body))
    } as unknown as Response;
  });

  vi.stubGlobal("fetch", fetchMock);

  return { fetchMock, requests };
};

const loadService = async () => {
  vi.resetModules();

  const service = await import("@/helpers/translate/postTranslationService");
  service.setTranslationBatchCoalesceMsForTests(0);
  return service;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cache-only prefetch", () => {
  it("asks the server for an existing row and never for a new translation", async () => {
    const { requests } = createFetchMock((body) => ({
      results: body.items.map((item) => ({ id: item.id, notCached: true }))
    }));
    const service = await loadService();

    const isAvailable = await service.prefetchPostTranslation(CONTENT, "tr");

    expect(isAvailable).toBe(false);
    expect(requests).toHaveLength(1);
    expect(requests[0].body.cacheOnly).toBe(true);
    expect(requests[0].body.items).toHaveLength(1);
    expect(requests[0].body.items[0].id).toBe(
      getTranslationRequestId(CONTENT, "tr")
    );
  });

  it("does not record a miss as 'already in your language'", async () => {
    createFetchMock((body) => ({
      results: body.items.map((item) => ({ id: item.id, notCached: true }))
    }));
    const service = await loadService();

    await service.prefetchPostTranslation(CONTENT, "tr");

    expect(service.readCachedPostTranslation(CONTENT, "tr")).toBeNull();
    expect(service.isPostTranslationSkipped(CONTENT, "tr")).toBe(false);
    expect(
      service.readCachedPostTranslationSourceLocale(CONTENT, "tr")
    ).toBeNull();
  });

  it("warms the local cache when another reader already produced the row", async () => {
    createFetchMock((body) => ({
      build: "structure-v12",
      results: body.items.map((item) => ({
        id: item.id,
        sourceLocale: "en",
        translatedContent:
          "Piyasa bugün sakin, o yüzden uzun bir İngilizce gönderi."
      }))
    }));
    const service = await loadService();

    const isAvailable = await service.prefetchPostTranslation(CONTENT, "tr");

    expect(isAvailable).toBe(true);
    expect(service.readCachedPostTranslation(CONTENT, "tr")).toBe(
      "Piyasa bugün sakin, o yüzden uzun bir İngilizce gönderi."
    );
  });

  it("sends full requests without the cache-only flag", async () => {
    const { requests } = createFetchMock((body) => ({
      results: body.items.map((item) => ({
        id: item.id,
        sourceLocale: "en",
        translatedContent: "Çeviri"
      }))
    }));
    const service = await loadService();

    await service.requestPostTranslation(CONTENT, "tr", { immediate: true });

    expect(requests).toHaveLength(1);
    expect(requests[0].body.cacheOnly).toBeUndefined();
  });

  it("drops a cancelled prefetch before it reaches the network", async () => {
    const { fetchMock } = createFetchMock((body) => ({
      results: body.items.map((item) => ({ id: item.id, notCached: true }))
    }));
    const service = await loadService();

    const pending = service.requestPostTranslation(CONTENT, "tr", {
      cacheOnly: true
    });

    service.cancelPostTranslationPrefetch(CONTENT, "tr");
    await pending;

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("batch shaping", () => {
  it("sends the first batch narrow and packs the rest", async () => {
    const { requests } = createFetchMock((body) => ({
      results: body.items.map((item) => ({
        id: item.id,
        sourceLocale: "de",
        translatedContent: `Çeviri ${item.id}`
      }))
    }));
    const service = await loadService();

    const contents = Array.from(
      { length: 6 },
      (_, index) => `Deutscher Beitrag Nummer ${index} mit etwas Text darin.`
    );

    await Promise.all(
      contents.map((content) => service.requestPostTranslation(content, "tr"))
    );

    await vi.waitFor(() => expect(requests.length).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(requests[0].body.items.length).toBeLessThanOrEqual(
      service.FIRST_BATCH_MAX_SIZE
    );
    expect(
      requests.reduce((total, request) => total + request.body.items.length, 0)
    ).toBe(contents.length);
  });

  it("keeps prefetches in their own smaller batches", async () => {
    const { requests } = createFetchMock((body) => ({
      results: body.items.map((item) => ({ id: item.id, notCached: true }))
    }));
    const service = await loadService();

    expect(service.PREFETCH_BATCH_MAX_SIZE).toBeLessThanOrEqual(
      service.BATCH_MAX_SIZE
    );
    expect(service.FIRST_BATCH_MAX_SIZE).toBeLessThan(service.BATCH_MAX_SIZE);

    await Promise.all(
      Array.from({ length: 4 }, (_, index) =>
        service.prefetchPostTranslation(
          `Deutscher Beitrag Nummer ${index} mit etwas Text darin.`,
          "tr"
        )
      )
    );

    expect(requests.every((request) => request.body.cacheOnly === true)).toBe(
      true
    );
  });
});
