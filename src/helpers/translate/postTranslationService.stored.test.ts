import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashTranslationContent } from "@/helpers/translate/storedTranslationLookup";
import {
  isUsableStoredTranslationRow,
  mayHaveLegacyFalseBareDomain
} from "@/helpers/translate/storedTranslationUsability";
import { TRANSLATION_PIPELINE_VERSION } from "../../../supabase/functions/_shared/translationConstants";
import { hasLegacyFalseBareDomain } from "../../../supabase/functions/_shared/translationCore";

const CONTENT =
  "The market is quiet today, so here is a longer English post about it.";
const TRANSLATION =
  "Piyasa bugün sakin, bu yüzden bununla ilgili daha uzun bir İngilizce gönderi burada.";
const OTHER =
  "Builders shipped a new release this week and everyone seems happy with it.";

interface Recorded {
  body: Record<string, unknown>;
  url: string;
}

const createFetchMock = (options: {
  rpc: (hashes: string[]) => unknown[] | "fail";
}) => {
  const requests: Recorded[] = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      requests.push({ body, url });

      if (url.includes("/rest/v1/rpc/get_post_translations")) {
        const rows = options.rpc(body.p_hashes as string[]);

        if (rows === "fail") {
          return { json: async () => ({}), ok: false, status: 503 };
        }

        return { json: async () => rows, ok: true, status: 200 };
      }

      const items = body.items as Array<{ id: string }>;
      const payload = {
        results: items.map((item) =>
          body.cacheOnly
            ? { id: item.id, notCached: true }
            : {
                id: item.id,
                sourceLocale: "en",
                translatedContent: TRANSLATION
              }
        )
      };

      return {
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => payload,
        ok: true,
        status: 200,
        text: async () => JSON.stringify(payload)
      };
    }) as unknown as typeof fetch
  );

  return {
    edgeRequests: () =>
      requests.filter((request) => request.url.includes("/functions/v1/")),
    rpcRequests: () =>
      requests.filter((request) => request.url.includes("/rest/v1/rpc/"))
  };
};

const storedRow = async (
  content: string,
  overrides: Record<string, unknown> = {}
) => ({
  content_hash: (await hashTranslationContent(content)).current,
  is_noop: false,
  pipeline_version: TRANSLATION_PIPELINE_VERSION,
  source_locale: "en",
  translated_content: TRANSLATION,
  ...overrides
});

const loadService = async () => {
  vi.resetModules();
  const service = await import("@/helpers/translate/postTranslationService");
  service.setTranslationBatchCoalesceMsForTests(0);
  return service;
};

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-test-key");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("stored translations are read from the database first", () => {
  it("serves a stored row without calling the Edge Function", async () => {
    const row = await storedRow(CONTENT);
    const mock = createFetchMock({ rpc: () => [row] });
    const service = await loadService();

    const result = await service.requestPostTranslation(CONTENT, "tr", {
      immediate: true
    });

    expect(result.translatedContent).toBe(TRANSLATION);
    expect(mock.rpcRequests()).toHaveLength(1);
    expect(mock.edgeRequests()).toHaveLength(0);
  });

  it("sends only the misses to the Edge Function", async () => {
    const row = await storedRow(CONTENT);
    const mock = createFetchMock({ rpc: () => [row] });
    const service = await loadService();

    await Promise.all([
      service.requestPostTranslation(CONTENT, "tr", { immediate: true }),
      service.requestPostTranslation(OTHER, "tr", { immediate: true })
    ]);

    const edgeItems = mock
      .edgeRequests()
      .flatMap((request) => request.body.items as Array<{ content: string }>);

    expect(edgeItems.map((item) => item.content)).toEqual([OTHER]);
  });

  it("never calls the Edge Function for a prefetch", async () => {
    const mock = createFetchMock({ rpc: () => [] });
    const service = await loadService();

    const isAvailable = await service.prefetchPostTranslation(CONTENT, "tr");

    expect(isAvailable).toBe(false);
    expect(mock.rpcRequests()).toHaveLength(1);
    expect(mock.edgeRequests()).toHaveLength(0);
  });

  it("falls back to the Edge Function when the lookup fails", async () => {
    const mock = createFetchMock({ rpc: () => "fail" });
    const service = await loadService();

    const result = await service.requestPostTranslation(CONTENT, "tr", {
      immediate: true
    });

    expect(result.translatedContent).toBe(TRANSLATION);
    expect(mock.edgeRequests()).toHaveLength(1);
  });

  it("sends a stored row the function would refuse to the function", async () => {
    // Half untranslated: the source sentence survived in the stored row.
    const row = await storedRow(CONTENT, {
      translated_content: `${TRANSLATION}\n\n${CONTENT}`
    });
    const mock = createFetchMock({ rpc: () => [row] });
    const service = await loadService();

    await service.requestPostTranslation(CONTENT, "tr", { immediate: true });

    expect(mock.edgeRequests()).toHaveLength(1);
  });
});

describe("request coalescing", () => {
  it("sends the misses of neighbouring lookups in one function call", async () => {
    const mock = createFetchMock({ rpc: () => [] });
    const service = await loadService();
    service.setTranslationBatchCoalesceMsForTests(30);
    const contents = Array.from(
      { length: 9 },
      (_, index) => `${CONTENT} And here is sentence number ${index}.`
    );

    // The first screen: a narrow first lookup, then one for the rest.
    await Promise.all(
      contents.map((content) => service.requestPostTranslation(content, "tr"))
    );

    expect(mock.rpcRequests().length).toBeGreaterThan(1);
    expect(mock.edgeRequests()).toHaveLength(1);
    expect(mock.edgeRequests()[0]?.body.items).toHaveLength(9);
  });

  it("looks a text up once, near the screen and then on it", async () => {
    const mock = createFetchMock({ rpc: () => [] });
    const service = await loadService();

    expect(await service.prefetchPostTranslation(CONTENT, "tr")).toBe(false);
    expect(await service.prefetchPostTranslation(CONTENT, "tr")).toBe(false);
    const result = await service.requestPostTranslation(CONTENT, "tr");

    expect(result.translatedContent).toBe(TRANSLATION);
    expect(mock.rpcRequests()).toHaveLength(1);
    expect(mock.edgeRequests()).toHaveLength(1);
  });

  it("does not let a translation the reader asked for wait", async () => {
    const mock = createFetchMock({ rpc: () => [] });
    const service = await loadService();
    service.setTranslationBatchCoalesceMsForTests(60_000);

    const result = await service.requestPostTranslation(CONTENT, "tr", {
      manual: true
    });

    expect(result.translatedContent).toBe(TRANSLATION);
    expect(mock.edgeRequests()).toHaveLength(1);
  });

  it("packs posts that scroll in together into one request", async () => {
    const mock = createFetchMock({ rpc: () => [] });
    const service = await loadService();
    service.setTranslationBatchCoalesceMsForTests(50);

    // The first batch goes out at once.
    await service.requestPostTranslation(CONTENT, "tr");
    await Promise.all([
      service.requestPostTranslation(OTHER, "tr"),
      service.requestPostTranslation(`${OTHER} Second post.`, "tr")
    ]);

    const edge = mock.edgeRequests();
    expect(edge).toHaveLength(2);
    expect(edge[1]?.body.items).toHaveLength(2);
  });
});

describe("stored row rules", () => {
  const base = {
    isNoop: false,
    pipelineVersion: TRANSLATION_PIPELINE_VERSION,
    sourceLocale: "en",
    translatedContent: TRANSLATION
  };

  it("trusts a noop row only from the current pipeline", () => {
    expect(
      isUsableStoredTranslationRow(
        { ...base, isNoop: true, translatedContent: "" },
        CONTENT,
        "tr"
      )
    ).toBe(true);
    expect(
      isUsableStoredTranslationRow(
        { ...base, isNoop: true, pipelineVersion: "structure-v1" },
        CONTENT,
        "tr"
      )
    ).toBe(false);
  });

  it("keeps an older row unless its source carries a typo or a domain-like word", () => {
    const old = { ...base, pipelineVersion: "structure-v9" };

    expect(isUsableStoredTranslationRow(old, CONTENT, "tr")).toBe(true);
    expect(
      isUsableStoredTranslationRow(old, `BIG BRAKING NEWS ${CONTENT}`, "tr")
    ).toBe(false);
    expect(
      isUsableStoredTranslationRow(old, `${CONTENT} see hey.xyz now`, "tr")
    ).toBe(false);
  });

  it("refuses at least every row the function's bare-domain rule refuses", () => {
    const samples = [
      "Read more on hey.xyz today",
      "3.Transfer the funds then 4.Use them",
      "Version v1.2 shipped",
      "Plain sentence with no dots at all",
      "Code `foo.bar` and https://example.com/a.b",
      "Ends with a sentence.Another starts here"
    ];

    for (const sample of samples) {
      if (hasLegacyFalseBareDomain(sample)) {
        expect(mayHaveLegacyFalseBareDomain(sample)).toBe(true);
      }
    }
  });

  it("hashes like the function (SHA-256 hex)", async () => {
    expect((await hashTranslationContent("abc")).current).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });
});
