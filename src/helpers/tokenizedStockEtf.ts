export type StockEtfCategory =
  | "commodities"
  | "crypto"
  | "equities"
  | "treasuries";

export type StockEtfFilter = "all" | StockEtfCategory;

export interface StockEtfMeta {
  category: StockEtfCategory;
  /** True for the 11 liquid iShares ETFs highlighted on Base Tokenized Stocks. */
  isFeaturedIshares: boolean;
  /** Short descriptive label (e.g. "Core S&P 500", "Gold Trust"). */
  shortLabel: string;
  /** Base tokenized symbol in uppercase (e.g. "IVVC"). */
  symbol: string;
}

/**
 * Curated iShares ETFs launched with deep liquidity on Base Tokenized Stocks.
 * Kept in the exact order shown in Base's iShares ETF announcement.
 */
export const FEATURED_BASE_ISHARES_ETFS: readonly StockEtfMeta[] = [
  // Equities
  {
    category: "equities",
    isFeaturedIshares: true,
    shortLabel: "Core S&P 500",
    symbol: "IVVC"
  },
  {
    category: "equities",
    isFeaturedIshares: true,
    shortLabel: "Nasdaq 100",
    symbol: "IQQC"
  },
  {
    category: "equities",
    isFeaturedIshares: true,
    shortLabel: "Core MSCI EAFE",
    symbol: "IEFAC"
  },
  {
    category: "equities",
    isFeaturedIshares: true,
    shortLabel: "Core MSCI EM",
    symbol: "IEMGC"
  },
  {
    category: "equities",
    isFeaturedIshares: true,
    shortLabel: "Semiconductor",
    symbol: "SOXXC"
  },
  {
    category: "equities",
    isFeaturedIshares: true,
    shortLabel: "Future AI & Tech",
    symbol: "ARTYC"
  },
  // Commodities
  {
    category: "commodities",
    isFeaturedIshares: true,
    shortLabel: "Gold Trust",
    symbol: "IAUC"
  },
  {
    category: "commodities",
    isFeaturedIshares: true,
    shortLabel: "Silver Trust",
    symbol: "SLVC"
  },
  // Treasuries
  {
    category: "treasuries",
    isFeaturedIshares: true,
    shortLabel: "0-3 Month Treasury",
    symbol: "SGOVC"
  },
  {
    category: "treasuries",
    isFeaturedIshares: true,
    shortLabel: "20+ Year Treasury",
    symbol: "TLTC"
  },
  // Crypto
  {
    category: "crypto",
    isFeaturedIshares: true,
    shortLabel: "Bitcoin Trust",
    symbol: "IBITC"
  }
];

const FEATURED_BY_KEY = new Map<string, StockEtfMeta>();
for (const entry of FEATURED_BASE_ISHARES_ETFS) {
  FEATURED_BY_KEY.set(entry.symbol, entry);
  // Also match bare ticker (e.g. IVV -> IVVC)
  if (entry.symbol.endsWith("C") && entry.symbol.length > 2) {
    FEATURED_BY_KEY.set(entry.symbol.slice(0, -1), entry);
  }
}

const KNOWN_ETF_TICKERS: Record<string, StockEtfCategory> = {
  AGG: "treasuries",
  ARKG: "equities",
  ARKK: "equities",
  ARKW: "equities",
  BIL: "treasuries",
  BITB: "crypto",
  BND: "treasuries",
  DIA: "equities",
  EEM: "equities",
  EFA: "equities",
  ETHA: "crypto",
  ETHE: "crypto",
  FBTC: "crypto",
  FXI: "equities",
  GBTC: "crypto",
  GDX: "commodities",
  GLD: "commodities",
  GLDM: "commodities",
  HYG: "treasuries",
  IEF: "treasuries",
  IEI: "treasuries",
  IWM: "equities",
  JEPI: "equities",
  JEPQ: "equities",
  KWEB: "equities",
  LQD: "treasuries",
  QQQ: "equities",
  QQQM: "equities",
  SCHD: "equities",
  SHV: "treasuries",
  SHY: "treasuries",
  SMH: "equities",
  SOXL: "equities",
  SPY: "equities",
  SPYG: "equities",
  SPYV: "equities",
  SQQQ: "equities",
  TIP: "treasuries",
  TQQQ: "equities",
  UNG: "commodities",
  USO: "commodities",
  VEA: "equities",
  VGT: "equities",
  VNQ: "equities",
  VOO: "equities",
  VTI: "equities",
  VTV: "equities",
  VUG: "equities",
  VWO: "equities",
  XLE: "equities",
  XLF: "equities",
  XLI: "equities",
  XLK: "equities",
  XLP: "equities",
  XLU: "equities",
  XLV: "equities",
  XLY: "equities"
};

const ETF_NAME_PATTERN =
  /\b(etf|ishares|spdr|vanguard|invesco|proshares|vaneck|index fund|treasury|gold trust|silver trust|bitcoin trust|ethereum trust|select sector)\b/i;

const COMMODITY_NAME_PATTERN =
  /\b(gold|silver|oil|crude|natural gas|copper|commodity|commodities|uranium|platinum|palladium)\b/i;

const TREASURY_NAME_PATTERN =
  /\b(treasury|bond|bonds|t-bill|fixed income|aggregate|corporate|high yield|municipal|tips|short-term)\b/i;

const CRYPTO_NAME_PATTERN =
  /\b(bitcoin|ethereum|ether|crypto|blockchain|solana|digital asset)\b/i;

const inferCategoryFromName = (name: string): StockEtfCategory => {
  if (CRYPTO_NAME_PATTERN.test(name)) {
    return "crypto";
  }
  if (COMMODITY_NAME_PATTERN.test(name)) {
    return "commodities";
  }
  if (TREASURY_NAME_PATTERN.test(name)) {
    return "treasuries";
  }
  return "equities";
};

export interface StockEtfTokenInput {
  name: string;
  symbol: string;
  ticker?: string | null;
}

export const getStockEtfMeta = (
  token: StockEtfTokenInput
): StockEtfMeta | null => {
  const upperSymbol = token.symbol.trim().toUpperCase();
  const upperTicker = (token.ticker ?? "").trim().toUpperCase();

  const featured =
    FEATURED_BY_KEY.get(upperSymbol) ??
    (upperTicker ? FEATURED_BY_KEY.get(upperTicker) : undefined);
  if (featured) {
    return featured;
  }

  const strippedSymbol =
    upperSymbol.endsWith("C") && upperSymbol.length > 2
      ? upperSymbol.slice(0, -1)
      : upperSymbol;
  const knownCategory =
    (upperTicker ? KNOWN_ETF_TICKERS[upperTicker] : undefined) ??
    KNOWN_ETF_TICKERS[strippedSymbol];

  if (knownCategory) {
    return {
      category: knownCategory,
      isFeaturedIshares: false,
      shortLabel: "",
      symbol: upperSymbol
    };
  }

  if (ETF_NAME_PATTERN.test(token.name)) {
    return {
      category: inferCategoryFromName(token.name),
      isFeaturedIshares: false,
      shortLabel: "",
      symbol: upperSymbol
    };
  }

  return null;
};

export const isStockEtf = (token: StockEtfTokenInput): boolean =>
  getStockEtfMeta(token) !== null;
