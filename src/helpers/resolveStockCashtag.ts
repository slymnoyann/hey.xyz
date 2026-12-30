import { Regex } from "@/data/regex";
import { normalizeCashtagToken } from "@/helpers/extractHashtagsFromContent";
import type {
  TokenizedStockCatalogToken,
  TokenizedStockSymbolIndex
} from "@/helpers/tokenizedStocks";

const CASHTAG_BODY_PATTERN = /^[A-Z][A-Z0-9]{0,49}$/;
/** Mirrors the server's per-request cap so the URL can never be rejected. */
const CONTENT_CASHTAG_LIMIT = 12;

/**
 * Cashtag token to catalog symbol candidates, mirroring the server so `$NFLX`
 * and `$NFLXc` both reach Coinbase's `NFLXc`. Tolerates a leading `$` so a raw
 * search query can be passed straight in.
 */
export const stockCashtagSymbolCandidates = (rawToken: string): string[] => {
  const upper = rawToken.trim().replace(/^\$+/, "").toUpperCase();

  if (!CASHTAG_BODY_PATTERN.test(upper)) {
    return [];
  }

  const candidates = [upper, `${upper}C`];
  if (upper.endsWith("C") && upper.length > 1) {
    candidates.push(upper.slice(0, -1));
  }

  return [...new Set(candidates)];
};

/**
 * Resolve a cashtag to a tokenized stock. Returning null is the common case on
 * this app: most cashtags are crypto (`$ETH`), not Coinbase equities.
 */
export const resolveStockCashtag = (
  rawToken: string,
  symbols: TokenizedStockSymbolIndex
): TokenizedStockCatalogToken | null => {
  if (symbols.size === 0) {
    return null;
  }

  for (const candidate of stockCashtagSymbolCandidates(rawToken)) {
    const token = symbols.get(candidate);
    if (token) {
      return token;
    }
  }

  return null;
};

/**
 * Every distinct cashtag body in the content, uppercased and in reading order.
 *
 * This is the cheap half of resolution: it needs no catalog, so a post embed can
 * ask the server about exactly the cashtags it contains instead of waiting for
 * the market-wide catalog to say whether they exist.
 */
export const findContentCashtags = (content: string): string[] => {
  if (!content) {
    return [];
  }

  const matcher = new RegExp(Regex.cashtag.source, Regex.cashtag.flags);
  const tokens: string[] = [];

  for (const match of content.matchAll(matcher)) {
    const token = normalizeCashtagToken(match[1] ?? match[0]);
    if (!token) {
      continue;
    }

    const upper = token.replace(/^\$+/, "").toUpperCase();

    if (upper !== "" && !tokens.includes(upper)) {
      tokens.push(upper);
    }
  }

  return tokens.slice(0, CONTENT_CASHTAG_LIMIT);
};

const TAG_AT_END_PATTERN = /(?:^|\s)(\$[A-Za-z0-9]*)$/;

/**
 * The content while the cashtag at its end is still being typed.
 *
 * On the way to `$TSLA` stand `$T`, another company, and `$TS`, none: a card for
 * each letter came and went under the text. Until a pause, `settled` being the
 * content as of the last one, that tag counts as it stood then.
 */
export const holdTypedCashtag = (content: string, settled: string): string => {
  const typed = TAG_AT_END_PATTERN.exec(content)?.[1];

  if (!typed || content === settled) {
    return content;
  }

  const before = TAG_AT_END_PATTERN.exec(settled)?.[1] ?? "";
  const isSameTag =
    before !== "" && (typed.startsWith(before) || before.startsWith(typed));

  return `${content.slice(0, content.length - typed.length)}${isSameTag ? before : ""}`;
};

/** How these tokens are written: the ticker in capitals and a small "c". */
const WRITTEN_STOCK_TOKEN_PATTERN = /^[A-Z][A-Z0-9]{0,6}c$/;
/** Written the same way, but a dollar. */
const WRITTEN_LIKE_A_STOCK = new Set(["USDc"]);

/**
 * How many distinct stocks the content names in their own spelling (`$AAPLc`).
 *
 * No crypto cashtag is written that way, so this is known before any server has
 * confirmed it, and a card can hold its place instead of pushing the post apart
 * when the answer arrives. `$AAPL` may be anything and does not count.
 */
export const countWrittenStockTokens = (content: string): number => {
  if (!content) {
    return 0;
  }

  const matcher = new RegExp(Regex.cashtag.source, Regex.cashtag.flags);
  const written = new Set<string>();

  for (const match of content.matchAll(matcher)) {
    const token = (match[1] ?? match[0]).trim().replace(/^\$+/, "");

    if (
      WRITTEN_STOCK_TOKEN_PATTERN.test(token) &&
      !WRITTEN_LIKE_A_STOCK.has(token)
    ) {
      written.add(token);
    }
  }

  return written.size;
};

/**
 * Every cashtag in post content that maps to a tokenized stock, in the order
 * they appear and deduped by contract address so `$AAPL` + `$AAPLc` cannot
 * stack the same chart twice. Crypto cashtags (`$ETH`) resolve to null and are
 * skipped, and there is no cap: one card per distinct stock.
 */
export const findStockCashtags = (
  content: string,
  symbols: TokenizedStockSymbolIndex
): TokenizedStockCatalogToken[] => {
  if (!content || symbols.size === 0) {
    return [];
  }

  // `matchAll` clones the pattern, so the shared global regex is never mutated.
  const matcher = new RegExp(Regex.cashtag.source, Regex.cashtag.flags);
  const stocks: TokenizedStockCatalogToken[] = [];
  const seenAddresses = new Set<string>();

  for (const match of content.matchAll(matcher)) {
    const token = normalizeCashtagToken(match[1] ?? match[0]);
    if (!token) {
      continue;
    }

    const resolved = resolveStockCashtag(token, symbols);
    if (!resolved || seenAddresses.has(resolved.contractAddress)) {
      continue;
    }

    seenAddresses.add(resolved.contractAddress);
    stocks.push(resolved);
  }

  return stocks;
};
