export type StockSector =
  | "ai"
  | "cryptoStocks"
  | "energy"
  | "finance"
  | "healthcare"
  | "tech";

export type StockSectorFilter = "all" | StockSector;

const SECTOR_BY_TICKER: Record<string, StockSector> = {
  // Big Tech & Software
  AAPL: "tech",
  // Healthcare & Pharma
  ABBV: "healthcare",
  ABT: "healthcare",
  ADBE: "tech",
  AI: "ai",
  // AI & Semiconductors
  AMD: "ai",
  AMGN: "healthcare",
  AMZN: "tech",
  ANET: "ai",
  APP: "tech",
  ARM: "ai",
  ASML: "ai",
  AVGO: "ai",
  // Finance & Payments
  AXP: "finance",
  AZN: "healthcare",
  BAC: "finance",
  BBAI: "ai",
  BLK: "finance",
  // Crypto & Digital Asset Equities
  BMNR: "cryptoStocks",
  BMY: "healthcare",
  // Energy
  BP: "energy",
  BRK: "finance",
  "BRK.B": "finance",
  BTBT: "cryptoStocks",
  C: "finance",
  CEG: "energy",
  CIFR: "cryptoStocks",
  CLSK: "cryptoStocks",
  COIN: "cryptoStocks",
  COP: "energy",
  CRCL: "cryptoStocks",
  CRM: "tech",
  CRWD: "ai",
  CSCO: "tech",
  CVS: "healthcare",
  CVX: "energy",
  DDOG: "tech",
  EOG: "energy",
  FSLR: "energy",
  GILD: "healthcare",
  GLXY: "cryptoStocks",
  GOOG: "tech",
  GOOGL: "tech",
  GS: "finance",
  HAL: "energy",
  HIMS: "healthcare",
  HOOD: "cryptoStocks",
  HUT: "cryptoStocks",
  IBM: "tech",
  INTC: "ai",
  IREN: "cryptoStocks",
  ISRG: "healthcare",
  JNJ: "healthcare",
  JPM: "finance",
  KLAC: "ai",
  KMI: "energy",
  LLY: "healthcare",
  LRCX: "ai",
  MA: "finance",
  MARA: "cryptoStocks",
  META: "tech",
  MRK: "healthcare",
  MRNA: "healthcare",
  MRVL: "ai",
  MS: "finance",
  MSFT: "tech",
  MSTR: "cryptoStocks",
  MU: "ai",
  NEE: "energy",
  NET: "tech",
  NFLX: "tech",
  NOW: "tech",
  NU: "finance",
  NVDA: "ai",
  NVO: "healthcare",
  OKLO: "energy",
  ORCL: "tech",
  OXY: "energy",
  PANW: "tech",
  PFE: "healthcare",
  PLTR: "ai",
  PYPL: "finance",
  QCOM: "ai",
  RDDT: "tech",
  RIOT: "cryptoStocks",
  SBET: "cryptoStocks",
  SCHW: "finance",
  SHEL: "energy",
  SHOP: "tech",
  SLB: "energy",
  SMCI: "ai",
  SMR: "energy",
  SNOW: "ai",
  SOFI: "finance",
  SOUN: "ai",
  SPOT: "tech",
  SQ: "finance",
  TMO: "healthcare",
  TSLA: "tech",
  TSM: "ai",
  UBER: "tech",
  UNH: "healthcare",
  V: "finance",
  VRTX: "healthcare",
  VST: "energy",
  WFC: "finance",
  WULF: "cryptoStocks",
  XOM: "energy",
  XYZ: "finance"
};

const NAME_PATTERNS: readonly { pattern: RegExp; sector: StockSector }[] = [
  {
    pattern: /\b(bitcoin|crypto|blockchain|digital asset|mining)\b/i,
    sector: "cryptoStocks"
  },
  {
    pattern:
      /\b(semiconductor|artificial intelligence|micro devices|nvidia)\b/i,
    sector: "ai"
  },
  {
    pattern:
      /\b(pharma|therapeutics|biotech|biosciences|health|medical|surgical|diagnostics)\b/i,
    sector: "healthcare"
  },
  {
    pattern:
      /\b(bank|bancorp|financial|capital|insurance|asset management|securities|payments)\b/i,
    sector: "finance"
  },
  {
    pattern:
      /\b(energy|petroleum|oil|gas|solar|nuclear|power|resources|chevron|exxon)\b/i,
    sector: "energy"
  },
  {
    pattern:
      /\b(software|technologies|systems|cloud|cyber|internet|networks)\b/i,
    sector: "tech"
  }
];

export const getStockSector = (token: {
  name: string;
  symbol: string;
  ticker?: string | null;
}): StockSector | null => {
  const upperSymbol = token.symbol.trim().toUpperCase();
  const stripped =
    upperSymbol.endsWith("C") && upperSymbol.length > 2
      ? upperSymbol.slice(0, -1)
      : upperSymbol;
  const upperTicker = (token.ticker ?? "").trim().toUpperCase();

  const byTicker =
    (upperTicker ? SECTOR_BY_TICKER[upperTicker] : undefined) ??
    SECTOR_BY_TICKER[stripped] ??
    SECTOR_BY_TICKER[upperSymbol];
  if (byTicker) {
    return byTicker;
  }

  for (const { pattern, sector } of NAME_PATTERNS) {
    if (pattern.test(token.name)) {
      return sector;
    }
  }

  return null;
};
