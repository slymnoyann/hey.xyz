/**
 * Yahoo Finance headlines for the fixed Base tokenized-stock allowlist.
 * Symbols are the underlying Yahoo tickers. Cashtags are the Hey tokens
 * (`AAPL` → `$AAPLc`). Alphabet uses Yahoo `GOOGL` and `$GOOGLc`.
 * Berkshire uses Yahoo `BRK-B` and `$BRK.Bc`.
 */

export interface StockNewsListing {
  cashtag: string;
  matchTerms: readonly string[];
  yahooSymbol: string;
}

export const STOCK_NEWS_DAILY_POST_CAP = 1;

export const STOCK_NEWS_FETCH_BATCH_SIZE = 10;

const stock = (
  yahooSymbol: string,
  cashtag: string,
  ...names: readonly string[]
): StockNewsListing => ({
  cashtag,
  matchTerms: yahooSymbol.length > 1 ? [yahooSymbol, ...names] : [...names],
  yahooSymbol
});

export const STOCK_NEWS_LISTINGS: readonly StockNewsListing[] = [
  stock("AAOI", "$AAOIc", "Applied Optoelectronics"),
  stock("AAPL", "$AAPLc", "Apple"),
  stock("AEO", "$AEOc", "American Eagle"),
  stock("AMC", "$AMCc", "AMC Entertainment"),
  stock("AMD", "$AMDc", "Advanced Micro"),
  stock("AMZN", "$AMZNc", "Amazon"),
  stock("ASTS", "$ASTSc", "AST SpaceMobile"),
  stock("AVGO", "$AVGOc", "Broadcom"),
  stock("AXON", "$AXONc", "Axon"),
  stock("AXTI", "$AXTIc", "AXT"),
  stock("BE", "$BEc", "Bloom Energy"),
  stock("BIRD", "$BIRDc", "Smartbird"),
  stock("BJ", "$BJc", "BJ's"),
  stock("BMNR", "$BMNRc", "BitMine"),
  stock("BRK-B", "$BRK.Bc", "Berkshire", "BRK.B"),
  stock("BYND", "$BYNDc", "Beyond Meat"),
  stock("CAKE", "$CAKEc", "Cheesecake Factory"),
  stock("CBRS", "$CBRSc", "Cerebras"),
  stock("CELH", "$CELHc", "Celsius"),
  stock("CIFR", "$CIFRc", "Cipher"),
  stock("CLOV", "$CLOVc", "Clover Health"),
  stock("CLSK", "$CLSKc", "CleanSpark"),
  stock("CORZ", "$CORZc", "Core Scientific"),
  stock("CRCL", "$CRCLc", "Circle Internet", "Circle"),
  stock("CROX", "$CROXc", "Crocs"),
  stock("CRWV", "$CRWVc", "CoreWeave"),
  stock("CVNA", "$CVNAc", "Carvana"),
  stock("DJT", "$DJTc", "Trump Media"),
  stock("DUOL", "$DUOLc", "Duolingo"),
  stock("EAT", "$EATc", "Brinker"),
  stock("ELF", "$ELFc", "e.l.f."),
  stock("FIGR", "$FIGRc", "Figure Technology"),
  stock("FWDI", "$FWDIc", "Forward Industries"),
  stock("GAME", "$GAMEc", "GameSquare"),
  stock("GEMI", "$GEMIc", "Gemini Space"),
  stock("GLXY", "$GLXYc", "Galaxy Digital"),
  stock("GME", "$GMEc", "GameStop"),
  stock("GOOGL", "$GOOGLc", "Alphabet", "Google", "GOOG"),
  stock("GPRO", "$GPROc", "GoPro"),
  stock("HIMS", "$HIMSc", "Hims"),
  stock("HPQ", "$HPQc", "HP"),
  stock("HTZ", "$HTZc", "Hertz"),
  stock("HUT", "$HUTc", "Hut 8"),
  stock("INTC", "$INTCc", "Intel"),
  stock("IONQ", "$IONQc", "IonQ"),
  stock("KODK", "$KODKc", "Kodak"),
  stock("KSS", "$KSSc", "Kohl's"),
  stock("LCID", "$LCIDc", "Lucid"),
  stock("LITE", "$LITEc", "Lumentum"),
  stock("LLY", "$LLYc", "Eli Lilly", "Lilly"),
  stock("LUV", "$LUVc", "Southwest"),
  stock("LYV", "$LYVc", "Live Nation"),
  stock("MARA", "$MARAc", "MARA Holdings", "Marathon"),
  stock("META", "$METAc", "Meta"),
  stock("MNST", "$MNSTc", "Monster"),
  stock("MRNA", "$MRNAc", "Moderna"),
  stock("MRVL", "$MRVLc", "Marvell"),
  stock("MSFT", "$MSFTc", "Microsoft"),
  stock("MSTR", "$MSTRc", "MicroStrategy"),
  stock("MU", "$MUc", "Micron"),
  stock("NFLX", "$NFLXc", "Netflix"),
  stock("NOW", "$NOWc", "ServiceNow"),
  stock("NVDA", "$NVDAc", "Nvidia"),
  stock("NVAX", "$NVAXc", "Novavax"),
  stock("OKLO", "$OKLOc", "Oklo"),
  stock("OPEN", "$OPENc", "Opendoor"),
  stock("ORCL", "$ORCLc", "Oracle"),
  stock("PFE", "$PFEc", "Pfizer"),
  stock("PLNT", "$PLNTc", "Planet Fitness"),
  stock("PLTR", "$PLTRc", "Palantir"),
  stock("PM", "$PMc", "Philip Morris"),
  stock("PTON", "$PTONc", "Peloton"),
  stock("PURR", "$PURRc", "Hyperliquid"),
  stock("PYPL", "$PYPLc", "PayPal"),
  stock("QUBT", "$QUBTc", "Quantum Computing"),
  stock("RBLX", "$RBLXc", "Roblox"),
  stock("RDDT", "$RDDTc", "Reddit"),
  stock("RDW", "$RDWc", "Redwire"),
  stock("RGTI", "$RGTIc", "Rigetti"),
  stock("RIOT", "$RIOTc", "Riot Platforms", "Riot"),
  stock("RIVN", "$RIVNc", "Rivian"),
  stock("RKLB", "$RKLBc", "Rocket Lab"),
  stock("RKT", "$RKTc", "Rocket Companies", "Rocket Mortgage"),
  stock("ROOT", "$ROOTc", "Root Insurance", "Root"),
  stock("SBET", "$SBETc", "SharpLink", "Sharplink"),
  stock("SEZL", "$SEZLc", "Sezzle"),
  stock("SG", "$SGc", "Sweetgreen"),
  stock("SMR", "$SMRc", "NuScale"),
  stock("SNDK", "$SNDKc", "Sandisk"),
  stock("SOFI", "$SOFIc", "SoFi"),
  stock("SOUN", "$SOUNc", "SoundHound"),
  stock("SPCX", "$SPCXc", "SpaceX", "Space Exploration"),
  stock("TKO", "$TKOc", "TKO Group"),
  stock("TSLA", "$TSLAc", "Tesla"),
  stock("TTWO", "$TTWOc", "Take-Two"),
  stock("U", "$Uc", "Unity Software", "Unity"),
  stock("USDE", "$USDEc", "StablecoinX"),
  stock("VKTX", "$VKTXc", "Viking Therapeutics"),
  stock("VVV", "$VVVc", "Valvoline"),
  stock("WDC", "$WDCc", "Western Digital"),
  stock("WEN", "$WENc", "Wendy's"),
  stock("WING", "$WINGc", "Wingstop"),
  stock("WMT", "$WMTc", "Walmart"),
  stock("WULF", "$WULFc", "TeraWulf"),
  stock("WW", "$WWc", "WW International", "Weight Watchers"),
  stock("XXI", "$XXIc", "Twenty One"),
  stock("XYZ", "$XYZc", "Block")
];

export const buildYahooHeadlineFeedUrl = (yahooSymbol: string): string =>
  `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(yahooSymbol)}&region=US&lang=en-US`;

export const RSS_STOCKS_FEED_URLS: readonly { label: string; url: string }[] =
  STOCK_NEWS_LISTINGS.map((listing) => ({
    label: listing.cashtag,
    url: buildYahooHeadlineFeedUrl(listing.yahooSymbol)
  }));

const listingByFeedUrl = new Map(
  RSS_STOCKS_FEED_URLS.map((feed, index) => [
    feed.url,
    STOCK_NEWS_LISTINGS[index]
  ])
);

const STOCK_HEADLINE_NOISE: readonly RegExp[] = [
  /\bprice targets?\b/i,
  /\banalysts?\b/i,
  /\bstocks? to (?:watch|buy)\b/i,
  /\bhere(?:'|’)?s why\b/i,
  /\bif you (?:had )?invested\b/i,
  /\bhow much you(?:'|’)?d have\b/i,
  /\bwhy\b[^.]{0,80}\b(?:rising|falling|moving|soaring|sinking|surging|dropping|jumped|plunged)\b/i
];

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const termMatchesTitle = (title: string, term: string): boolean => {
  const caseSensitive = term === term.toUpperCase() && /[A-Z]/.test(term);
  const pattern = new RegExp(
    `(^|[^A-Za-z0-9])${escapeRegExp(term)}([^A-Za-z0-9]|$)`,
    caseSensitive ? undefined : "i"
  );

  return pattern.test(title);
};

export const stockCashtagForFeedUrl = (feedUrl: string): string | null =>
  listingByFeedUrl.get(feedUrl)?.cashtag ?? null;

export const isPostableStockHeadline = (
  title: string,
  feedUrl: string
): boolean => {
  const listing = listingByFeedUrl.get(feedUrl);

  if (!listing) {
    return false;
  }

  if (STOCK_HEADLINE_NOISE.some((pattern) => pattern.test(title))) {
    return false;
  }

  return listing.matchTerms.some((term) => termMatchesTitle(title, term));
};
