import { describe, expect, it } from "vitest";
import {
  AAVE_STOCKS_HUB_ADDRESS,
  BASE_USDC_ADDRESS,
  BASE_WETH_ADDRESS,
  buildStockFills,
  ERC20_TRANSFER_TOPIC,
  estimateBaseBlockAt,
  findAaveCustodyHashes,
  findUnpricedStockLegs,
  matchDeferredPayment,
  nextForwardWindow,
  parseReceiptErc20Transfers,
  priceDeferredLeg,
  type StockTransferRow,
  type StockTxPricing,
  sharesSettlementLog,
  summarizeStockFills,
  unitsToNumber
} from "./stockCostBasis";

const OWNER = "0x1111111111111111111111111111111111111111";
const POOL = "0x2222222222222222222222222222222222222222";
const ROUTER = "0x3333333333333333333333333333333333333333";
const AAPL = "0xb200000000000000000000c2e324d24d7eecd1fb";
const NVDA = "0xb200000000000000000000000000000000000abc";
const tokens = new Map([
  [AAPL, { decimals: 8, symbol: "AAPLc" }],
  [NVDA, { decimals: 8, symbol: "NVDAc" }]
]);

const stock = (
  hash: string,
  address: string,
  from: string,
  to: string,
  shares: number,
  block = 100n,
  logIndex = 1
): StockTransferRow => ({
  address,
  blockNumber: block,
  from,
  logIndex,
  to,
  transactionHash: hash,
  value: BigInt(Math.round(shares * 1e8))
});

const usdc = (from: string, to: string, dollars: number) => ({
  address: BASE_USDC_ADDRESS,
  from,
  to,
  value: BigInt(Math.round(dollars * 1e6))
});

describe("unitsToNumber", () => {
  it("keeps every digit a float conversion of the raw value would lose", () => {
    expect(unitsToNumber(4_590_000n, 8)).toBe(0.0459);
    expect(unitsToNumber(123_456_789_012_345_678n, 18)).toBeCloseTo(
      0.123456789,
      9
    );
    expect(unitsToNumber(-1_500_000n, 6)).toBe(-1.5);
  });
});

describe("parseReceiptErc20Transfers", () => {
  it("reads from, to and value out of Transfer topics and data", () => {
    const pad = (address: string) => `0x${"0".repeat(24)}${address.slice(2)}`;
    const rows = parseReceiptErc20Transfers([
      {
        address: BASE_USDC_ADDRESS.toUpperCase().replace("0X", "0x"),
        data: `0x${(25_000_000).toString(16).padStart(64, "0")}`,
        topics: [ERC20_TRANSFER_TOPIC, pad(OWNER), pad(POOL)]
      },
      { address: POOL, data: "0x", topics: ["0xdeadbeef"] }
    ]);

    expect(rows).toEqual([usdc(OWNER, POOL, 25)]);
  });
});

describe("buildStockFills", () => {
  it("prices a USDC buy and sell from the wallet's own USDC leg", () => {
    const fills = buildStockFills({
      owner: OWNER,
      pricingByHash: new Map<string, StockTxPricing>([
        ["0xa", { ethValueWei: 0n, transfers: [usdc(OWNER, POOL, 200)] }],
        ["0xb", { ethValueWei: 0n, transfers: [usdc(POOL, OWNER, 120)] }]
      ]),
      stockTransfers: [
        stock("0xb", AAPL, OWNER, POOL, 0.5, 200n),
        stock("0xa", AAPL, POOL, OWNER, 1, 100n)
      ],
      tokens
    });

    expect(
      fills.map((fill) => [fill.hash, fill.side, fill.unitPriceUsd])
    ).toEqual([
      ["0xa", "buy", 200],
      ["0xb", "sell", 240]
    ]);
  });

  it("prices an ETH buy from the USDC hop inside the same transaction", () => {
    const [fill] = buildStockFills({
      owner: OWNER,
      pricingByHash: new Map([
        [
          "0xc",
          {
            ethValueWei: 10n ** 16n,
            transfers: [usdc(ROUTER, POOL, 35), usdc(POOL, ROUTER, 0.5)]
          }
        ]
      ]),
      stockTransfers: [stock("0xc", AAPL, POOL, OWNER, 0.1)],
      tokens
    });

    expect(fill?.cashAsset).toBe("eth");
    expect(fill?.unitPriceUsd).toBeCloseTo(350, 6);
  });

  it("treats WETH paid by the owner like native ETH", () => {
    const [fill] = buildStockFills({
      owner: OWNER,
      pricingByHash: new Map([
        [
          "0xd",
          {
            ethValueWei: 0n,
            transfers: [
              {
                address: BASE_WETH_ADDRESS,
                from: OWNER,
                to: ROUTER,
                value: 1n
              },
              usdc(ROUTER, POOL, 10)
            ]
          }
        ]
      ]),
      stockTransfers: [stock("0xd", AAPL, POOL, OWNER, 0.05)],
      tokens
    });

    expect(fill?.unitPriceUsd).toBeCloseTo(200, 6);
  });

  it("leaves out gifts, unknown contracts and multi-stock transactions", () => {
    const fills = buildStockFills({
      owner: OWNER,
      pricingByHash: new Map([
        ["0xe", { ethValueWei: 0n, transfers: [] }],
        ["0xf", { ethValueWei: 0n, transfers: [usdc(OWNER, POOL, 50)] }],
        ["0x10", { ethValueWei: 0n, transfers: [usdc(OWNER, POOL, 50)] }]
      ]),
      stockTransfers: [
        stock("0xe", AAPL, POOL, OWNER, 1),
        stock("0xf", POOL, POOL, OWNER, 1),
        stock("0x10", AAPL, POOL, OWNER, 1),
        stock("0x10", NVDA, POOL, OWNER, 1, 100n, 2)
      ],
      tokens
    });

    expect(fills).toEqual([]);
  });
});

describe("summarizeStockFills", () => {
  const fill = (
    side: "buy" | "sell",
    tokenAmount: number,
    unitPriceUsd: number
  ) => ({
    contractAddress: AAPL,
    side,
    symbol: "AAPLc",
    tokenAmount,
    unitPriceUsd
  });

  it("realizes profit against average cost and keeps the rest open", () => {
    const position = summarizeStockFills([
      fill("buy", 1, 100),
      fill("buy", 1, 200),
      fill("sell", 1, 180)
    ])[AAPL];

    expect(position?.realizedUsd).toBeCloseTo(30, 9);
    expect(position?.qty).toBeCloseTo(1, 9);
    expect(position?.costUsd).toBeCloseTo(150, 9);
    expect(position?.boughtUsd).toBe(300);
    expect(position?.soldUsd).toBe(180);
  });

  it("never realizes a profit on shares bought outside the tracked history", () => {
    const position = summarizeStockFills([
      fill("buy", 1, 100),
      fill("sell", 3, 150)
    ])[AAPL];

    expect(position?.realizedUsd).toBe(50);
    expect(position?.qty).toBe(0);
    expect(position?.costUsd).toBe(0);
  });
});

describe("scan helpers", () => {
  it("walks forward in windows and stops at the head", () => {
    expect(nextForwardWindow(10n, 100n, 50n)).toEqual({ from: 10n, to: 59n });
    expect(nextForwardWindow(90n, 100n, 50n)).toEqual({ from: 90n, to: 100n });
    expect(nextForwardWindow(101n, 100n, 50n)).toBeNull();
  });

  it("estimates a past block from Base's five blocks a second", () => {
    expect(estimateBaseBlockAt(10_000_000n, 2_000_000, 1_000_000)).toBe(
      5_000_000n
    );
    expect(estimateBaseBlockAt(100n, 2_000_000, 0)).toBe(0n);
  });
});

describe("deferred settlement", () => {
  const SETTLER = "0xc7e36409b4f6a9d4f7dd575e11c4c5bea682e827";

  it("finds a delivery with no cash leg and its counterparty", () => {
    const legs = findUnpricedStockLegs({
      fills: [],
      owner: OWNER,
      stockTransfers: [
        stock("0x45", NVDA, SETTLER, OWNER, 0.0004261, 52_126_005n)
      ],
      tokens
    });

    expect(legs).toHaveLength(1);
    expect(legs[0]?.counterparty).toBe(SETTLER);
    expect(legs[0]?.side).toBe("buy");
    expect(legs[0]?.tokenAmount).toBe(0.0004261);
  });

  it("skips transactions that already priced", () => {
    expect(
      findUnpricedStockLegs({
        fills: [{ hash: "0x45" }],
        owner: OWNER,
        stockTransfers: [stock("0x45", NVDA, SETTLER, OWNER, 1)],
        tokens
      })
    ).toEqual([]);
  });

  it("pairs a buy with the latest earlier payment and a sell with the next one", () => {
    const payments = [
      { amount: 1, asset: "usdc" as const, blockNumber: 90n, hash: "0xp1" },
      { amount: 2, asset: "usdc" as const, blockNumber: 99n, hash: "0xp2" },
      { amount: 3, asset: "usdc" as const, blockNumber: 105n, hash: "0xp3" },
      { amount: 4, asset: "usdc" as const, blockNumber: 120n, hash: "0xp4" }
    ];

    expect(
      matchDeferredPayment(
        { blockNumber: 100n, side: "buy" },
        payments,
        new Set()
      )?.hash
    ).toBe("0xp2");
    expect(
      matchDeferredPayment(
        { blockNumber: 100n, side: "buy" },
        payments,
        new Set(["0xp2"])
      )?.hash
    ).toBe("0xp1");
    expect(
      matchDeferredPayment(
        { blockNumber: 100n, side: "sell" },
        payments,
        new Set()
      )?.hash
    ).toBe("0xp3");
    expect(
      matchDeferredPayment(
        { blockNumber: 1_000_000n, side: "buy" },
        payments,
        new Set()
      )
    ).toBeNull();
  });

  it("still finds the payment of a delivery that took an hour", () => {
    const hour = 3_600n * 5n;
    const paid = {
      amount: 25,
      asset: "usdc" as const,
      blockNumber: 1_000n,
      hash: "0xp"
    };

    expect(
      matchDeferredPayment(
        { blockNumber: paid.blockNumber + hour, side: "buy" },
        [paid],
        new Set()
      )?.hash
    ).toBe("0xp");
    expect(
      matchDeferredPayment(
        { blockNumber: 1_000n, side: "sell" },
        [{ ...paid, blockNumber: 1_000n + hour }],
        new Set()
      )?.hash
    ).toBe("0xp");
  });

  it("prices an ETH payment at the block's ETH/USD", () => {
    const [leg] = findUnpricedStockLegs({
      fills: [],
      owner: OWNER,
      stockTransfers: [
        stock("0x45", NVDA, SETTLER, OWNER, 0.0004261, 52_126_005n)
      ],
      tokens
    });
    const fill = priceDeferredLeg(
      leg as NonNullable<typeof leg>,
      {
        amount: 0.000020214048976134,
        asset: "eth",
        blockNumber: 52_126_000n,
        hash: "0x0d"
      },
      2681.11898638
    );

    expect(fill?.cashAsset).toBe("eth");
    expect(fill?.unitPriceUsd).toBeCloseTo(127.2, 1);
    expect(
      priceDeferredLeg(
        leg as NonNullable<typeof leg>,
        { amount: 1, asset: "eth", blockNumber: 1n, hash: "0x1" },
        null
      )
    ).toBeNull();
  });
});

describe("sharesSettlementLog", () => {
  const SETTLER = "0xc7e36409b4f6a9d4f7dd575e11c4c5bea682e827";
  const orderLog = {
    address: SETTLER,
    data: `0x${"41f".padStart(64, "0")}${"41f".padStart(64, "0")}`,
    topics: [
      "0x6bd5c950a8d8ef7d5a5b2a7b8c1d2e3f40516273849506a7b8c9d0e1f2a3b4c5"
    ]
  };

  it("links a payment and a delivery that carry the same order event", () => {
    expect(sharesSettlementLog(SETTLER, [orderLog], [orderLog])).toBe(true);
  });

  it("refuses a nearby payment from the same contract for another order", () => {
    const otherOrder = {
      ...orderLog,
      data: `0x${"420".padStart(64, "0")}${"420".padStart(64, "0")}`
    };

    expect(sharesSettlementLog(SETTLER, [orderLog], [otherOrder])).toBe(false);
  });

  it("ignores token Transfer events and other contracts' logs", () => {
    const transfer = {
      address: SETTLER,
      data: "0x01",
      topics: [ERC20_TRANSFER_TOPIC]
    };
    const elsewhere = { ...orderLog, address: POOL };

    expect(
      sharesSettlementLog(SETTLER, [transfer, elsewhere], [transfer, elsewhere])
    ).toBe(false);
  });
});

describe("Aave collateral and loans", () => {
  const HUB = AAVE_STOCKS_HUB_ADDRESS;

  it("books no sale when shares go in and USDC comes out in one transaction", () => {
    const stockTransfers = [
      stock("0xbuy", AAPL, POOL, OWNER, 3, 100n),
      stock("0xloan", AAPL, OWNER, HUB, 3, 200n)
    ];
    const fills = buildStockFills({
      owner: OWNER,
      pricingByHash: new Map([
        ["0xbuy", { ethValueWei: 0n, transfers: [usdc(OWNER, POOL, 1000)] }],
        ["0xloan", { ethValueWei: 0n, transfers: [usdc(HUB, OWNER, 400)] }]
      ]),
      stockTransfers,
      tokens
    });
    const book = summarizeStockFills(fills)[AAPL];

    expect(fills.map((fill) => fill.side)).toEqual(["buy"]);
    expect(book).toMatchObject({ costUsd: 1000, qty: 3, realizedUsd: 0 });
    expect(findAaveCustodyHashes(stockTransfers)).toEqual(["0xloan"]);
  });

  it("books no buy when a repayment brings the shares back", () => {
    expect(
      buildStockFills({
        owner: OWNER,
        pricingByHash: new Map([
          ["0xback", { ethValueWei: 0n, transfers: [usdc(OWNER, HUB, 400)] }]
        ]),
        stockTransfers: [stock("0xback", AAPL, HUB, OWNER, 3)],
        tokens
      })
    ).toEqual([]);
  });

  it("offers no unpriced leg to pair with a later loan payout", () => {
    expect(
      findUnpricedStockLegs({
        fills: [],
        owner: OWNER,
        stockTransfers: [stock("0xput", AAPL, OWNER, HUB, 3)],
        tokens
      })
    ).toEqual([]);
  });

  it("still prices a purchase that is put up as collateral at once", () => {
    const stockTransfers = [
      stock("0xmix", AAPL, POOL, OWNER, 3, 100n, 1),
      stock("0xmix", AAPL, OWNER, HUB, 3, 100n, 2)
    ];
    const [fill] = buildStockFills({
      owner: OWNER,
      pricingByHash: new Map([
        [
          "0xmix",
          {
            ethValueWei: 0n,
            transfers: [usdc(OWNER, POOL, 900), usdc(HUB, OWNER, 400)]
          }
        ]
      ]),
      stockTransfers,
      tokens
    });

    expect(fill).toMatchObject({ side: "buy", tokenAmount: 3 });
    expect(fill?.unitPriceUsd).toBe(300);
    expect(findAaveCustodyHashes(stockTransfers)).toEqual([]);
  });
});
