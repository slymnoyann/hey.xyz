import { describe, expect, it } from "vitest";
import {
  renderCloseScorecardSvg,
  renderFearGreedSvg,
  renderMarketBellSvg,
  renderSingleSignalSvg,
  renderWeeklyRecapSvg
} from "./marketSignalChartSvg.ts";
import {
  buildCloseScorecard,
  buildFearGreedSignal,
  buildMarketBellSignal,
  buildWeeklyRecapSignal,
  detectIntradaySignals,
  evaluateDailyBudget,
  hasFreshUsSessionQuote,
  isWithinUsBellWindow,
  MACRO_MARKET_ASSETS,
  type MarketAssetConfig,
  type MarketQuoteSnapshot,
  parseYahooChartSnapshot,
  US_BELL_INDEX_ASSETS,
  WEEKLY_RECAP_ASSETS,
  yahooSymbolForStockTicker
} from "./marketSignals.ts";
import {
  isLowQualityRssHeadline,
  orderRssCandidatesWithinTiers
} from "./rssCandidateOrder.ts";

const NVDA_ASSET: MarketAssetConfig = {
  cashtag: "$NVDAc",
  group: "stocks",
  kind: "stock",
  liquidityUsd: 2_800_000,
  name: "NVIDIA Corp.",
  stockSlug: "NVDAc",
  yahooSymbol: "NVDA"
};

const makeSeries = (count: number, startClose: number, endClose: number) => {
  const baseTime = Math.floor(Date.UTC(2026, 0, 1) / 1000);
  return Array.from({ length: count }, (_, i) => ({
    close: startClose + ((endClose - startClose) * i) / Math.max(1, count - 1),
    time: baseTime + i * 86_400,
    volume: 1_000_000
  }));
};

const makeSnapshot = (
  overrides: Partial<MarketQuoteSnapshot> & { asset?: MarketAssetConfig } = {}
): MarketQuoteSnapshot => ({
  asset: overrides.asset ?? NVDA_ASSET,
  avgVolume20d: 1_000_000,
  changePercent: 2.0,
  fiftyTwoWeekHigh: 150,
  fiftyTwoWeekLow: 90,
  marketTime: Math.floor(Date.UTC(2026, 11, 8, 18, 0, 0) / 1000),
  previousClose: 140,
  price: 142.8,
  series: makeSeries(30, 120, 142.8),
  volume: 1_100_000,
  ...overrides
});

describe("marketSignals", () => {
  it("converts Coinbase stock tickers to Yahoo symbols", () => {
    expect(yahooSymbolForStockTicker("BRK.B")).toBe("BRK-B");
    expect(yahooSymbolForStockTicker("nvda")).toBe("NVDA");
    expect(yahooSymbolForStockTicker("bad ticker!")).toBeNull();
  });

  it("parses Yahoo 1Y chart payload using prior session close (not 1Y chartPreviousClose)", () => {
    const t0 = Math.floor(Date.UTC(2026, 11, 6, 14, 30) / 1000);
    const t1 = Math.floor(Date.UTC(2026, 11, 7, 14, 30) / 1000);
    const t2 = Math.floor(Date.UTC(2026, 11, 8, 18, 0) / 1000);
    const parsed = parseYahooChartSnapshot(NVDA_ASSET, {
      chart: {
        result: [
          {
            indicators: {
              quote: [
                {
                  close: [100, 140, 147],
                  volume: [1_000_000, 1_200_000, 3_500_000]
                }
              ]
            },
            meta: {
              chartPreviousClose: 80,
              fiftyTwoWeekHigh: 147,
              fiftyTwoWeekLow: 85,
              regularMarketPrice: 147,
              regularMarketTime: t2,
              regularMarketVolume: 3_500_000
            },
            timestamp: [t0, t1, t2]
          }
        ]
      }
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.previousClose).toBe(140);
    expect(parsed?.changePercent).toBeCloseTo(5.0, 4);
    expect(parsed?.fiftyTwoWeekHigh).toBe(147);
  });

  it("detects 52-week high breakout, big movers, volume spikes, and respects 7-day cooldown", () => {
    const nowMs = Date.UTC(2026, 11, 8, 18, 0, 0);
    const highSnap = makeSnapshot({
      changePercent: 4.8,
      fiftyTwoWeekHigh: 150,
      price: 150
    });
    const moverSnap = makeSnapshot({
      asset: {
        ...NVDA_ASSET,
        cashtag: "$PLTRc",
        name: "Palantir",
        stockSlug: "PLTRc",
        yahooSymbol: "PLTR"
      },
      changePercent: 7.4,
      fiftyTwoWeekHigh: 90,
      price: 75
    });
    const volSnap = makeSnapshot({
      asset: {
        ...NVDA_ASSET,
        cashtag: "$TSLAc",
        name: "Tesla",
        stockSlug: "TSLAc",
        yahooSymbol: "TSLA"
      },
      avgVolume20d: 1_000_000,
      changePercent: 3.1,
      fiftyTwoWeekHigh: 450,
      price: 350,
      volume: 3_100_000
    });

    const signals = detectIntradaySignals(
      [highSnap, moverSnap, volSnap],
      [],
      nowMs
    );
    expect(signals.map((s) => `${s.symbol}:${s.signalType}`)).toEqual([
      "$NVDAc:52w_high",
      "$PLTRc:big_mover",
      "$TSLAc:volume_spike"
    ]);
    expect(signals[0]?.postContent).toContain("$NVDAc");
    expect(signals[0]?.postContent).toContain("https://hey.xyz/stock/NVDAc");

    // Cooldown suppresses $NVDAc 52w_high posted 3 days ago
    const cooled = detectIntradaySignals(
      [highSnap, moverSnap],
      [
        {
          posted_at: new Date(nowMs - 3 * 86_400_000).toISOString(),
          signal_type: "52w_high",
          symbol: "$NVDAc"
        }
      ],
      nowMs
    );
    expect(cooled.map((s) => s.symbol)).toEqual(["$PLTRc"]);
  });

  it("applies tighter thresholds for S&P 500 macro and routes BTC to bitcoin group", () => {
    const nowMs = Date.UTC(2026, 11, 8, 18, 0, 0);
    const spx = makeSnapshot({
      asset: MACRO_MARKET_ASSETS[0],
      changePercent: -2.3,
      fiftyTwoWeekHigh: 6100,
      fiftyTwoWeekLow: 5000,
      price: 5850
    });
    const btc = makeSnapshot({
      asset: MACRO_MARKET_ASSETS[2],
      changePercent: 6.2,
      fiftyTwoWeekHigh: 120_000,
      fiftyTwoWeekLow: 60_000,
      price: 104_000
    });

    const signals = detectIntradaySignals([spx, btc], [], nowMs);
    expect(signals).toHaveLength(2);
    expect(signals.find((s) => s.symbol === "$SPX")?.group).toBe("finance");
    expect(signals.find((s) => s.symbol === "$BTC")?.group).toBe("bitcoin");
  });

  it("enforces max 3 posts/day (1 scorecard + 2 intraday with 2h spacing)", () => {
    const nowMs = Date.UTC(2026, 11, 8, 18, 0, 0);
    expect(evaluateDailyBudget("intraday", [], nowMs).allowed).toBe(true);

    // Within 2h spacing -> blocked
    const oneRecent = [
      {
        posted_at: new Date(nowMs - 45 * 60_000).toISOString(),
        signal_type: "big_mover",
        symbol: "$NVDAc"
      }
    ];
    expect(evaluateDailyBudget("intraday", oneRecent, nowMs).allowed).toBe(
      false
    );

    // 2 intraday already posted -> 3rd intraday blocked, close scorecard still allowed
    const twoIntraday = [
      {
        posted_at: new Date(nowMs - 6 * 3_600_000).toISOString(),
        signal_type: "52w_high",
        symbol: "$NVDAc"
      },
      {
        posted_at: new Date(nowMs - 3 * 3_600_000).toISOString(),
        signal_type: "big_mover",
        symbol: "$PLTRc"
      }
    ];
    expect(evaluateDailyBudget("intraday", twoIntraday, nowMs).allowed).toBe(
      false
    );
    expect(
      evaluateDailyBudget("close_scorecard", twoIntraday, nowMs).allowed
    ).toBe(true);

    // 3 total posted -> everything blocked
    const threeTotal = [
      ...twoIntraday,
      {
        posted_at: new Date(nowMs - 10 * 60_000).toISOString(),
        signal_type: "daily_close_scorecard",
        symbol: "CLOSE_2026-12-08"
      }
    ];
    expect(
      evaluateDailyBudget("close_scorecard", threeTotal, nowMs).allowed
    ).toBe(false);
  });

  it("builds US Market Close scorecard and renders valid 1200x675 SVGs", () => {
    const stockList = [
      makeSnapshot({
        asset: { ...NVDA_ASSET, cashtag: "$NVDAc", stockSlug: "NVDAc" },
        changePercent: 5.2,
        price: 148.2
      }),
      makeSnapshot({
        asset: { ...NVDA_ASSET, cashtag: "$METAc", stockSlug: "METAc" },
        changePercent: 3.1,
        price: 612.4
      }),
      makeSnapshot({
        asset: { ...NVDA_ASSET, cashtag: "$TSLAc", stockSlug: "TSLAc" },
        changePercent: -4.1,
        price: 342.1
      }),
      makeSnapshot({
        asset: { ...NVDA_ASSET, cashtag: "$INTCc", stockSlug: "INTCc" },
        changePercent: -2.8,
        price: 24.5
      })
    ];
    const macros = MACRO_MARKET_ASSETS.map((asset, i) =>
      makeSnapshot({
        asset,
        changePercent: i === 0 ? 0.8 : i === 1 ? 0.5 : 2.1
      })
    );

    const scorecard = buildCloseScorecard(
      stockList,
      macros,
      "2026-12-08T21:10:00Z"
    );
    expect(scorecard).not.toBeNull();
    if (!scorecard) {
      throw new Error("Expected close scorecard to be generated");
    }
    expect(scorecard.gainers.map((g) => g.asset.cashtag)).toEqual([
      "$NVDAc",
      "$METAc"
    ]);
    expect(scorecard.losers.map((l) => l.asset.cashtag)).toEqual([
      "$TSLAc",
      "$INTCc"
    ]);
    expect(scorecard.postContent).toContain("Macro: S&P 500 +0.80%");

    const scorecardSvg = renderCloseScorecardSvg(scorecard);
    expect(scorecardSvg).toContain('width="1200" height="675"');
    expect(scorecardSvg).toContain("$NVDAc");
    expect(scorecardSvg).toContain("hey.xyz/stock");

    const singleSignals = detectIntradaySignals(
      [makeSnapshot({ changePercent: 6.5, fiftyTwoWeekHigh: 150, price: 150 })],
      [],
      Date.UTC(2026, 11, 8, 18, 0, 0)
    );
    const single = singleSignals[0];
    if (!single) {
      throw new Error("Expected at least one intraday signal");
    }
    const singleSvg = renderSingleSignalSvg(single);
    expect(singleSvg).toContain('width="1200" height="675"');
    expect(singleSvg).toContain("52-WEEK HIGH");
    expect(singleSvg).toContain("hey.xyz/stock/NVDAc");
  });

  it("builds 23/5-aware US Market Open/Close bell posts and renders 1200x675 cards", () => {
    const indexSnaps: MarketQuoteSnapshot[] = [
      makeSnapshot({
        asset: US_BELL_INDEX_ASSETS[0],
        changePercent: 0.06,
        previousClose: 44_793.26,
        price: 44_820.15
      }),
      makeSnapshot({
        asset: US_BELL_INDEX_ASSETS[1],
        changePercent: 0.23,
        previousClose: 6_071.44,
        price: 6_085.4
      }),
      makeSnapshot({
        asset: US_BELL_INDEX_ASSETS[2],
        changePercent: 0.24,
        previousClose: 19_695.53,
        price: 19_742.8
      })
    ];

    // Tuesday Dec 8, 2026 at 9:32 AM EST (14:32 UTC)
    const tueOpen = new Date("2026-12-08T14:32:00Z");
    const openBell = buildMarketBellSignal("open", indexSnaps, tueOpen);
    expect(openBell).not.toBeNull();
    if (!openBell) {
      throw new Error("Expected opening bell signal");
    }
    expect(openBell.symbol).toBe("US_OPEN_2026-12-08");
    expect(openBell.postContent).toContain("U.S. Stock Markets Opened");
    expect(openBell.postContent).toContain("Dow Jones: 44,820.15 (+0.06%)");
    expect(openBell.postContent).toContain("S&P 500: 6,085.40 (+0.23%)");
    expect(openBell.postContent).toContain("Nasdaq: 19,742.80 (+0.24%)");
    expect(openBell.postContent).toContain("23/5");

    const openSvg = renderMarketBellSvg(openBell);
    expect(openSvg).toContain('width="1200" height="675"');
    expect(openSvg).toContain("OPENING BELL");
    expect(openSvg).toContain("DOW JONES");
    expect(openSvg).toContain("S&amp;P 500");
    expect(openSvg).toContain("NASDAQ");
    expect(openSvg).toContain("23/5 U.S. TRADING DAY");

    // Tuesday close vs Friday close copy reflects 23/5 maintenance pause vs weekly close
    const tueClose = new Date("2026-12-08T21:03:00Z");
    const closeTue = buildMarketBellSignal("close", indexSnaps, tueClose);
    expect(closeTue?.postContent).toContain("1-hour pause (8–9 PM ET)");

    const friClose = new Date("2026-12-11T21:03:00Z");
    const closeFri = buildMarketBellSignal("close", indexSnaps, friClose);
    expect(closeFri?.postContent).toContain("Sunday 9:00 PM ET");
  });

  it("enforces DST-aware Eastern Time windows, holiday checks, and independent bell budget", () => {
    // EST (winter): 9:32 AM EST = 14:32 UTC; 13:32 UTC is only 8:32 AM EST
    expect(
      isWithinUsBellWindow("market_open", new Date("2026-12-08T13:32:00Z"))
    ).toBe(false);
    expect(
      isWithinUsBellWindow("market_open", new Date("2026-12-08T14:32:00Z"))
    ).toBe(true);
    expect(
      isWithinUsBellWindow("market_close", new Date("2026-12-08T20:03:00Z"))
    ).toBe(false);
    expect(
      isWithinUsBellWindow("market_close", new Date("2026-12-08T21:03:00Z"))
    ).toBe(true);

    // EDT (summer): 9:32 AM EDT = 13:32 UTC; 4:03 PM EDT = 20:03 UTC
    expect(
      isWithinUsBellWindow("market_open", new Date("2026-07-07T13:32:00Z"))
    ).toBe(true);
    expect(
      isWithinUsBellWindow("market_open", new Date("2026-07-07T14:32:00Z"))
    ).toBe(false);
    expect(
      isWithinUsBellWindow("market_close", new Date("2026-07-07T20:03:00Z"))
    ).toBe(true);
    expect(
      isWithinUsBellWindow("market_close", new Date("2026-07-07T21:03:00Z"))
    ).toBe(false);

    // Weekend always rejected
    expect(
      isWithinUsBellWindow("market_open", new Date("2026-12-12T14:32:00Z"))
    ).toBe(false);

    // Holiday detection via marketTime ET date
    const today = new Date("2026-12-08T14:32:00Z");
    const staleSnap = makeSnapshot({
      asset: US_BELL_INDEX_ASSETS[1],
      marketTime: Math.floor(Date.UTC(2026, 11, 7, 21, 0, 0) / 1000)
    });
    const freshSnap = makeSnapshot({
      asset: US_BELL_INDEX_ASSETS[1],
      marketTime: Math.floor(Date.UTC(2026, 11, 8, 14, 31, 0) / 1000)
    });
    expect(hasFreshUsSessionQuote([staleSnap], today)).toBe(false);
    expect(hasFreshUsSessionQuote([freshSnap], today)).toBe(true);

    // Bell posts have independent 1/day budget and do not consume intraday/scorecard cap
    const nowMs = Date.UTC(2026, 11, 8, 21, 3, 0);
    const fullIntradayLogs = [
      {
        posted_at: "2026-12-08T14:15:00Z",
        signal_type: "big_mover",
        symbol: "$NVDAc"
      },
      {
        posted_at: "2026-12-08T17:15:00Z",
        signal_type: "52w_high",
        symbol: "$AAPLc"
      },
      {
        posted_at: "2026-12-08T21:10:00Z",
        signal_type: "daily_close_scorecard",
        symbol: "CLOSE_2026-12-08"
      }
    ];
    expect(
      evaluateDailyBudget("market_open", fullIntradayLogs, nowMs).allowed
    ).toBe(true);
    expect(
      evaluateDailyBudget("market_close", fullIntradayLogs, nowMs).allowed
    ).toBe(true);

    const withOpenLog = [
      ...fullIntradayLogs,
      {
        posted_at: "2026-12-08T14:32:00Z",
        signal_type: "market_open",
        symbol: "US_OPEN_2026-12-08"
      }
    ];
    expect(evaluateDailyBudget("market_open", withOpenLog, nowMs).allowed).toBe(
      false
    );
    expect(
      evaluateDailyBudget("market_close", withOpenLog, nowMs).allowed
    ).toBe(true);
  });

  it("builds Weekly Crypto & Macro Recap and Extreme Fear & Greed cards", () => {
    const now = new Date("2026-12-13T20:00:00Z");
    const weeklySnaps = WEEKLY_RECAP_ASSETS.map((asset, idx) =>
      makeSnapshot({
        asset,
        marketTime: Math.floor(now.getTime() / 1000),
        price: 1000 * (idx + 1),
        series: [
          {
            close: 950 * (idx + 1),
            time: Math.floor(now.getTime() / 1000) - 8 * 86_400,
            volume: 1_000_000
          },
          {
            close: 1000 * (idx + 1),
            time: Math.floor(now.getTime() / 1000),
            volume: 1_000_000
          }
        ]
      })
    );
    const recap = buildWeeklyRecapSignal(weeklySnaps, now);
    expect(recap).not.toBeNull();
    if (!recap) {
      throw new Error("Expected weekly recap signal");
    }
    expect(recap.rows).toHaveLength(5);
    expect(recap.postContent).toContain("Weekly Crypto & Macro Recap");
    expect(recap.postContent).not.toContain("hey.xyz/stock");
    const recapSvg = renderWeeklyRecapSvg(recap);
    expect(recapSvg).toContain('width="1200" height="675"');
    expect(recapSvg).toContain("Bitcoin");
    expect(recapSvg).not.toContain("hey.xyz/stock");

    const btcBigMover = detectIntradaySignals(
      [
        makeSnapshot({
          asset: MACRO_MARKET_ASSETS[2],
          changePercent: 7.49,
          fiftyTwoWeekHigh: 97_861,
          fiftyTwoWeekLow: 40_864,
          price: 50_838
        })
      ],
      [],
      now.getTime()
    )[0];
    expect(btcBigMover?.postContent).not.toContain("hey.xyz/stock");
    if (btcBigMover) {
      expect(renderSingleSignalSvg(btcBigMover)).not.toContain("hey.xyz/stock");
    }

    const nowMs = now.getTime();
    const neutralHistory = [
      {
        classification: "Neutral",
        timestamp: Math.floor(nowMs / 1000),
        value: 52
      }
    ];
    expect(
      buildFearGreedSignal(
        neutralHistory,
        weeklySnaps[0],
        weeklySnaps[1],
        [],
        nowMs
      )
    ).toBeNull();

    const extremeFearHistory = [
      {
        classification: "Extreme Fear",
        timestamp: Math.floor(nowMs / 1000),
        value: 16
      },
      {
        classification: "Fear",
        timestamp: Math.floor(nowMs / 1000) - 86_400,
        value: 24
      }
    ];
    const fng = buildFearGreedSignal(
      extremeFearHistory,
      weeklySnaps[0],
      weeklySnaps[1],
      [],
      nowMs
    );
    expect(fng).not.toBeNull();
    if (!fng) {
      throw new Error("Expected fear & greed signal");
    }
    expect(fng.postContent).toContain("16/100 — Extreme Fear");
    const fngSvg = renderFearGreedSvg(fng);
    expect(fngSvg).toContain('width="1200" height="675"');
    expect(fngSvg).toContain("EXTREME FEAR");

    // 7-day cooldown suppresses repeat Fear & Greed alerts
    expect(
      buildFearGreedSignal(
        extremeFearHistory,
        weeklySnaps[0],
        weeklySnaps[1],
        [
          {
            posted_at: new Date(nowMs - 2 * 86_400_000).toISOString(),
            signal_type: "fear_greed",
            symbol: "FNG_2026-12-11"
          }
        ],
        nowMs
      )
    ).toBeNull();
  });

  it("filters global RSS clickbait headlines and respects 4h source cooldown + Tier-1 order", () => {
    expect(
      isLowQualityRssHeadline("XRP Price Prediction: Here's Why It Could Surge")
    ).toBe(true);
    expect(isLowQualityRssHeadline("Sponsored: Top 10 Best Coins Now")).toBe(
      true
    );
    expect(
      isLowQualityRssHeadline("Ethereum Foundation ships Fusaka testnet")
    ).toBe(false);

    const nowMs = Date.UTC(2026, 11, 8, 18, 0, 0);
    const candidates = [
      {
        item: {
          feedUrl: "https://tier2.example/rss",
          publishedAt: new Date(nowMs - 60_000)
        },
        windowTier: "60m"
      },
      {
        item: {
          feedUrl: "https://tier1.example/rss",
          publishedAt: new Date(nowMs - 120_000)
        },
        windowTier: "60m"
      },
      {
        item: {
          feedUrl: "https://cooldown.example/rss",
          publishedAt: new Date(nowMs - 30_000)
        },
        windowTier: "60m"
      }
    ];
    const lastPosted = new Map<string, number>([
      ["https://cooldown.example/rss", nowMs - 60 * 60 * 1000]
    ]);
    const priority = new Map<string, number>([
      ["https://tier1.example/rss", 0],
      ["https://tier2.example/rss", 1],
      ["https://cooldown.example/rss", 2]
    ]);
    const ordered = orderRssCandidatesWithinTiers(
      candidates,
      lastPosted,
      priority,
      nowMs
    );
    expect(ordered.map((c) => c.item.feedUrl)).toEqual([
      "https://tier1.example/rss",
      "https://tier2.example/rss",
      "https://cooldown.example/rss"
    ]);
  });
});
