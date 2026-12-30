import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BASE_USDC_ADDRESS } from "@/helpers/tokenizedStockTrade/chain";
import { clearInFlightDedupe } from "@/helpers/tokenizedStockTrade/inFlightDedupe";
import {
  isRelayStockSwapQuote,
  quoteRelayStockSwap,
  type RelayApiStockSwapQuote
} from "@/helpers/tokenizedStockTrade/relayTradeApi";
import type { StockSwapQuote } from "@/helpers/tokenizedStockTrade/swap";

const SUPABASE_URL = "https://project.supabase.co";
const ANON_KEY = "anon-key";
const RELAY_TRADE_URL = `${SUPABASE_URL}/functions/v1/relay-trade`;

const AAPLc = "0xb200000000000000000000C2e324d24d7eEcd1fb" as const;
const OWNER = "0x1111111111111111111111111111111111111111" as const;
const APPROVE_TO = "0x2222222222222222222222222222222222222222" as const;
const ROUTER = "0x3333333333333333333333333333333333333333" as const;

const BARE_QUOTE: StockSwapQuote = {
  amountIn: 1_000_000n,
  amountOut: 257_000n,
  amountOutMinimum: 245_000n
};

const RELAY_QUOTE: RelayApiStockSwapQuote = {
  ...BARE_QUOTE,
  isIndicative: false,
  requestId: "0xrequest",
  source: "relay-api",
  steps: [
    {
      data: "0x095ea7b3",
      id: "approve",
      to: APPROVE_TO,
      value: 0n
    },
    {
      data: "0x12345678",
      id: "swap",
      to: ROUTER,
      value: 0n
    }
  ]
};

/** The flattened recipe the proxy hands the client: an approval, then the swap. */
const approvalAndSwapPayload = () => ({
  quote: {
    amountOut: "257000",
    requestId: "0xrequest",
    steps: [
      { data: "0x095ea7b3", id: "approve", to: APPROVE_TO, value: "0" },
      { data: "0x12345678", id: "swap", to: ROUTER, value: "0" }
    ]
  }
});

const stubFetch = (payload: unknown, status = 200) => {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify(payload), {
        headers: { "Content-Type": "application/json" },
        status
      })
  );

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

/** The body of the one call the mock saw. */
const readRequestBody = (fetchMock: ReturnType<typeof stubFetch>) =>
  JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));

beforeEach(() => {
  clearInFlightDedupe();
  vi.stubEnv("VITE_SUPABASE_URL", SUPABASE_URL);
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", ANON_KEY);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("isRelayStockSwapQuote", () => {
  it("recognizes a Relay quote and rejects every other quote", () => {
    expect(isRelayStockSwapQuote(RELAY_QUOTE)).toBe(true);
    expect(isRelayStockSwapQuote(BARE_QUOTE)).toBe(false);
    expect(isRelayStockSwapQuote(null)).toBe(false);
  });
});

describe("quoteRelayStockSwap", () => {
  it("asks for the stock against USDC when buying", async () => {
    const fetchMock = stubFetch(approvalAndSwapPayload());

    await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "usdc",
      side: "buy",
      token: AAPLc
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(RELAY_TRADE_URL);
    expect(readRequestBody(fetchMock)).toEqual({
      amount: "1000000",
      destinationCurrency: AAPLc,
      originCurrency: BASE_USDC_ADDRESS,
      user: OWNER
    });
  });

  /**
   * Relay keeps the native sentinel on the wire and wraps it inside its own
   * route, so the client must not substitute WETH for it.
   */
  it("pays in the native sentinel when buying with ETH", async () => {
    const fetchMock = stubFetch({
      quote: {
        amountOut: "257000",
        requestId: "0xrequest",
        steps: [
          { data: "0x12345678", id: "swap", to: ROUTER, value: "1000000" }
        ]
      }
    });

    await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "eth",
      side: "buy",
      token: AAPLc
    });

    expect(readRequestBody(fetchMock)).toEqual({
      amount: "1000000",
      destinationCurrency: AAPLc,
      originCurrency: "0x0000000000000000000000000000000000000000",
      user: OWNER
    });
  });

  /** The ETH a native buy spends travels as the step's own value. */
  it("carries the native value through the swap step", async () => {
    stubFetch({
      quote: {
        amountOut: "257000",
        requestId: "0xrequest",
        steps: [
          { data: "0x12345678", id: "swap", to: ROUTER, value: "1000000" }
        ]
      }
    });

    const quote = await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "eth",
      side: "buy",
      token: AAPLc
    });

    expect(quote?.steps[0]?.value).toBe(1_000_000n);
  });

  it("asks for USDC against the stock when selling", async () => {
    const fetchMock = stubFetch(approvalAndSwapPayload());

    await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 500n,
      cashAsset: "usdc",
      side: "sell",
      token: AAPLc
    });

    expect(readRequestBody(fetchMock)).toEqual({
      amount: "500",
      destinationCurrency: BASE_USDC_ADDRESS,
      originCurrency: AAPLc,
      user: OWNER
    });
  });

  it("decodes the recipe, its order and its floor", async () => {
    stubFetch(approvalAndSwapPayload());

    const quote = await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "usdc",
      side: "buy",
      token: AAPLc
    });

    expect(quote).not.toBeNull();
    expect(quote?.source).toBe("relay-api");
    expect(quote?.amountIn).toBe(1_000_000n);
    expect(quote?.amountOut).toBe(257_000n);
    // Two percent of 257,000, the slippage the proxy fixes on its side.
    expect(quote?.amountOutMinimum).toBe(251_860n);
    expect(quote?.requestId).toBe("0xrequest");
    expect(quote?.steps.map((step) => step.id)).toEqual(["approve", "swap"]);
    expect(quote?.steps.map((step) => step.to)).toEqual([APPROVE_TO, ROUTER]);
    expect(quote?.steps.map((step) => step.data)).toEqual([
      "0x095ea7b3",
      "0x12345678"
    ]);
  });

  it("reads the recipe's own label for each step", async () => {
    stubFetch({
      quote: {
        amountOut: "257000",
        requestId: null,
        steps: [{ data: "0x12345678", id: "swap", to: ROUTER, value: "0" }]
      }
    });

    const quote = await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "usdc",
      side: "buy",
      token: AAPLc
    });

    expect(quote?.steps[0]?.id).toBe("swap");
    expect(quote?.requestId).toBeNull();
  });

  /**
   * Relay's own refusal shape. The proxy turns "no route" into a null quote, so
   * the client reads the same null it reads for a transport failure.
   */
  it("returns null for a quote the proxy refused", async () => {
    stubFetch({
      error: "NO_SWAP_ROUTES_FOUND",
      message: "no routes found",
      quote: null
    });

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
  });

  it("returns null for an amount-too-low 200 refusal payload", async () => {
    stubFetch({
      error: "AMOUNT_TOO_LOW",
      message: "Amount is too small to be swapped",
      quote: null
    });

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 10_000n,
        cashAsset: "usdc",
        indicative: true,
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
  });

  it("returns null when the proxy answers with an error status", async () => {
    stubFetch({ message: "Quote failed" }, 502);

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
  });

  it("returns null when the request cannot be sent at all", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      })
    );

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
  });

  it("does not call the proxy for a zero amount", async () => {
    const fetchMock = stubFetch(approvalAndSwapPayload());

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 0n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses a recipe with no steps", async () => {
    stubFetch({ quote: { amountOut: "257000", requestId: null, steps: [] } });

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
  });

  /**
   * The preview answer: Relay prices the trade and deliberately sends no
   * calldata, so a steps-less indicative quote is the expected shape rather than
   * a malformed one.
   */
  it("accepts a priced preview with no calldata", async () => {
    const fetchMock = stubFetch({
      quote: {
        amountOut: "257000",
        indicative: true,
        requestId: "0x",
        steps: []
      }
    });

    const quote = await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "usdc",
      indicative: true,
      side: "buy",
      token: AAPLc
    });

    expect(readRequestBody(fetchMock)).toEqual({
      amount: "1000000",
      destinationCurrency: AAPLc,
      indicative: true,
      originCurrency: BASE_USDC_ADDRESS,
      user: OWNER
    });
    expect(quote?.isIndicative).toBe(true);
    expect(quote?.steps).toEqual([]);
    expect(quote?.amountOut).toBe(257_000n);
  });

  it("does not mark an executable quote as a preview", async () => {
    stubFetch(approvalAndSwapPayload());

    const quote = await quoteRelayStockSwap({
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "usdc",
      side: "buy",
      token: AAPLc
    });

    expect(quote?.isIndicative).toBe(false);
  });

  /**
   * The same amount is asked for by the preview, a re-render and the trade
   * itself; Relay's guidance is to spend one request on all of them.
   */
  it("collapses identical in-flight quotes into one request", async () => {
    const fetchMock = stubFetch(approvalAndSwapPayload());
    const params = {
      account: OWNER,
      amountIn: 1_000_000n,
      cashAsset: "usdc" as const,
      side: "buy" as const,
      token: AAPLc
    };

    const [first, second] = await Promise.all([
      quoteRelayStockSwap(params),
      quoteRelayStockSwap(params)
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toStrictEqual(second);
  });

  it("does not collapse distinct amounts", async () => {
    const fetchMock = stubFetch(approvalAndSwapPayload());

    await Promise.all([
      quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      }),
      quoteRelayStockSwap({
        account: OWNER,
        amountIn: 2_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  /**
   * A recipe longer than a stock trade has ever needed is junk rather than a
   * route, and walking it would spend the user's gas on something unexpected.
   */
  it("refuses a recipe longer than a stock trade", async () => {
    stubFetch({
      quote: {
        amountOut: "257000",
        requestId: null,
        steps: Array.from({ length: 9 }, () => ({
          data: "0x12345678",
          id: "swap",
          to: ROUTER,
          value: "0"
        }))
      }
    });

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
  });

  it("refuses a recipe whose transaction is malformed", async () => {
    const malformedSteps = [
      {
        description: "a `to` that is not an address",
        step: { data: "0x1234", id: "s", to: "0xnope", value: "0" }
      },
      {
        description: "calldata that is not hex",
        step: { data: "0xzz", id: "s", to: ROUTER, value: "0" }
      },
      {
        description: "empty calldata",
        step: { data: "0x", id: "s", to: ROUTER, value: "0" }
      },
      {
        description: "a value that is not a number",
        step: { data: "0x1234", id: "s", to: ROUTER, value: "1.5" }
      },
      {
        description: "a missing value",
        step: { data: "0x1234", id: "s", to: ROUTER }
      },
      {
        description: "a value sent as a number",
        step: { data: "0x1234", id: "s", to: ROUTER, value: 1000 }
      }
    ];

    for (const { description, step } of malformedSteps) {
      stubFetch({
        quote: { amountOut: "257000", requestId: null, steps: [step] }
      });

      const quote = await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      });

      expect(quote, description).toBeNull();
    }
  });

  it("refuses a quote with no output amount", async () => {
    stubFetch({
      quote: {
        requestId: null,
        steps: [{ data: "0x12345678", id: "swap", to: ROUTER, value: "0" }]
      }
    });

    expect(
      await quoteRelayStockSwap({
        account: OWNER,
        amountIn: 1_000_000n,
        cashAsset: "usdc",
        side: "buy",
        token: AAPLc
      })
    ).toBeNull();
  });
});
