import {
  type Address,
  encodeFunctionData,
  type Hex,
  hexToString,
  type WalletClient
} from "viem";
import { describe, expect, it } from "vitest";
import {
  BASE_BUILDER_CODE,
  BASE_BUILDER_CODE_DATA_SUFFIX
} from "@/helpers/baseBuilderCode";
import {
  BASE_USDC_ADDRESS,
  BASE_WETH_DECIMALS
} from "@/helpers/tokenizedStockTrade/chain";
import {
  applyStockTradeSlippage,
  coversStockTradeAmount,
  formatStockTradeAmount,
  formatStockTradeMaxAmount,
  parseStockTradeAmount,
  resolveStockTradeCashDecimals,
  resolveStockTradeExecutionPriceUsd,
  resolveStockTradePriceImpactBps,
  sendBaseStockTransaction,
  stockTradeAmountToNumber
} from "@/helpers/tokenizedStockTrade/swap";

const AAPLc = "0xb200000000000000000000C2e324d24d7eEcd1fb" as const;
const OWNER = "0x1111111111111111111111111111111111111111" as const;

describe("applyStockTradeSlippage", () => {
  it("reserves the configured slippage without flooring to zero", () => {
    expect(applyStockTradeSlippage(1_000_000n)).toBe(980_000n);
  });

  it("keeps tiny amounts representable", () => {
    expect(applyStockTradeSlippage(100n)).toBe(98n);
  });

  it("treats a zero quote as zero", () => {
    expect(applyStockTradeSlippage(0n)).toBe(0n);
  });
});

describe("parseStockTradeAmount", () => {
  it("scales by the token decimals", () => {
    expect(parseStockTradeAmount("12.5", 6)).toBe(12_500_000n);
    expect(parseStockTradeAmount("12.5", 18)).toBe(12_500_000_000_000_000_000n);
  });

  it("rejects zero, negative and malformed input", () => {
    expect(parseStockTradeAmount("0", 6)).toBeNull();
    expect(parseStockTradeAmount("", 6)).toBeNull();
    expect(parseStockTradeAmount("-1", 6)).toBeNull();
    expect(parseStockTradeAmount("1.2.3", 6)).toBeNull();
    expect(parseStockTradeAmount("abc", 6)).toBeNull();
  });
});

describe("coversStockTradeAmount", () => {
  it("compares a balance against a parsed amount", () => {
    expect(coversStockTradeAmount(10_000_000n, 5_000_000n)).toBe(true);
    expect(coversStockTradeAmount(10_000_000n, 10_000_000n)).toBe(true);
    expect(coversStockTradeAmount(10_000_000n, 10_000_001n)).toBe(false);
  });

  /**
   * The panel prints "balance unavailable" for a missing read and disables the
   * button for an unparsed amount, so neither may be reported as an insufficiency
   * — that is what told a user with 10.36 USDC on screen that they had too little.
   */
  it("treats an unknown balance or amount as nothing to compare", () => {
    expect(coversStockTradeAmount(null, 5_000_000n)).toBe(true);
    expect(coversStockTradeAmount(10_000_000n, null)).toBe(true);
    expect(coversStockTradeAmount(null, null)).toBe(true);
  });

  it("stays silent for the empty amount the field starts on", () => {
    expect(
      coversStockTradeAmount(10_363_582n, parseStockTradeAmount("", 6))
    ).toBe(true);
    expect(
      coversStockTradeAmount(10_363_582n, parseStockTradeAmount("0", 6))
    ).toBe(true);
  });
});

describe("formatStockTradeAmount", () => {
  it("round trips through the parser", () => {
    const amount = parseStockTradeAmount("1234.567891", 6);

    expect(amount).not.toBeNull();
    expect(formatStockTradeAmount(amount ?? 0n, 6)).toBe("1234.567891");
    expect(stockTradeAmountToNumber(amount ?? 0n, 6)).toBe(1234.567891);
  });
});

describe("formatStockTradeMaxAmount", () => {
  it("leaves USDC and the shares exactly as they were", () => {
    expect(formatStockTradeMaxAmount(10_363_582n, 6)).toBe("10.363582");
    expect(formatStockTradeMaxAmount(119_109_100n, 8)).toBe("1.191091");
  });

  /**
   * An 18-decimal balance is otherwise the whole point: a Max fill used to read
   * "0.002134567890123456" in the amount field.
   */
  it("trims an ETH balance to something readable", () => {
    expect(formatStockTradeMaxAmount(2_134_567_890_123_456n, 18)).toBe(
      "0.00213456"
    );
  });

  it("keeps whatever it trims representable as a parsed amount", () => {
    const trimmed = formatStockTradeMaxAmount(2_134_567_890_123_456n, 18);

    expect(parseStockTradeAmount(trimmed, 18)).toBe(2_134_560_000_000_000n);
    expect(parseStockTradeAmount(trimmed, 18)).toBeLessThan(
      2_134_567_890_123_456n
    );
  });

  it("does not round a Max fill up past the balance", () => {
    for (const value of [1n, 999n, 10_000_000_000n, 12_345_678_901_234_567n]) {
      const parsed = parseStockTradeAmount(
        formatStockTradeMaxAmount(value, 18),
        18
      );

      expect(parsed === null || parsed <= value).toBe(true);
    }
  });
});

describe("resolveStockTradeCashDecimals", () => {
  it("denominates each cash asset in its own decimals", () => {
    expect(resolveStockTradeCashDecimals("eth")).toBe(BASE_WETH_DECIMALS);
    expect(resolveStockTradeCashDecimals("usdc")).toBe(6);
  });
});

describe("resolveStockTradePriceImpactBps", () => {
  /**
   * The regression that started this: one USDC bought 0.00797861 CAKEc while the
   * share was published at $105.28, so the trade handed over a dollar and got
   * back eighty-four cents. The row used to read "0.01%" for this — it compared
   * the fill against a hundredth of itself, and a pool fills both at the same
   * price however far the pool sits from the share.
   */
  it("reports the loss when a fill buys a share over its published price", () => {
    expect(
      resolveStockTradePriceImpactBps({
        amountIn: 1_000_000n,
        amountOut: 797_861n,
        cashAsset: "usdc",
        navPriceUsd: 105.28,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBe(-1600);
  });

  it("reports no impact when the fill lands on the published price", () => {
    expect(
      resolveStockTradePriceImpactBps({
        amountIn: 125_335_000n,
        amountOut: 100_000_000n,
        cashAsset: "usdc",
        navPriceUsd: 125.335,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBe(0);
  });

  /**
   * A wrapper trading under the share it tracks is a gain, not a loss, and the
   * row is signed rather than floored so it can say so.
   */
  it("reports the gain when a fill buys a share under its published price", () => {
    expect(
      resolveStockTradePriceImpactBps({
        amountIn: 80_000_000n,
        amountOut: 100_000_000n,
        cashAsset: "usdc",
        navPriceUsd: 100,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBe(2500);
  });

  /** Selling is the mirror: the share leaves at its NAV and the dollars arrive. */
  it("measures a sell from the share given up to the dollar received", () => {
    expect(
      resolveStockTradePriceImpactBps({
        amountIn: 100_000_000n,
        amountOut: 90_000_000n,
        cashAsset: "usdc",
        navPriceUsd: 100,
        payDecimals: 8,
        receiveDecimals: 6,
        side: "sell"
      })
    ).toBe(-1000);
  });

  /**
   * An ETH trade's dollars would need an ETH rate this app has no feed for, and
   * a token the catalog cannot price has no NAV to measure against. Both are a
   * dropped row rather than a figure that is wrong by the price of ETH.
   */
  it("has no measurement without dollars on both legs", () => {
    const buyOneShare = {
      amountIn: 1_000_000n,
      amountOut: 100_000_000n,
      payDecimals: 6,
      receiveDecimals: 8,
      side: "buy" as const
    };

    expect(
      resolveStockTradePriceImpactBps({
        ...buyOneShare,
        cashAsset: "eth",
        navPriceUsd: 100
      })
    ).toBeNull();

    expect(
      resolveStockTradePriceImpactBps({
        ...buyOneShare,
        cashAsset: "usdc",
        navPriceUsd: null
      })
    ).toBeNull();

    expect(
      resolveStockTradePriceImpactBps({
        ...buyOneShare,
        cashAsset: "usdc",
        navPriceUsd: 0
      })
    ).toBeNull();
  });

  it("has no measurement for an amount that rounds to nothing", () => {
    expect(
      resolveStockTradePriceImpactBps({
        amountIn: 0n,
        amountOut: 100_000_000n,
        cashAsset: "usdc",
        navPriceUsd: 100,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBeNull();

    expect(
      resolveStockTradePriceImpactBps({
        amountIn: 1_000_000n,
        amountOut: 0n,
        cashAsset: "usdc",
        navPriceUsd: 100,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBeNull();
  });
});

describe("resolveStockTradeExecutionPriceUsd", () => {
  it("reads dollars per share whichever way the trade was placed", () => {
    expect(
      resolveStockTradeExecutionPriceUsd({
        amountIn: 33_166_000n,
        amountOut: 10_000_000n,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBeCloseTo(331.66);
    expect(
      resolveStockTradeExecutionPriceUsd({
        amountIn: 10_000_000n,
        amountOut: 33_166_000n,
        payDecimals: 8,
        receiveDecimals: 6,
        side: "sell"
      })
    ).toBeCloseTo(331.66);
  });

  it("has no price for a trade with nothing on one leg", () => {
    expect(
      resolveStockTradeExecutionPriceUsd({
        amountIn: 0n,
        amountOut: 10_000_000n,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBeNull();
    expect(
      resolveStockTradeExecutionPriceUsd({
        amountIn: 33_166_000n,
        amountOut: 0n,
        payDecimals: 6,
        receiveDecimals: 8,
        side: "buy"
      })
    ).toBeNull();
  });
});

const TEST_TX_HASH: Hex =
  "0x31a4d3d3a1a8ad9a2eb2d5bc78e6f7f9ce98e0d7d4a5e5cdd3b8b6e5dd6b7a12";

/**
 * A test double: the sender only ever reaches `account` and `sendTransaction`,
 * and recording the request object is the point of the test.
 */
const createRecordingWalletClient = () => {
  const sent: { data?: Hex; to: string; value?: bigint }[] = [];

  const walletClient = {
    account: { address: OWNER, type: "json-rpc" },
    sendTransaction: async (request: {
      data?: Hex;
      to: string;
      value?: bigint;
    }) => {
      sent.push(request);

      return TEST_TX_HASH;
    }
  } as unknown as WalletClient;

  return { sent, walletClient };
};

/**
 * Base Builder Codes are ERC-8021: the attribution rides along as a suffix on the
 * transaction's calldata rather than in the call itself, which is why no contract
 * has to change and why it has to be added at every Base write.
 *
 * The suffix is read back here the way Base's indexer reads it, walking backwards
 * from the repeating `8021` marker instead of from the constant that wrote it, so
 * a suffix that is present but malformed fails rather than passes.
 */
const ERC_8021_MARKER = "80218021802180218021802180218021";

const readAttributedBuilderCodes = (data: Hex): string[] => {
  const bytes = data.slice(2);

  if (!bytes.endsWith(ERC_8021_MARKER)) {
    return [];
  }

  const fields = bytes.slice(0, -ERC_8021_MARKER.length);
  const codesLength = Number.parseInt(fields.slice(-4, -2), 16);
  const codesHex = fields.slice(-4 - codesLength * 2, -4);

  return hexToString(`0x${codesHex}`).split(",");
};

const APPROVE_ABI = [
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" }
    ],
    name: "approve",
    outputs: [{ name: "approved", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function"
  }
] as const;

const approvalCall = (spender: Address, amount: bigint): Hex =>
  encodeFunctionData({
    abi: APPROVE_ABI,
    args: [spender, amount],
    functionName: "approve"
  });

describe("sendBaseStockTransaction", () => {
  it("attributes a stock buy to Hey's Builder Code", async () => {
    const { sent, walletClient } = createRecordingWalletClient();
    const swap = approvalCall(BASE_USDC_ADDRESS, 25_000_000n);

    await sendBaseStockTransaction(walletClient, {
      data: swap,
      to: AAPLc,
      value: 0n
    });

    expect(sent).toHaveLength(1);
    expect(readAttributedBuilderCodes(sent[0].data ?? "0x")).toEqual([
      BASE_BUILDER_CODE
    ]);
  });

  /**
   * Attribution on the swap alone would leave the approval — a Base write the
   * user also pays for — unattributed.
   */
  it("attributes the approval that precedes it", async () => {
    const { sent, walletClient } = createRecordingWalletClient();
    const approval = approvalCall(AAPLc, 25_000_000n);

    await sendBaseStockTransaction(walletClient, {
      data: approval,
      to: AAPLc,
      value: 0n
    });

    expect(readAttributedBuilderCodes(sent[0].data ?? "0x")).toEqual([
      BASE_BUILDER_CODE
    ]);
  });

  /**
   * The suffix is appended, never substituted, so the call the router reads still
   * has to be byte-for-byte what the encoder produced. An ETH trade carries a
   * `value` as well, and the attribution must not disturb it.
   */
  it("appends without touching the call or the value", async () => {
    const { sent, walletClient } = createRecordingWalletClient();
    const value = 1_000_000_000_000_000n;
    const swap = approvalCall(BASE_USDC_ADDRESS, 25_000_000n);

    await sendBaseStockTransaction(walletClient, {
      data: swap,
      to: AAPLc,
      value
    });

    const request = sent[0];

    expect(request.data?.startsWith(swap)).toBe(true);
    expect(request.data?.endsWith(BASE_BUILDER_CODE_DATA_SUFFIX.slice(2))).toBe(
      true
    );
    expect(request.data).toBe(
      `${swap}${BASE_BUILDER_CODE_DATA_SUFFIX.slice(2)}`
    );
    expect(request.to).toBe(AAPLc);
    expect(request.value).toBe(value);
  });
});
