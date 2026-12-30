import { beforeEach, describe, expect, test, vi } from "vitest";
import { createTranslateHandler } from "../../../server/translateHandler.mjs";
import {
  createTranslationCache,
  hashTranslationContent
} from "../../../server/translationCache.mjs";
import {
  buildTranslationSystemPrompt,
  TRANSLATION_PIPELINE_VERSION
} from "../../../server/translationCore.mjs";

interface ProviderCall {
  body: {
    max_tokens: number;
    messages: Array<{ content: string; role: string }>;
    model: string;
    response_format: { type: string };
    temperature: number;
    thinking: { type: string };
  };
  options: RequestInit;
}

const NDJSON = "application/x-ndjson";

const handler = createTranslateHandler(
  { DEEPSEEK_API_KEY: "test-key" },
  {
    consumeRateLimit: () => true
  }
);
const providerCalls: ProviderCall[] = [];

const makeRequest = (body: unknown, accept?: string) => {
  const payload = Buffer.from(JSON.stringify(body), "utf8");

  return {
    async *[Symbol.asyncIterator]() {
      yield payload;
    },
    headers: {
      ...(accept ? { accept } : {}),
      authorization: "Bearer test-token"
    },
    method: "POST"
  };
};

const makeResponse = () => {
  const chunks: string[] = [];

  return {
    chunks,
    end(chunk?: string) {
      if (chunk) {
        chunks.push(chunk);
      }
    },
    headers: {} as Record<string, string>,
    setHeader(key: string, value: string) {
      this.headers[key.toLowerCase()] = value;
    },
    statusCode: 0,
    write(chunk: string) {
      chunks.push(chunk);
      return true;
    }
  };
};

/** Answers as DeepSeek would, driven by the segments in the user message. */
const stubProvider = (
  respond: (
    userMessage: { segments: string[] },
    callIndex: number
  ) => Record<string, unknown>
) => {
  globalThis.fetch = vi.fn(async (_url, options) => {
    const body = JSON.parse((options as RequestInit).body as string);
    providerCalls.push({ body, options: options as RequestInit });

    const content = JSON.stringify(
      respond(JSON.parse(body.messages[1].content), providerCalls.length)
    );

    return new Response(
      JSON.stringify({
        choices: [{ message: { content } }],
        usage: {
          completion_tokens: 120,
          prompt_cache_hit_tokens: 448,
          prompt_cache_miss_tokens: 62
        }
      }),
      { status: 200 }
    );
  }) as unknown as typeof fetch;
};

/**
 * Stands in for a real translation: every lowercase word changes, tokens stay.
 * A bare "TR:" prefix kept every source word, which the source-residue check
 * rightly reads as an untranslated segment.
 */
const fakeTranslate = (segment: string): string =>
  segment
    .split(/(⟦[^⟧]*⟧)/)
    .map((part) =>
      part.startsWith("⟦")
        ? part
        : part.replace(/\p{Ll}{2,}/gu, (word) => `${word}ı`)
    )
    .join("");

const echoTranslated = (userMessage: { segments: string[] }) => ({
  segments: userMessage.segments.map(
    (segment) => `TR:${fakeTranslate(segment)}`
  ),
  sourceLocale: "en"
});

const readNdjson = (res: ReturnType<typeof makeResponse>) =>
  res.chunks
    .join("")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));

beforeEach(() => {
  providerCalls.length = 0;
  // The handler logs one usage line per provider call by design.
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});

const handlerWithCache = createTranslateHandler(
  {
    DEEPSEEK_API_KEY: "test-key",
    SUPABASE_SERVICE_ROLE_KEY: "service-key",
    SUPABASE_URL: "https://cache.test"
  },
  { consumeRateLimit: () => true }
);

/** Answers the PostgREST read and the provider from one fetch stub. */
const stubCacheAndProvider = (rows: unknown[]) => {
  globalThis.fetch = vi.fn(async (url, options) => {
    if (String(url).includes("/rest/v1/post_translations")) {
      return new Response(JSON.stringify(rows), { status: 200 });
    }

    const body = JSON.parse((options as RequestInit).body as string);
    providerCalls.push({ body, options: options as RequestInit });
    const content = JSON.stringify(
      echoTranslated(JSON.parse(body.messages[1].content))
    );

    return new Response(
      JSON.stringify({ choices: [{ message: { content } }] }),
      {
        status: 200
      }
    );
  }) as unknown as typeof fetch;
};

describe("translate handler", () => {
  test("gates and deduplicates before spending provider calls", async () => {
    stubProvider(echoTranslated);
    const res = makeResponse();

    await handler(
      makeRequest(
        {
          items: [
            {
              content: "merhaba bu bir gönderi ve daha fazla",
              id: "same-language",
              targetLocale: "tr"
            },
            { content: "gm", id: "slang", targetLocale: "tr" },
            {
              content: "The market is moving fast and people are watching.",
              id: "dup-a",
              targetLocale: "tr"
            },
            {
              content: "The market is moving fast and people are watching.",
              id: "dup-b",
              targetLocale: "tr"
            },
            {
              content: "Another completely different sentence to translate.",
              id: "other",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const byId = Object.fromEntries(
      readNdjson(res).map((result) => [result.id, result])
    );

    expect(Object.keys(byId)).toHaveLength(5);
    expect(byId["same-language"]).toMatchObject({
      noTranslationNeeded: true,
      sourceLocale: "tr"
    });
    expect(byId.slang.noTranslationNeeded).toBe(true);
    expect(byId["dup-a"].translatedContent).toBe(
      byId["dup-b"].translatedContent
    );
    expect(providerCalls).toHaveLength(1);
  });

  test("sends a cost optimised, prefix cacheable request", async () => {
    stubProvider(echoTranslated);

    await handler(
      makeRequest(
        {
          items: [
            {
              content: "The market is moving fast and people are watching.",
              id: "a",
              targetLocale: "tr"
            },
            {
              content: "Another completely different sentence to translate.",
              id: "b",
              targetLocale: "de"
            }
          ]
        },
        NDJSON
      ),
      makeResponse()
    );

    expect(providerCalls).toHaveLength(2);

    for (const call of providerCalls) {
      expect(call.body.thinking.type).toBe("disabled");
      expect(call.body.response_format.type).toBe("json_object");
      expect(call.body.temperature).toBe(0);
      expect(call.body.max_tokens).toBeGreaterThan(0);
      expect(call.body.max_tokens).toBeLessThanOrEqual(12_288);
      expect(call.body.model).toBe("deepseek-v4-flash");
      expect(call.options.signal).toBeDefined();
    }

    // Identical prefixes across locales are what earns the 50x cache-hit rate.
    expect(providerCalls[0].body.messages[0].content).toBe(
      providerCalls[1].body.messages[0].content
    );
    expect(providerCalls[0].body.messages[0].content).not.toMatch(
      /Turkish|German/
    );
    expect(providerCalls[0].body.messages[1].content).toContain("Turkish");
    expect(providerCalls[1].body.messages[1].content).toContain("German");
  });

  test("repairs only the segment the model broke", async () => {
    stubProvider((userMessage, callIndex) =>
      callIndex === 1
        ? {
            segments: [
              "Merhaba, simdi bak.",
              ...userMessage.segments
                .slice(1)
                .map((segment) => `TR:${fakeTranslate(segment)}`)
            ],
            sourceLocale: "en"
          }
        : {
            segments: userMessage.segments.map((segment) => `FIX:${segment}`),
            sourceLocale: "en"
          }
    );

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content:
                "Hello @alice, see https://example.com/post now.\n\nSecond paragraph here.",
              id: "repair",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(providerCalls).toHaveLength(2);
    expect(
      JSON.parse(providerCalls[1].body.messages[1].content).segments
    ).toHaveLength(1);
    expect(result.translatedContent).toContain("@alice");
    expect(result.translatedContent).toContain("https://example.com/post");
    expect(result.translatedContent).toContain("FIX:");
  });

  test("never reports a source echo as already in your language", async () => {
    stubProvider((userMessage) => ({
      segments: userMessage.segments,
      sourceLocale: "tr"
    }));

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: "Another completely different sentence to translate.",
              id: "noop",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    // The gate already established this content is not Turkish, so echoing it
    // back cannot mean "no translation needed" — that verdict is what rendered
    // English posts as "already in your language". It must surface as a failure
    // so nothing is cached and the original text stays put.
    expect(result.noTranslationNeeded).toBeUndefined();
    expect(result.error).toBeTruthy();
    expect(result.translatedContent).toBeUndefined();
  });

  test("confirms a same-language echo only when the gate agrees", async () => {
    const content = "merhaba bu bir gönderi ve daha fazla";
    stubProvider((userMessage) => ({
      segments: userMessage.segments,
      sourceLocale: "tr"
    }));

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              confirmLanguage: true,
              content,
              id: "confirm",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(providerCalls.length).toBeGreaterThan(0);
    expect(result.noTranslationNeeded).toBe(true);
    expect(result.sourceLocale).toBe("tr");
    expect(result.error).toBeUndefined();
  });

  test("treats a Malay echo as already readable, not as a failure", async () => {
    // The gate refuses to separate Malay from Indonesian, so the model's own
    // label is the only evidence available for this pair.
    const content = "Kami baru sahaja melancarkan kemas kini terbaharu.";
    stubProvider((userMessage) => ({
      segments: userMessage.segments,
      sourceLocale: "ms"
    }));

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [{ content, id: "malay-echo", targetLocale: "ms" }]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(result.noTranslationNeeded).toBe(true);
    expect(result.translatedContent).toBe("");
    expect(result.error).toBeUndefined();
  });

  test("tells the model a copied segment must be translated", async () => {
    stubProvider((userMessage, callIndex) =>
      callIndex === 1
        ? { segments: userMessage.segments, sourceLocale: "en" }
        : {
            segments: userMessage.segments.map((segment) => `FIX:${segment}`),
            sourceLocale: "en"
          }
    );

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content:
                "Another completely different sentence to translate for you.",
              id: "echo",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(providerCalls).toHaveLength(2);

    const repairMessage = JSON.parse(providerCalls[1].body.messages[1].content);

    expect(repairMessage.note).toBe("retranslate");
    expect(repairMessage.segments).toHaveLength(1);
    expect(readNdjson(res)[0].translatedContent).toContain("FIX:");
  });

  test("never serves a fresh run that kept a paragraph in the source language", async () => {
    const secondParagraph = "I need it as soon as possible today.";
    // The provider translates the first paragraph and copies the second one,
    // including on the repair call.
    stubProvider((userMessage) => ({
      segments: userMessage.segments.map((segment) =>
        segment.includes("as soon as possible")
          ? segment
          : `TR:${fakeTranslate(segment)}`
      ),
      sourceLocale: "en"
    }));

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: `Can someone help me with link to track @hey revenue please.\n\n${secondParagraph}`,
              id: "mixed",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    // Half English under a "translated from English" label is not a
    // translation, and the mixed text differs from the source, so nothing
    // downstream would have noticed it.
    expect(result.error).toBe("Translation came back partly untranslated");
    expect(result.translatedContent).toBeUndefined();
  });

  test("accepts a brand list the provider copies alongside translated prose", async () => {
    const headline =
      ":pink_blossom: BIG BRAKING NEWS: Securitize launches trading for 13 new tokenized stocks on Solana.";
    const intro = "The 13 stocks added by Securitize are:";
    const list = `• Flex $FLEX
• Salesforce $CRM
• Lumentum $LITE
• GameStop $GME
• The Walt Disney Company $DIS`;

    // DeepSeek translates the prose and copies the brand list, because that is
    // the correct output for a list of names. Treating the copy as an echo spent
    // a repair call on the same copy and then refused the whole post.
    stubProvider((userMessage) => ({
      segments: userMessage.segments.map((segment) =>
        segment.startsWith("•") ? segment : `TR:${fakeTranslate(segment)}`
      ),
      sourceLocale: "en"
    }));

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: `${headline}\n\n${intro}\n\n${list}`,
              id: "stock-list",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(result.error).toBeUndefined();
    expect(result.translatedContent).toContain("TR:");
    expect(result.translatedContent).toContain("• Salesforce $CRM");
    // No repair round trip for a copy that was already correct.
    expect(providerCalls).toHaveLength(1);
  });

  test("tells the provider what a headline typo meant", async () => {
    stubProvider(echoTranslated);

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: "BIG BRAKING NEWS: Securitize launches trading today.",
              id: "typo",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const userMessage = JSON.parse(providerCalls[0].body.messages[1].content);

    // `braking` is a real word, so the model cannot tell it is a typo: the hint
    // is what keeps “vehicle brakes” out of a headline.
    expect(userMessage.typos).toEqual([
      { found: "BRAKING NEWS", intended: "breaking news" }
    ]);
    // The hint rides in the user message, never in the cacheable prefix: the
    // prefix still matches the static prompt byte for byte.
    expect(providerCalls[0].body.messages[0].content).toBe(
      buildTranslationSystemPrompt()
    );
  });

  test("a clean post pays nothing for typo hints", async () => {
    stubProvider(echoTranslated);

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: "The market is moving fast and people are watching.",
              id: "clean",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(providerCalls[0].body.messages[1].content).not.toContain("typos");
  });

  test("falls back to a buffered json body without the ndjson header", async () => {
    stubProvider(echoTranslated);
    const res = makeResponse();

    await handler(
      makeRequest({
        items: [
          {
            content: "Another completely different sentence to translate.",
            id: "buffered",
            targetLocale: "tr"
          }
        ]
      }),
      res
    );

    expect(res.headers["content-type"]).toBe("application/json");

    const body = JSON.parse(res.chunks.join(""));

    expect(body.results).toHaveLength(1);
    expect(body.results[0].translatedContent).toContain("TR:");
  });

  test("packs short same-locale posts into one provider call", async () => {
    stubProvider(echoTranslated);
    const res = makeResponse();

    await handler(
      makeRequest(
        {
          items: [
            {
              content: "The market is moving fast and people are watching.",
              id: "a",
              targetLocale: "tr"
            },
            {
              content: "Another completely different sentence to translate.",
              id: "b",
              targetLocale: "tr"
            },
            {
              content: "Friends keep talking about this story every day.",
              id: "c",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const results = readNdjson(res);

    expect(providerCalls).toHaveLength(1);
    expect(
      JSON.parse(providerCalls[0].body.messages[1].content).segments
    ).toHaveLength(3);
    expect(results).toHaveLength(3);
    expect(
      results.every((result) => result.translatedContent?.includes("TR:"))
    ).toBe(true);
    expect(providerCalls[0].body.max_tokens).toBeLessThanOrEqual(12_288);
  });

  test("serves a post_translations hit without calling the provider", async () => {
    const content = "The market is moving fast and people are watching.";
    const { hashTranslationContent } = await import(
      "../../../server/translationCache.mjs"
    );
    const contentHash = await hashTranslationContent(content);
    const cachedHandler = createTranslateHandler(
      {
        DEEPSEEK_API_KEY: "test-key",
        SUPABASE_SERVICE_ROLE_KEY: "service-role",
        SUPABASE_URL: "https://example.supabase.co"
      },
      {
        consumeRateLimit: () => true
      }
    );

    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(
          JSON.stringify([
            {
              content_hash: contentHash,
              is_noop: false,
              source_locale: "en",
              target_locale: "tr",
              translated_content: "Piyasa hizla hareket ediyor."
            }
          ]),
          { status: 200 }
        );
      }

      throw new Error("provider should not be called on a cache hit");
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await cachedHandler(
      makeRequest(
        {
          items: [
            {
              content,
              id: "cached",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(readNdjson(res)[0]).toMatchObject({
      cached: true,
      id: "cached",
      translatedContent: "Piyasa hizla hareket ediyor."
    });
    expect(providerCalls).toHaveLength(0);
  });

  test("re-translates a row that only holds the source text", async () => {
    const source =
      "📰 Solana to Go Parabolic? Here&#8217;s Why SOL Can Explode by 1,100%\nhttps://cryptopotato.com/solana-parabolic/";
    const { hashTranslationContent } = await import(
      "../../../server/translationCache.mjs"
    );
    const contentHash = await hashTranslationContent(source);
    const staleHandler = createTranslateHandler(
      {
        DEEPSEEK_API_KEY: "test-key",
        SUPABASE_SERVICE_ROLE_KEY: "service-role",
        SUPABASE_URL: "https://example.supabase.co"
      },
      {
        consumeRateLimit: () => true
      }
    );

    globalThis.fetch = vi.fn(async (url, options) => {
      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(
          JSON.stringify([
            {
              content_hash: contentHash,
              is_noop: false,
              source_locale: "en",
              target_locale: "tr",
              // Old pipeline output: the source text with a split entity.
              translated_content: source.replace("&#8217;", "& #8217;")
            }
          ]),
          { status: 200 }
        );
      }

      const body = JSON.parse((options as RequestInit).body as string);
      providerCalls.push({ body, options: options as RequestInit });
      const content = JSON.stringify(
        echoTranslated(JSON.parse(body.messages[1].content))
      );

      return new Response(
        JSON.stringify({
          choices: [{ message: { content } }],
          usage: {
            completion_tokens: 120,
            prompt_cache_hit_tokens: 448,
            prompt_cache_miss_tokens: 62
          }
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await staleHandler(
      makeRequest(
        {
          items: [
            {
              content: source,
              id: "stale",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(providerCalls).toHaveLength(1);
    expect(result.cached).toBe(false);
    expect(result.noTranslationNeeded).toBe(false);
    expect(result.translatedContent).toContain("TR:");
  });

  test("re-translates a row that joined unicode dash list lines", async () => {
    const source =
      "New Waitlist: Identity Units\n\n🪂 Register : identityunits.fun/claim\n— Complete All Task\n— Submit EVM Address\n— Done";
    const { hashTranslationContent } = await import(
      "../../../server/translationCache.mjs"
    );
    const contentHash = await hashTranslationContent(source);
    const staleHandler = createTranslateHandler(
      {
        DEEPSEEK_API_KEY: "test-key",
        SUPABASE_SERVICE_ROLE_KEY: "service-role",
        SUPABASE_URL: "https://example.supabase.co"
      },
      {
        consumeRateLimit: () => true
      }
    );

    globalThis.fetch = vi.fn(async (url, options) => {
      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(
          JSON.stringify([
            {
              content_hash: contentHash,
              is_noop: false,
              source_locale: "en",
              target_locale: "tr",
              translated_content:
                "Yeni Bekleme Listesi: Kimlik Birimleri\n\n🪂 Kayıt Ol : identityunits.fun/claim — Tüm Görevleri Tamamla — EVM Adresini Gönder — Tamamlandı"
            }
          ]),
          { status: 200 }
        );
      }

      const body = JSON.parse((options as RequestInit).body as string);
      providerCalls.push({ body, options: options as RequestInit });
      const content = JSON.stringify(
        echoTranslated(JSON.parse(body.messages[1].content))
      );

      return new Response(
        JSON.stringify({
          choices: [{ message: { content } }],
          usage: {
            completion_tokens: 120,
            prompt_cache_hit_tokens: 448,
            prompt_cache_miss_tokens: 62
          }
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await staleHandler(
      makeRequest(
        {
          items: [
            {
              content: source,
              id: "stale-list",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);
    const segments = JSON.parse(providerCalls[0].body.messages[1].content)
      .segments as string[];

    expect(providerCalls).toHaveLength(1);
    expect(
      segments.some((segment) => segment.includes("\n— Complete All Task"))
    ).toBe(true);
    expect(result.cached).toBe(false);
    expect(result.translatedContent).toContain("\n— Completeı Allı Taskı");
  });

  test("re-translates a row that kept a paragraph in the source language", async () => {
    const source =
      "A normal crypto wallet hides a 12-word secret behind a single click for you.\n\n🧩 MPC wallets skip the seed phrase entirely when you create one today.";
    const { hashTranslationContent } = await import(
      "../../../server/translationCache.mjs"
    );
    const contentHash = await hashTranslationContent(source);
    const mixedHandler = createTranslateHandler(
      {
        DEEPSEEK_API_KEY: "test-key",
        SUPABASE_SERVICE_ROLE_KEY: "service-role",
        SUPABASE_URL: "https://example.supabase.co"
      },
      {
        consumeRateLimit: () => true
      }
    );

    globalThis.fetch = vi.fn(async (url, options) => {
      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(
          JSON.stringify([
            {
              content_hash: contentHash,
              is_noop: false,
              source_locale: "en",
              target_locale: "tr",
              // A degraded run: the second paragraph fell back to the source.
              translated_content:
                "Normal bir kripto cüzdanı 12 kelimelik sırrı tek tıklamanın arkasına saklar.\n\n🧩 MPC wallets skip the seed phrase entirely when you create one today."
            }
          ]),
          { status: 200 }
        );
      }

      const body = JSON.parse((options as RequestInit).body as string);
      providerCalls.push({ body, options: options as RequestInit });
      const content = JSON.stringify(
        echoTranslated(JSON.parse(body.messages[1].content))
      );

      return new Response(
        JSON.stringify({
          choices: [{ message: { content } }],
          usage: {
            completion_tokens: 120,
            prompt_cache_hit_tokens: 448,
            prompt_cache_miss_tokens: 62
          }
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await mixedHandler(
      makeRequest(
        {
          items: [
            {
              content: source,
              id: "mixed",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    // Half English under a "translated" label is not a translation, and the row
    // only looked cacheable because the mixed text differs from the source.
    expect(providerCalls).toHaveLength(1);
    expect(result.cached).toBe(false);
    expect(result.translatedContent).toContain("TR:");
  });

  test("ignores a skip verdict the gate would never have made", async () => {
    const source =
      "📰 Solana to Go Parabolic? Here&#8217;s Why SOL Can Explode by 1,100%\nhttps://cryptopotato.com/solana-parabolic/";
    const { hashTranslationContent } = await import(
      "../../../server/translationCache.mjs"
    );
    const contentHash = await hashTranslationContent(source);
    const skipHandler = createTranslateHandler(
      {
        DEEPSEEK_API_KEY: "test-key",
        SUPABASE_SERVICE_ROLE_KEY: "service-role",
        SUPABASE_URL: "https://example.supabase.co"
      },
      {
        consumeRateLimit: () => true
      }
    );

    globalThis.fetch = vi.fn(async (url, options) => {
      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(
          JSON.stringify([
            {
              content_hash: contentHash,
              // A build that echoed the source recorded this row as a skip,
              // which is what labelled English posts as Turkish.
              is_noop: true,
              source_locale: "en",
              target_locale: "tr",
              translated_content: ""
            }
          ]),
          { status: 200 }
        );
      }

      const body = JSON.parse((options as RequestInit).body as string);
      providerCalls.push({ body, options: options as RequestInit });
      const content = JSON.stringify(
        echoTranslated(JSON.parse(body.messages[1].content))
      );

      return new Response(
        JSON.stringify({
          choices: [{ message: { content } }],
          usage: {
            completion_tokens: 120,
            prompt_cache_hit_tokens: 448,
            prompt_cache_miss_tokens: 62
          }
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await skipHandler(
      makeRequest(
        {
          items: [
            {
              content: source,
              id: "bogus-skip",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(providerCalls).toHaveLength(1);
    expect(result.cached).toBe(false);
    expect(result.noTranslationNeeded).toBe(false);
    expect(result.translatedContent).toContain("TR:");
  });

  test("accepts requests without an access token", async () => {
    const res = makeResponse();

    await handler(
      {
        async *[Symbol.asyncIterator]() {
          yield Buffer.from("{}", "utf8");
        },
        headers: {},
        method: "POST"
      },
      res
    );

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.chunks.join(""))).toMatchObject({
      message: "Invalid translation request"
    });
  });

  test("returns 429 when the rate limiter is exhausted", async () => {
    const limitedHandler = createTranslateHandler(
      { DEEPSEEK_API_KEY: "test-key" },
      {
        consumeRateLimit: () => false
      }
    );
    const res = makeResponse();

    await limitedHandler(
      makeRequest({
        items: [
          {
            content: "Another completely different sentence to translate.",
            id: "limited",
            targetLocale: "tr"
          }
        ]
      }),
      res
    );

    expect(res.statusCode).toBe(429);
    expect(res.headers["retry-after"]).toBe("60");
    expect(JSON.parse(res.chunks.join(""))).toMatchObject({
      message: "Too many requests"
    });
  });
});

describe("cache-only prefetch", () => {
  const CACHE_ONLY_CONTENT =
    "The market is moving fast and people are watching it closely today.";

  const createCacheHandler = () =>
    createTranslateHandler(
      {
        DEEPSEEK_API_KEY: "test-key",
        SUPABASE_SERVICE_ROLE_KEY: "service-role",
        SUPABASE_URL: "https://example.supabase.co"
      },
      { consumeRateLimit: () => true }
    );

  test("a miss costs a lookup and never a provider call", async () => {
    const requestedUrls: string[] = [];

    globalThis.fetch = vi.fn(async (url) => {
      requestedUrls.push(String(url));

      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }

      throw new Error("provider must not be called for a cache-only miss");
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await createCacheHandler()(
      makeRequest(
        {
          cacheOnly: true,
          items: [
            { content: CACHE_ONLY_CONTENT, id: "prefetch", targetLocale: "tr" }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(result.notCached).toBe(true);
    expect(result.translatedContent).toBeUndefined();
    expect(result.noTranslationNeeded).toBeUndefined();
    expect(providerCalls).toHaveLength(0);
    expect(
      requestedUrls.every((url) => url.includes("post_translations"))
    ).toBe(true);
  });

  test("a hit is served from post_translations", async () => {
    const { hashTranslationContent } = await import(
      "../../../server/translationCache.mjs"
    );
    const contentHash = await hashTranslationContent(CACHE_ONLY_CONTENT);

    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(
          JSON.stringify([
            {
              content_hash: contentHash,
              is_noop: false,
              source_locale: "en",
              target_locale: "tr",
              translated_content: "Piyasa hızla hareket ediyor."
            }
          ]),
          { status: 200 }
        );
      }

      throw new Error("provider must not be called for a cache-only hit");
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await createCacheHandler()(
      makeRequest(
        {
          cacheOnly: true,
          items: [
            {
              content: CACHE_ONLY_CONTENT,
              id: "prefetch-hit",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(readNdjson(res)[0]).toMatchObject({
      cached: true,
      id: "prefetch-hit",
      translatedContent: "Piyasa hızla hareket ediyor."
    });
    expect(providerCalls).toHaveLength(0);
  });

  test("without the flag a miss still translates", async () => {
    stubProvider(echoTranslated);

    globalThis.fetch = vi.fn(async (url, options) => {
      if (String(url).includes("/rest/v1/post_translations")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }

      const body = JSON.parse((options as RequestInit).body as string);
      providerCalls.push({ body, options: options as RequestInit });
      const content = JSON.stringify(
        echoTranslated(JSON.parse(body.messages[1].content))
      );

      return new Response(
        JSON.stringify({ choices: [{ message: { content } }], usage: {} }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const res = makeResponse();

    await createCacheHandler()(
      makeRequest(
        {
          items: [
            { content: CACHE_ONLY_CONTENT, id: "read", targetLocale: "tr" }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(providerCalls).toHaveLength(1);
    expect(readNdjson(res)[0].translatedContent).toContain("TR:");
  });
});

describe("reply context and Chinese variant", () => {
  test("sends the reply context to the provider without translating it", async () => {
    stubProvider(echoTranslated);

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: "yep, exactly this",
              context: "We are shipping the new airdrop tomorrow.",
              id: "reply",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(providerCalls).toHaveLength(1);

    const userMessage = JSON.parse(
      providerCalls[0].body.messages[1].content
    ) as { context?: string; segments: string[] };

    expect(userMessage.context).toBe(
      "We are shipping the new airdrop tomorrow."
    );
    expect(userMessage.segments.join(" ")).not.toContain("airdrop tomorrow");
    expect(providerCalls[0].body.messages[0].content).not.toContain(
      "airdrop tomorrow"
    );
  });

  test("converts a Traditional post for a zh reader without a provider call", async () => {
    stubProvider(echoTranslated);

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: "這個項目的空投很值得參加",
              id: "traditional",
              targetLocale: "zh"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    const [result] = readNdjson(res);

    expect(providerCalls).toHaveLength(0);
    expect(result.translatedContent).toBe("这个项目的空投很值得参加");
    expect(result.sourceLocale).toBe("zh-hant");
    expect(result.noTranslationNeeded).toBe(false);
  });

  test("translates the foreign part of a mixed Traditional post", async () => {
    stubProvider((userMessage) => ({
      segments: userMessage.segments.map(() => "空投已经上线，大家可以参与了"),
      sourceLocale: "en"
    }));

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content: "Airdrops are live.\n\n這個項目很棒",
              id: "mixed",
              targetLocale: "zh"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(providerCalls).toHaveLength(1);

    const userMessage = JSON.parse(
      providerCalls[0].body.messages[1].content
    ) as {
      segments: string[];
    };

    expect(userMessage.segments.join(" ")).toContain("Airdrops");
    expect(readNdjson(res)[0].translatedContent).toContain("这个项目很棒");
  });
});

describe("cache rows written before the typo rule", () => {
  const TYPO_POST = "BIG BRAKING NEWS: Securitize launches trading today.";
  const CLEAN_POST = "The market is moving fast and people are watching it.";

  const cacheRow = async (
    content: string,
    translated: string,
    version: string
  ) => ({
    content_hash: await hashTranslationContent(content),
    is_noop: false,
    pipeline_version: version,
    source_locale: "en",
    target_locale: "tr",
    translated_content: translated
  });

  const requestPost = async (content: string) => {
    const res = makeResponse();
    await handlerWithCache(
      makeRequest(
        { items: [{ content, id: "cached", targetLocale: "tr" }] },
        NDJSON
      ),
      res
    );

    return readNdjson(res)[0];
  };

  test("re-translates a typo post stored by an older pipeline", async () => {
    const stored = "BÜYÜK FREN HABERİ: Securitize bugün işlem başlatıyor.";
    stubCacheAndProvider([await cacheRow(TYPO_POST, stored, "structure-v15")]);

    const result = await requestPost(TYPO_POST);

    // "FREN" is readable Turkish for vehicle brakes, and nothing in the row
    // betrays it: only a typo post written before the rule is re-translated.
    expect(providerCalls).toHaveLength(1);
    expect(result.translatedContent).not.toBe(stored);
  });

  test("serves a typo post written by the current pipeline", async () => {
    const stored = "SON DAKİKA: Securitize bugün işlem başlatıyor.";
    stubCacheAndProvider([
      await cacheRow(TYPO_POST, stored, TRANSLATION_PIPELINE_VERSION)
    ]);

    const result = await requestPost(TYPO_POST);

    expect(providerCalls).toHaveLength(0);
    expect(result.cached).toBe(true);
    expect(result.translatedContent).toBe(stored);
  });

  test("leaves a clean post written by an older pipeline alone", async () => {
    const stored = "Piyasa hızlı hareket ediyor ve insanlar onu izliyor.";
    stubCacheAndProvider([await cacheRow(CLEAN_POST, stored, "structure-v15")]);

    const result = await requestPost(CLEAN_POST);

    expect(providerCalls).toHaveLength(0);
    expect(result.translatedContent).toBe(stored);
  });

  test("re-translates a glued numbered list post stored by an older pipeline", async () => {
    const post = "3.Transfer money to these alt accounts today.";
    const stored = "3.Transfer bugün bu alt hesaplara para gönder.";
    stubCacheAndProvider([await cacheRow(post, stored, "structure-v16")]);

    const result = await requestPost(post);

    expect(providerCalls).toHaveLength(1);
    expect(result.translatedContent).not.toBe(stored);
  });

  test("leaves a real bare-domain post written by structure-v16 in cache", async () => {
    const post = "Read the full guide on hey.xyz/posts/123 today.";
    const stored = "Tam rehberi bugün hey.xyz/posts/123 üzerinden oku.";
    stubCacheAndProvider([await cacheRow(post, stored, "structure-v16")]);

    const result = await requestPost(post);

    expect(providerCalls).toHaveLength(0);
    expect(result.cached).toBe(true);
    expect(result.translatedContent).toBe(stored);
  });
});

describe("server latency and resilience upgrades", () => {
  test("filters PostgREST reads by target_locale and serves repeat hits from memory LRU", async () => {
    const fetchUrls: string[] = [];
    const hash = await hashTranslationContent("Hello fast cache");

    globalThis.fetch = vi.fn(async (url) => {
      fetchUrls.push(String(url));
      return new Response(
        JSON.stringify([
          {
            content_hash: hash,
            is_noop: false,
            pipeline_version: "structure-v16",
            source_locale: "en",
            target_locale: "tr",
            translated_content: "Merhaba hızlı önbellek"
          }
        ]),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const cache = createTranslationCache(
      {
        SUPABASE_SERVICE_ROLE_KEY: "service-key",
        SUPABASE_URL: "https://cache.test"
      },
      { memoryCache: true }
    );

    const first = await cache?.read([hash], ["tr"]);
    const second = await cache?.read([hash], ["tr"]);

    expect(fetchUrls).toHaveLength(1);
    expect(fetchUrls[0]).toContain('target_locale=in.("tr")');
    expect(first?.get(`${hash}:tr`)?.translatedContent).toBe(
      "Merhaba hızlı önbellek"
    );
    expect(second?.get(`${hash}:tr`)?.translatedContent).toBe(
      "Merhaba hızlı önbellek"
    );
  });

  test("streams healthy packed items before a degraded sibling finishes repairing", async () => {
    let releaseSlowRepair: (() => void) | null = null;
    const emittedBeforeRepair: string[] = [];

    globalThis.fetch = vi.fn(async (_url, options) => {
      const body = JSON.parse((options as RequestInit).body as string);
      const userMessage = JSON.parse(body.messages[1].content) as {
        jobs?: Array<{ segmentCount: number }>;
        segments: string[];
      };

      // Packed call: first item translates cleanly, second echoes verbatim (degraded).
      if (userMessage.jobs?.length === 2) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    segments: [
                      fakeTranslate(userMessage.segments[0]),
                      userMessage.segments[1]
                    ],
                    sourceLocales: ["en", "en"]
                  })
                }
              }
            ]
          }),
          { status: 200 }
        );
      }

      // Single-post fallback repair for the degraded sibling waits on a gate.
      await new Promise<void>((resolve) => {
        releaseSlowRepair = resolve;
      });

      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  segments: userMessage.segments.map((segment) =>
                    fakeTranslate(segment)
                  ),
                  sourceLocale: "en"
                })
              }
            }
          ]
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const res = makeResponse();
    const originalWrite = res.write.bind(res);
    res.write = (chunk: string) => {
      const parsed = JSON.parse(chunk.trim()) as { id: string };
      if (releaseSlowRepair) {
        emittedBeforeRepair.push(parsed.id);
      } else {
        emittedBeforeRepair.push(parsed.id);
      }

      return originalWrite(chunk);
    };

    const jobPromise = handler(
      makeRequest(
        {
          items: [
            {
              content:
                "Healthy packed item should stream to the reader right away on arrival.",
              id: "fast-packed",
              targetLocale: "tr"
            },
            {
              content:
                "Degraded sibling needs a slower fallback repair before it can arrive.",
              id: "slow-repair",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    // Wait until the slow repair gate is installed.
    for (let attempt = 0; attempt < 20 && !releaseSlowRepair; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }

    expect(emittedBeforeRepair).toEqual(["fast-packed"]);

    releaseSlowRepair?.();
    await jobPromise;

    expect(readNdjson(res).map((item) => item.id)).toEqual([
      "fast-packed",
      "slow-repair"
    ]);
  });

  test("retries once after a transient 503 from the translation provider", async () => {
    let attempts = 0;

    globalThis.fetch = vi.fn(async (_url, options) => {
      attempts += 1;

      if (attempts === 1) {
        return new Response("Service unavailable", { status: 503 });
      }

      const body = JSON.parse((options as RequestInit).body as string);
      const userMessage = JSON.parse(body.messages[1].content) as {
        segments: string[];
      };

      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify(echoTranslated(userMessage))
              }
            }
          ]
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const res = makeResponse();
    await handler(
      makeRequest(
        {
          items: [
            {
              content:
                "A transient gateway error should recover automatically on retry.",
              id: "retry-503",
              targetLocale: "tr"
            }
          ]
        },
        NDJSON
      ),
      res
    );

    expect(attempts).toBe(2);
    expect(readNdjson(res)[0].error).toBeUndefined();
    expect(readNdjson(res)[0].translatedContent).toContain("TR:");
  });
});
