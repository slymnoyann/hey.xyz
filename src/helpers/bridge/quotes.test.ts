import { describe, expect, it } from "vitest";
import type { AcrossBridgeRaw } from "@/helpers/across/types";
import {
  type BridgeProviderId,
  type BridgeQuote,
  fromAcrossQuote,
  fromGasZipQuote,
  fromLifiQuote,
  fromRelayQuote,
  isAcrossEligibleRoute,
  isGasZipEligibleRoute,
  isRelayEligibleRoute,
  oneQuotePerCarrier,
  sortBridgeQuotes,
  tagBridgeQuotes
} from "@/helpers/bridge/quotes";
import type { GasZipQuote } from "@/helpers/gaszip/types";
import {
  LIFI_NATIVE_TOKEN_ADDRESS,
  type LifiQuote
} from "@/helpers/lifi/types";
import type { RelayBridgeRaw } from "@/helpers/relay/types";

const makeQuote = (
  provider: BridgeProviderId,
  receiveRaw: bigint,
  durationSeconds: number | null,
  rest: Partial<BridgeQuote> = {}
): BridgeQuote =>
  ({
    durationSeconds,
    id: provider,
    payRaw: 1_000_000n,
    provider,
    receiveDecimals: 6,
    receiveRaw,
    receiveUsd: null,
    ...rest
  }) as unknown as BridgeQuote;

const order = (quotes: BridgeQuote[]) => quotes.map(({ id }) => id);

const GAS_ZIP_QUOTE: GasZipQuote = {
  calldata: "0x010039",
  depositChainId: 8453,
  depositWei: "1000000000000000",
  expectedWei: "599131010000000",
  expiresAt: 1_700_000_060_000,
  gasWei: "868990000000",
  quotedAt: 1_700_000_000_000,
  speedSeconds: 7,
  toAddress: "0x1004000000000000000000000000000000000004",
  usd: 2.078
};

describe("sortBridgeQuotes", () => {
  const slow = makeQuote("lifi", 997_500n, 1080);
  const quick = makeQuote("relay", 997_300n, 1);
  const middle = makeQuote("across", 997_400n, 40);

  it("puts the most first, or the soonest", () => {
    expect(order(sortBridgeQuotes([quick, middle, slow], "CHEAPEST"))).toEqual([
      "lifi",
      "across",
      "relay"
    ]);
    expect(order(sortBridgeQuotes([slow, middle, quick], "FASTEST"))).toEqual([
      "relay",
      "across",
      "lifi"
    ]);
  });

  it("weighs the wait against the money when asked for the best", () => {
    // Two cents on a hundred dollars are not worth eighteen minutes.
    expect(
      order(sortBridgeQuotes([slow, quick], "BEST", { payUsd: 100 }))[0]
    ).toBe("relay");
    // Ten dollars on fifty thousand are.
    expect(
      order(sortBridgeQuotes([slow, quick], "BEST", { payUsd: 50_000 }))[0]
    ).toBe("lifi");
    expect(order(sortBridgeQuotes([slow, quick], "BEST"))[0]).toBe("relay");
  });

  it("goes by what is paid where the receipt is fixed", () => {
    // A better rate, but for more than was asked for.
    const more = makeQuote("across", 1_000_300n, 4, { payRaw: 1_000_450n });
    const fair = makeQuote("relay", 1_000_000n, 4, { payRaw: 1_000_310n });

    for (const preference of ["BEST", "CHEAPEST"] as const) {
      expect(
        order(
          sortBridgeQuotes([more, fair], preference, { isExactReceipt: true })
        )[0]
      ).toBe("relay");
      expect(order(sortBridgeQuotes([more, fair], preference))[0]).toBe(
        "across"
      );
    }

    expect(tagBridgeQuotes([more, fair], true).cheapest).toBe("relay");
  });

  it("goes by what arrives, not by each provider's own dollar price", () => {
    const less = makeQuote("lifi", 498n, 4, { receiveUsd: 78.1 });
    const more = makeQuote("across", 499n, 4, { receiveUsd: 77.8 });

    expect(order(sortBridgeQuotes([less, more], "CHEAPEST"))[0]).toBe("across");
  });

  it("keeps one without a time last among the fast", () => {
    const silent = makeQuote("gaszip", 999_999n, null);

    expect(order(sortBridgeQuotes([silent, slow], "FASTEST"))[0]).toBe("lifi");
    expect(sortBridgeQuotes([], "BEST")).toEqual([]);
  });
});

describe("oneQuotePerCarrier", () => {
  it("lets the better of two ways to the same carrier stand for both", () => {
    const direct = makeQuote("relay", 999_600n, 1);
    const through = makeQuote("lifi", 997_100n, 1, { id: "relay" });
    const other = makeQuote("lifi", 997_000n, 4, { id: "layerswap" });

    expect(oneQuotePerCarrier([through, other, direct])).toEqual([
      direct,
      other
    ]);
  });
});

describe("tagBridgeQuotes", () => {
  it("names the cheapest and, where it is ahead, the fastest", () => {
    const quotes = [
      makeQuote("lifi", 997_500n, 1080),
      makeQuote("relay", 997_300n, 1),
      makeQuote("across", 997_200n, 12)
    ];

    expect(tagBridgeQuotes(quotes)).toEqual({
      cheapest: "lifi",
      fastest: "relay"
    });
  });

  it("does not call one fast that is a second ahead, nor one alone", () => {
    expect(
      tagBridgeQuotes([
        makeQuote("relay", 997_300n, 1),
        makeQuote("across", 997_200n, 3)
      ]).fastest
    ).toBeNull();
    expect(tagBridgeQuotes([makeQuote("relay", 997_300n, 1)])).toEqual({
      cheapest: null,
      fastest: null
    });
  });
});

const LIFI_QUOTE = {
  approvalAddress: null,
  executionDuration: 1,
  feeCosts: [{ amountUSD: "0.25", name: "LIFI Fixed Fee" }],
  fromAmount: "100000000",
  fromAmountUSD: "99.98",
  gasCosts: [{ amountUSD: "0.0035", name: "SEND" }],
  gasTopUpUsd: null,
  quotedAt: 1_700_000_000_000,
  toAmount: "99734320",
  toAmountMin: "99734320",
  toAmountUSD: "99.70",
  tool: "across",
  toolLogoURI: "https://example.com/across.svg",
  toolName: "AcrossV4",
  toToken: { decimals: 6 }
} as unknown as LifiQuote;

describe("fromLifiQuote", () => {
  it("knows a carrier that is asked directly as well", () => {
    expect(fromLifiQuote(LIFI_QUOTE)).toMatchObject({
      feeUsd: 0.25,
      gasUsd: 0.0035,
      id: "across",
      payRaw: 100_000_000n,
      viaLabel: "Across"
    });
  });

  it("names the others without their version, but with their mode", () => {
    expect(
      fromLifiQuote({
        ...LIFI_QUOTE,
        gasTopUpUsd: 1.99,
        tool: "stargateV2",
        toolName: "StargateV2 (Fast mode)"
      })
    ).toMatchObject({
      gasTopUp: { raw: null, usd: 1.99 },
      id: "stargateV2",
      logo: "https://example.com/across.svg",
      viaLabel: "Stargate (Fast mode)"
    });
  });
});

describe("isGasZipEligibleRoute", () => {
  const base = {
    fromChainId: 8453,
    fromTokenAddress: LIFI_NATIVE_TOKEN_ADDRESS,
    toChainId: 42161,
    toNativeTokenAddress: LIFI_NATIVE_TOKEN_ADDRESS,
    toTokenAddress: LIFI_NATIVE_TOKEN_ADDRESS
  };

  it("accepts native to native across two supported chains", () => {
    expect(isGasZipEligibleRoute(base)).toBe(true);
  });

  it("rejects ERC-20 deposits", () => {
    expect(
      isGasZipEligibleRoute({
        ...base,
        fromTokenAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
      })
    ).toBe(false);
  });

  it("rejects ERC-20 destinations", () => {
    expect(
      isGasZipEligibleRoute({
        ...base,
        toTokenAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
      })
    ).toBe(false);
  });

  it("rejects same-chain transfers", () => {
    expect(
      isGasZipEligibleRoute({ ...base, toChainId: base.fromChainId })
    ).toBe(false);
  });

  it("rejects chains without a pinned forwarder", () => {
    expect(isGasZipEligibleRoute({ ...base, fromChainId: 288 })).toBe(false);
  });

  it("accepts Lens as the destination chain", () => {
    expect(isGasZipEligibleRoute({ ...base, toChainId: 232 })).toBe(true);
  });

  it("accepts a Lens deposit to another outbound chain", () => {
    expect(isGasZipEligibleRoute({ ...base, fromChainId: 232 })).toBe(true);
  });

  it("rejects destinations missing from the outbound list", () => {
    expect(isGasZipEligibleRoute({ ...base, toChainId: 3586256 })).toBe(false);
  });

  it("accepts outbound-only destinations", () => {
    for (const toChainId of [1776, 4663, 4217]) {
      expect(isGasZipEligibleRoute({ ...base, toChainId })).toBe(true);
    }
  });
});

describe("fromGasZipQuote", () => {
  it("maps the native output and guarantee", () => {
    const normalized = fromGasZipQuote(GAS_ZIP_QUOTE, {
      decimals: 18,
      priceUsd: 3450
    });

    expect(normalized.provider).toBe("gaszip");
    expect(normalized.payRaw).toBe(1_000_000_000_000_000n);
    expect(normalized.receiveRaw).toBe(599131010000000n);
    expect(normalized.minimumRaw).toBe(599131010000000n);
    expect(normalized.receiveUsd).toBe(2.078);
    expect(normalized.durationSeconds).toBe(7);
    expect(normalized.expiresAt).toBe(GAS_ZIP_QUOTE.expiresAt);
    expect(normalized.priceImpactPercent).toBeNull();
  });

  it("falls back to the chain price when USD is missing", () => {
    const normalized = fromGasZipQuote(
      { ...GAS_ZIP_QUOTE, usd: null },
      { decimals: 18, priceUsd: 2000 }
    );

    expect(normalized.receiveUsd).toBeCloseTo(1.19826202, 8);
  });
});

const RELAY_QUOTE: RelayBridgeRaw = {
  amountIn: null,
  amountInUsd: 10,
  amountOut: "9900000",
  amountOutUsd: 9.9,
  feeUsd: 0.04,
  gasTopUp: null,
  gasUsd: 0.0015,
  minimumOut: null,
  originChainId: 8453,
  quotedAt: 1_700_000_000_000,
  receiveDecimals: 6,
  requestId: "0xrequest",
  steps: [
    {
      chainId: 8453,
      data: "0x",
      id: "deposit",
      to: "0x1004000000000000000000000000000000000004",
      value: "0"
    }
  ],
  timeEstimateSeconds: 12
};

const ACROSS_QUOTE: AcrossBridgeRaw = {
  destinationChainId: 1,
  estimatedFillTimeSec: 8,
  exclusiveRelayer: "0xFD03AbCAdaF3F930fA4E37Eb2f6ea3A44a41b7F0",
  exclusivityDeadline: 1_700_000_012,
  fillDeadline: 1_700_000_600,
  inputAmount: "10000000000000000",
  inputToken: "0x4200000000000000000000000000000000000006",
  isNative: true,
  message: "0x",
  originChainId: 8453,
  outputAmount: "9980000000000000",
  outputToken: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
  quotedAt: 1_700_000_000_000,
  quoteTimestamp: 1_700_000_000,
  receiveDecimals: 18,
  recipient: "0x1004000000000000000000000000000000000004",
  spokePoolAddress: "0x09aea4b2242abC8bb4BB78D537A67a245A7bEC64"
};

describe("isRelayEligibleRoute", () => {
  it("never asks Relay about Lens Chain (232), either direction or as a swap", () => {
    expect(
      isRelayEligibleRoute({ fromChainId: 232, isSwap: false, toChainId: 8453 })
    ).toBe(false);
    expect(
      isRelayEligibleRoute({ fromChainId: 8453, isSwap: false, toChainId: 232 })
    ).toBe(false);
    expect(
      isRelayEligibleRoute({ fromChainId: 232, isSwap: true, toChainId: 232 })
    ).toBe(false);
  });

  it("quotes a cross-chain bridge", () => {
    expect(
      isRelayEligibleRoute({ fromChainId: 8453, isSwap: false, toChainId: 10 })
    ).toBe(true);
  });

  it("quotes a same-chain swap", () => {
    expect(
      isRelayEligibleRoute({ fromChainId: 8453, isSwap: true, toChainId: 8453 })
    ).toBe(true);
  });

  it("skips a same-chain pair that is not a swap", () => {
    expect(
      isRelayEligibleRoute({
        fromChainId: 8453,
        isSwap: false,
        toChainId: 8453
      })
    ).toBe(false);
  });
});

describe("isAcrossEligibleRoute", () => {
  it("accepts matching canonical assets across chains", () => {
    expect(
      isAcrossEligibleRoute({
        fromChainId: 8453,
        fromSymbol: "ETH",
        toChainId: 1,
        toSymbol: "eth"
      })
    ).toBe(true);
  });

  it("rejects a same-chain pair", () => {
    expect(
      isAcrossEligibleRoute({
        fromChainId: 8453,
        fromSymbol: "USDC",
        toChainId: 8453,
        toSymbol: "USDC"
      })
    ).toBe(false);
  });

  it("rejects different symbols and unsupported assets", () => {
    expect(
      isAcrossEligibleRoute({
        fromChainId: 1,
        fromSymbol: "ETH",
        toChainId: 8453,
        toSymbol: "WETH"
      })
    ).toBe(false);
    expect(
      isAcrossEligibleRoute({
        fromChainId: 1,
        fromSymbol: "GHO",
        toChainId: 8453,
        toSymbol: "GHO"
      })
    ).toBe(false);
  });
});

describe("fromRelayQuote", () => {
  it("maps the Relay output, fee and expiry", () => {
    expect(fromRelayQuote(RELAY_QUOTE, 10_000_000n)).toMatchObject({
      durationSeconds: 12,
      expiresAt: RELAY_QUOTE.quotedAt + 60_000,
      feeUsd: 0.04,
      gasTopUp: null,
      gasUsd: 0.0015,
      payRaw: 10_000_000n,
      provider: "relay",
      receiveRaw: 9_900_000n,
      receiveUsd: 9.9,
      viaLabel: "Relay"
    });
  });

  it("never passes off what is expected as what is promised", () => {
    // An older proxy does not say how little may arrive; it pins half a percent.
    expect(fromRelayQuote(RELAY_QUOTE, 10_000_000n).minimumRaw).toBe(
      9_850_500n
    );
    expect(
      fromRelayQuote({ ...RELAY_QUOTE, minimumOut: "9800000" }, 10_000_000n)
        .minimumRaw
    ).toBe(9_800_000n);
  });

  it("takes the price from an answer that was asked for a receipt", () => {
    expect(
      fromRelayQuote(
        {
          ...RELAY_QUOTE,
          amountIn: "10003197",
          gasTopUp: { amount: "1263232978113735", usd: 1.99 }
        },
        9_000_000n
      )
    ).toMatchObject({
      gasTopUp: { raw: 1_263_232_978_113_735n, usd: 1.99 },
      payRaw: 10_003_197n
    });
  });
});

describe("fromAcrossQuote", () => {
  it("maps the Across fill amount as both receive and minimum", () => {
    const normalized = fromAcrossQuote(ACROSS_QUOTE, 3000);

    expect(normalized.provider).toBe("across");
    expect(normalized.payRaw).toBe(10_000_000_000_000_000n);
    expect(normalized.receiveRaw).toBe(9980000000000000n);
    expect(normalized.minimumRaw).toBe(9980000000000000n);
    expect(normalized.receiveUsd).toBeCloseTo(29.94, 4);
    expect(normalized.durationSeconds).toBe(8);
    expect(normalized.viaLabel).toBe("Across");
    expect(normalized.expiresAt).toBe(ACROSS_QUOTE.quotedAt + 60_000);
  });
});
