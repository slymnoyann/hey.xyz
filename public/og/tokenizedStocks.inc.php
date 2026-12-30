<?php

declare(strict_types=1);

require_once __DIR__ . '/diskCache.inc.php';

/**
 * Coinbase Tokenized Stocks (B20 on Base) server-side metadata. This file is the
 * one implementation: Apache answers `/stocks` from `public/stocks.php`, and the
 * dev server reaches that same script through `server/phpStocksProxy.mjs` so the
 * two cannot disagree about a price.
 *
 * The Coinbase listing API is CORS-blocked for browsers and exposes no price
 * history, so all of this runs on the server. `nav_price` mirrors the Chainlink
 * aggregator value one-for-one and is the source of truth for the live price;
 * the chart series is Chainlink round history read over Base RPC, which is
 * best-effort because public endpoints rate-limit round reads.
 */

/**
 * The listing API pages at 100 items by default, so the bare URL silently
 * truncated the catalog and every consumer (holdings, cashtags, the "stocks
 * listed" count) stopped at the first page. `page_size` is capped at 500, and
 * the market already lists 435 tokens, so one big page is not enough on its
 * own: the read follows `next_page_token` until the API omits it, as the docs
 * require. Other parameters must stay identical between pages.
 */
const TOKENIZED_STOCKS_CATALOG_URL = 'https://api.coinbase.com/v1/tokenized-stocks?page_size=500';
/** Ceiling on the page walk, so a token loop upstream cannot spin forever. */
const TOKENIZED_STOCKS_CATALOG_MAX_PAGES = 10;
/**
 * Token contract to Chainlink NAV feed, published by Coinbase. A token without
 * an entry has no configured feed. Read live so a newly listed feed (ANTc's was
 * missing from the hand-kept map below) gets a chart without a deploy.
 */
const TOKENIZED_STOCKS_NAV_FEEDS_URL = 'https://api.coinbase.com/v1/tokenized-stocks/nav-feeds';
/** Feeds change only when Coinbase configures a new one. */
const TOKENIZED_STOCKS_NAV_FEEDS_TTL_SECONDS = 3600;
/** A failed feed read is retried soon; the hand-kept map covers the gap. */
const TOKENIZED_STOCKS_NAV_FEEDS_FAILURE_TTL_SECONDS = 300;
/**
 * Dividends and splits per token. The list answers summaries only, so the most
 * recent few are expanded through the detail route for their terms (rate,
 * ex-date, split ratio) and multiplier change. Applied actions never change
 * again and keep a long cache; announced ones re-read hourly until they apply.
 */
const TOKENIZED_STOCKS_CORPORATE_ACTIONS_URL = 'https://api.coinbase.com/v1/tokenized-stocks/corporate-actions';
const TOKENIZED_STOCKS_CORPORATE_ACTIONS_LIMIT = 8;
const TOKENIZED_STOCKS_CORPORATE_ACTIONS_TTL_SECONDS = 3600;
const TOKENIZED_STOCKS_CORPORATE_ACTIONS_FAILURE_TTL_SECONDS = 300;
const TOKENIZED_STOCKS_CORPORATE_ACTION_APPLIED_TTL_SECONDS = 2592000;
/**
 * Fallback price source for the tokens the listing API leaves unpriced: it omits
 * `nav_price` entirely for 29 of the 39 contracts, and no Chainlink feed covers
 * them either. Those rows are priced from the token's own market on Base, which
 * is what a holder could actually sell at.
 *
 * The underlying listed equity used to fill them, which is a different security
 * whose last trade can sit far from the wrapper: CAKEc trades near $125 on Base
 * while Cheesecake Factory itself is around $105, so a holding was reported at a
 * value nobody could trade at. Purely a gap-filler all the same — a Coinbase NAV
 * still wins, and a token Relay cannot price leaves the row blank exactly as
 * before.
 */
const TOKENIZED_STOCKS_RELAY_PRICE_URL = 'https://api.relay.link/currencies/token/price/v2';
/**
 * Read from the environment and never committed. Unlike the quote host, Relay
 * answers this route without a key and uses one only to raise the rate limit, so
 * an unset key degrades to the shared anonymous bucket rather than turning the
 * fallback off.
 */
const TOKENIZED_STOCKS_RELAY_API_KEY_ENV = 'RELAY_API_KEY';
const BASE_CHAIN_ID = 8453;
/**
 * One request per contract. Relay allows 200 requests a minute on this route and
 * each is one round trip, so a wave of eight keeps the instant rate near thirty
 * a second — well inside the cap — while still leaving a whole catalog in a few
 * seconds. The retry pass carries whatever slips through.
 */
const TOKENIZED_STOCKS_RELAY_QUOTE_CONCURRENCY = 8;
/** A retry only carries what a bust dropped, so it stays well inside the cap. */
const TOKENIZED_STOCKS_RELAY_RETRY_CONCURRENCY = 4;
/**
 * Wall-clock ceiling on the whole price phase, deliberately half of the client's
 * twenty-second budget: the catalog read spends roughly half a second on
 * Coinbase before the prices start, so the ceiling here lands the whole request
 * near three and leaves the chart walk room. One request past the client timeout
 * loses the whole catalog, so the phase stops at the ceiling rather than
 * overrunning.
 */
const TOKENIZED_STOCKS_RELAY_BUDGET_SECONDS = 10;
const TOKENIZED_STOCKS_TIMEOUT_SECONDS = 5;
const TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS = 3;
/**
 * How long a price read is reused before it is read again.
 *
 * A price has to move when the page is refreshed — that is the point of this
 * route — but the Relay phase is one upstream call per unpriced contract (29 of
 * them) against a 200-a-minute cap on that host, so a burst of reloads would walk
 * the account straight into a rate limit, and a throttled answer is a blank row.
 *
 * Fifteen seconds is shorter than any human refresh cycle, so a reload still
 * shows live numbers, while reloads inside the window collapse into one upstream
 * read. One constant covers every price surface — the Coinbase NAV, the Relay
 * fallback and the Chainlink latest round — so the whole page shares a single
 * freshness contract instead of disagreeing row to row.
 */
const TOKENIZED_STOCKS_PRICE_TTL_SECONDS = 15;
/**
 * How long a fallback price is remembered after the quote window that found it.
 *
 * A portfolio total is only as complete as its priced rows, and the Relay phase
 * is budget-bound: 8 quotes at a time against a 10s ceiling leaves part of the
 * catalog unasked on every request, and the starved tail used to move from
 * reload to reload — the same holding could be priced on one page load and blank
 * on the next, which silently shrank the total. Remembering the number for a
 * few minutes makes coverage monotone: once a token has a price here it keeps
 * one, and the walk continues from the ones still unknown. Short enough that a
 * move in the market still shows up, and only ever used to fill an *absent*
 * entry — an explicit "cannot price" is never overridden.
 */
const TOKENIZED_STOCKS_LAST_KNOWN_PRICE_TTL_SECONDS = 600;
/**
 * How long a relay fallback price is reused before the walk asks again.
 *
 * This is deliberately longer than `TOKENIZED_STOCKS_PRICE_TTL_SECONDS`. Relay
 * rate-limits `/currencies/token/price/v2` per App, and the walk is one request
 * per unpriced contract, so a fifteen-second window re-asked 160+ tokens four
 * times a minute — the traffic that earned the integration its 429s. A fallback
 * price is a last-traded market price rather than the NAV, so a minute of reuse
 * costs a browser nothing it can notice and cuts the request volume fourfold.
 */
const TOKENIZED_STOCKS_RELAY_PRICE_TTL_SECONDS = 60;
/**
 * How long a relay refusal is remembered.
 *
 * Most of the catalog is wrappers Relay cannot route, so the price phase used to
 * spend its whole budget re-confirming 124 "cannot price" answers every fifteen
 * seconds — and a catalog build that takes ten seconds is a cashtag card that
 * appears ten seconds late in a feed. A refusal is a fact about the token, not a
 * quote, so it is remembered far longer than a price.
 */
const TOKENIZED_STOCKS_RELAY_REFUSAL_TTL_SECONDS = 900;
/**
 * Exponential backoff for a `429` from the price host, with jitter so a burst of
 * concurrent PHP workers does not retry in lockstep. Re-sending the whole busted
 * set immediately is what turned one throttle into a sustained one.
 */
const TOKENIZED_STOCKS_RELAY_BACKOFF_BASE_MS = 400;
const TOKENIZED_STOCKS_RELAY_BACKOFF_MAX_MS = 4000;
/** Retry rounds the price walk may spend on transports and throttles. */
const TOKENIZED_STOCKS_RELAY_RETRY_ATTEMPTS = 2;
/**
 * Client-side spend cap on the price host, in upstream requests. A burst of 120
 * against a 1.2/second refill keeps any rolling minute at or below Relay's 200:
 * at most 120 spent at once plus the 72 the minute refills. Exhausting it serves
 * remembered prices instead of earning a 429.
 */
const TOKENIZED_STOCKS_RELAY_BUDGET_BURST = 120;
const TOKENIZED_STOCKS_RELAY_BUDGET_PER_SECOND = 1.2;
const TOKENIZED_STOCKS_RELAY_BUDGET_ACTOR = 'relay-price';
/**
 * Identical price walks collapse onto one upstream pass: a request that finds
 * the lock held waits briefly for the winner's cache write instead of asking
 * Relay for the same contracts a second time.
 */
const TOKENIZED_STOCKS_RELAY_WALK_LOCK_KEY = 'relay_prices_walk';
const TOKENIZED_STOCKS_RELAY_WALK_LOCK_TTL_SECONDS = 15;
const TOKENIZED_STOCKS_RELAY_WALK_WAIT_SECONDS = 1.5;
const TOKENIZED_STOCKS_SERIES_TTL_SECONDS = 300;
/** Failed RPC reads clear quickly; caching a rate-limit blip hides the chart. */
const TOKENIZED_STOCKS_FAILURE_TTL_SECONDS = 5;
const TOKENIZED_STOCKS_FEED_DECIMALS = 8;
/** 24/5 feeds hold the last close over weekends, so 72h covers a market break. */
const TOKENIZED_STOCKS_STALE_AFTER_SECONDS = 259200;
const TOKENIZED_STOCKS_RPC_MAX_ATTEMPTS = 3;
/**
 * Canonical Multicall3 on Base. Round walks call `getRoundData` once per
 * bucket; bundling those into one `aggregate3` eth_call turns a 120-read month
 * walk into a handful of requests instead of one JSON-RPC round trip per read.
 */
const TOKENIZED_STOCKS_MULTICALL3_ADDRESS = '0xcA11bde05977b3631167028862bE2a173976CA11';
/** `getRoundData` calls bundled into a single aggregate3 eth_call. */
const TOKENIZED_STOCKS_MULTICALL_BATCH_SIZE = 120;
const TOKENIZED_STOCKS_MAX_RAW_SYMBOL_LENGTH = 64;
/**
 * How many cashtags one batch lookup may name. A post rarely tags more than a
 * couple of tickers, and the cap keeps a hand-written URL from turning into a
 * market-wide scan through the back door.
 */
const TOKENIZED_STOCKS_MAX_BATCH_SYMBOLS = 12;
const TOKENIZED_STOCKS_DEFAULT_RANGE = '1M';
/**
 * Full detail payloads (price + series) bundled into a batch resolution, one per
 * matched token. Matches the carousel's visible window; a post tagging more
 * tokens still resolves them all, but only the first few carry a chart so one
 * post cannot amplify into a market-wide series walk.
 */
const TOKENIZED_STOCKS_BATCH_DETAIL_LIMIT = 2;
const TOKENIZED_STOCKS_RATE_LIMIT_MAX = 120;
const TOKENIZED_STOCKS_RATE_LIMIT_WINDOW_SECONDS = 60;
const STOCK_HOUR_MS = 3600000;
const STOCK_DAY_MS = 86400000;
const STOCK_WEEK_MS = 604800000;
const STOCK_MONTH_MS = 2592000000;
/** Finer resampling cadences matching Google Finance intraday granularity (5m / 30m / 2h). */
const STOCK_FIVE_MIN_MS = 300000;
const STOCK_QUARTER_HOUR_MS = 900000;
const STOCK_HALF_HOUR_MS = 1800000;
const STOCK_TWO_HOURS_MS = 7200000;
const STOCK_SIX_HOURS_MS = 21600000;
/**
 * Round offset used once per feed to measure how many rounds it publishes per
 * bucket. Far enough back to average out a burst of deviation updates, close
 * enough that every feed still has the round.
 */
const TOKENIZED_STOCKS_CADENCE_PROBE_OFFSET = 24;
/** Roughly one round every five hours — the slowest stock feed observed. */
const TOKENIZED_STOCKS_DEFAULT_CADENCE_MS = 18000000;
const TOKENIZED_STOCKS_CADENCE_TTL_SECONDS = 1800;
const TOKENIZED_STOCKS_MIN_CADENCE_MS = 60000;
/**
 * Ordered Base RPC fallbacks. Walk until one endpoint answers. Any non-2xx
 * (403/429/5xx) means skip that host. Public endpoints lead; mainnet.base.org
 * rate-limits under load, so it stays last. Override with HEY_BASE_RPC_URL
 * (comma separated).
 *
 * @var list<string>
 */
const TOKENIZED_STOCKS_RPC_URLS = [
    'https://base.drpc.org',
    'https://gateway.tenderly.co/public/base',
    'https://base.public.blockpi.network/v1/rpc/public',
    'https://base.api.onfinality.io/public',
    'https://base-mainnet.public.blastapi.io',
    'https://api.zan.top/base-mainnet',
    'https://mainnet.base.org'
];

/**
 * Chainlink V3 aggregator proxies by equity ticker. Fallback only: the live
 * `/nav-feeds` map wins whenever it answers.
 *
 * @var array<string, string>
 */
const CHAINLINK_FEED_BY_TICKER = [
    'ANT' => '0xeEDc7412E991a3F2BD693eb2aC7fB0F27d4660dA',
    'AAPL' => '0x787f13dEa48Db0897CbCDD985de77809D837F988',
    'AMZN' => '0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295',
    'COIN' => '0x408e44f504A7371a345F03a73dDC96A4b48e8aa7',
    'CRCL' => '0x0231cF2635D1E17bB5c2462cc7504Ba1fBd61f33',
    'GOOGL' => '0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2',
    'INTC' => '0xAB657C39bac0D5886250D70849e2E3E008F2EECB',
    'META' => '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D',
    'MSFT' => '0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c',
    'MSTR' => '0xB3cE282CD188b35DA0E38D8Bc7d58e33173D202a',
    'NVDA' => '0x04689a41629776563E6822F76f2e57D148d28513',
    'SNDK' => '0x388b0dC46C0Fb05A74BeE0994fa5b02c6Fcca2eA',
    'SPCX' => '0x6A634B235903C4ad6376892180d6fF8612e3Fa68',
    'TSLA' => '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4'
];

/**
 * The chart plots a fixed cadence rather than raw rounds. Oracle feeds publish
 * on a 0.5% deviation or 24h heartbeat, so a feed carries anywhere from ~5 to
 * ~30 rounds a day and the raw series' point density is an artifact of the feed
 * rather than of the market. Resampling onto a regular grid gives every range
 * the same shape: one point per quarter hour for `1D`, and per six hours for
 * `1W`/`1M`.
 *
 * `maxReads` bounds the RPC walk. Reads are spaced one per bucket by
 * stockSeriesStrideFor, so a range lands a real observation on most buckets
 * without reading every round in between (round reads are rate-limited). The
 * actual read count is further capped by stockSeriesReadCountFor so a sparse
 * feed never reads rounds older than the window it is charting.
 *
 * @var array<string, array{bucketMs:int, maxBuckets:int, maxReads:int}>
 */
const STOCK_RANGE_PLANS = [
    '1D' => ['bucketMs' => STOCK_FIVE_MIN_MS, 'maxBuckets' => 288, 'maxReads' => 120],
    '5D' => ['bucketMs' => STOCK_HALF_HOUR_MS, 'maxBuckets' => 240, 'maxReads' => 120],
    '1M' => ['bucketMs' => STOCK_TWO_HOURS_MS, 'maxBuckets' => 360, 'maxReads' => 120],
    // Long ranges are drawn from the underlying share's closes (Yahoo):
    // a year of oracle rounds would be over a thousand RPC reads per chart.
    // `maxReads` is unused for them. YTD's bucket count is set per request.
    '6M' => ['bucketMs' => STOCK_DAY_MS, 'maxBuckets' => 183, 'maxReads' => 0],
    'YTD' => ['bucketMs' => STOCK_DAY_MS, 'maxBuckets' => 366, 'maxReads' => 0],
    '1Y' => ['bucketMs' => STOCK_DAY_MS, 'maxBuckets' => 366, 'maxReads' => 0],
    '5Y' => ['bucketMs' => STOCK_WEEK_MS, 'maxBuckets' => 261, 'maxReads' => 0],
    'MAX' => ['bucketMs' => STOCK_MONTH_MS, 'maxBuckets' => 720, 'maxReads' => 0]
];

/** @var list<string> */
const STOCK_RANGES = ['1D', '5D', '1M', '6M', 'YTD', '1Y', '5Y', 'MAX'];

/**
 * Ranges charted from the underlying share's daily/weekly/monthly closes for
 * every token, Chainlink feed or not.
 *
 * @var list<string>
 */
const STOCK_LONG_RANGES = ['6M', 'YTD', '1Y', '5Y', 'MAX'];

const AGGREGATOR_LATEST_ROUND_DATA_SELECTOR = '0xfeaf968c';
const AGGREGATOR_GET_ROUND_DATA_SELECTOR = '0x9a6fc8f5';
/** Low 64-bit half of a round id stays exact in a PHP float up to 2^52. */
const STOCK_ROUND_ID_EXACT_HEX_DIGITS = 13;

function stockNormalizeRange(string $value): string
{
    $upper = strtoupper(trim($value));

    return array_key_exists($upper, STOCK_RANGE_PLANS)
        ? $upper
        : TOKENIZED_STOCKS_DEFAULT_RANGE;
}

/**
 * Buckets a range plots. Fixed per range, except YTD, which spans the days
 * since 1 January (UTC) and so grows through the year.
 *
 * @param array{bucketMs:int, maxBuckets:int, maxReads:int} $plan
 */
function stockRangeBucketCount(string $range, array $plan, int $nowMs): int
{
    if ($range !== 'YTD') {
        return $plan['maxBuckets'];
    }

    $yearStartMs = gmmktime(0, 0, 0, 1, 1, (int) gmdate('Y', intdiv($nowMs, 1000))) * 1000;

    return max(2, intdiv($nowMs - $yearStartMs, STOCK_DAY_MS) + 1);
}

function stockSymbolToTicker(string $symbol): ?string
{
    $upper = strtoupper(trim($symbol));
    if ($upper === '') {
        return null;
    }

    return str_ends_with($upper, 'C') && strlen($upper) > 1
        ? substr($upper, 0, -1)
        : $upper;
}

/**
 * Cashtags a token answers to besides its own symbol and stripped ticker.
 *
 * The catalog is the only place these live now: the chart legends, the client
 * and the OG renderer all read this table back off the catalog payload, so an
 * alias added here reaches every surface without a second list to keep in step.
 *
 * @var array<string, string>
 */
const STOCK_TICKER_ALIASES = [
    'GOOG' => 'GOOGLc'
];

/**
 * @return list<string>
 */
function stockTickerAliasesForSymbol(string $symbol): array
{
    $upper = strtoupper(trim($symbol));
    if ($upper === '') {
        return [];
    }

    $aliases = [];
    foreach (STOCK_TICKER_ALIASES as $alias => $target) {
        if (strtoupper($target) === $upper) {
            $aliases[] = $alias;
        }
    }

    return $aliases;
}

function stockFeedAddressForSymbol(string $symbol): ?string
{
    $upper = strtoupper(trim($symbol));
    if ($upper === '') {
        return null;
    }

    if (isset(CHAINLINK_FEED_BY_TICKER[$upper])) {
        return CHAINLINK_FEED_BY_TICKER[$upper];
    }

    $ticker = stockSymbolToTicker($upper);

    return $ticker !== null && isset(CHAINLINK_FEED_BY_TICKER[$ticker])
        ? CHAINLINK_FEED_BY_TICKER[$ticker]
        : null;
}

/**
 * Cashtag token to catalog symbol candidates. `$NFLX` and `$NFLXc` both have to
 * reach `NFLXc`, so the raw token is tried as-is, with an appended `c`, and with
 * a trailing `c` removed.
 *
 * @return list<string>
 */
function stockCashtagSymbolCandidates(string $rawToken): array
{
    $upper = strtoupper(trim($rawToken));
    if ($upper === '' || preg_match('/^[A-Z][A-Z0-9]{0,49}$/', $upper) !== 1) {
        return [];
    }

    $candidates = [$upper, $upper . 'C'];
    if (str_ends_with($upper, 'C') && strlen($upper) > 1) {
        $candidates[] = substr($upper, 0, -1);
    }

    return array_values(array_unique($candidates));
}

/**
 * @return list<string>
 */
function stockRpcEndpoints(): array
{
    $configured = trim((string) (getenv('HEY_BASE_RPC_URL') ?: ''));
    if ($configured === '') {
        return TOKENIZED_STOCKS_RPC_URLS;
    }

    $endpoints = [];
    foreach (explode(',', $configured) as $entry) {
        $trimmed = trim($entry);
        if ($trimmed !== '') {
            $endpoints[] = $trimmed;
        }
    }

    return $endpoints === [] ? TOKENIZED_STOCKS_RPC_URLS : $endpoints;
}

/**
 * `latestRoundData()` / `getRoundData()` share one 5-word tuple:
 * roundId, answer, startedAt, updatedAt, answeredInRound.
 *
 * `roundIdHex` is kept as hex so a walk can decrement the low half without
 * arbitrary-precision arithmetic.
 *
 * @return array{answerHex:string, roundIdHex:string, updatedAt:int}|null
 */
function stockDecodeAggregatorRound(mixed $result): ?array
{
    if (!is_string($result) || strlen($result) < 2 + 64 * 4) {
        return null;
    }

    $hex = substr($result, 2);
    $updatedAt = hexdec(substr($hex, 64 * 3, 64));
    if (!is_int($updatedAt) && !is_float($updatedAt)) {
        return null;
    }

    if (!is_finite((float) $updatedAt) || (int) $updatedAt <= 0) {
        return null;
    }

    return [
        'answerHex' => substr($hex, 64, 64),
        'roundIdHex' => substr($hex, 0, 64),
        'updatedAt' => (int) $updatedAt
    ];
}

/**
 * Round id `$offset` rounds before `$latestRoundIdHex`. Returns null when the
 * offset would borrow past the start of the current phase; history before a
 * phase change belongs to a different aggregator and is deliberately not read.
 */
function stockRoundIdAtOffset(string $latestRoundIdHex, int $offset): ?string
{
    if (strlen($latestRoundIdHex) !== 64 || $offset < 0) {
        return null;
    }

    $lowHex = substr($latestRoundIdHex, -16);
    if (strlen(ltrim($lowHex, '0')) > STOCK_ROUND_ID_EXACT_HEX_DIGITS) {
        return null;
    }

    $aggregatorRoundId = (int) hexdec($lowHex);
    $next = $aggregatorRoundId - $offset;
    if ($next < 0) {
        return null;
    }

    return substr($latestRoundIdHex, 0, 48) . str_pad(dechex($next), 16, '0', STR_PAD_LEFT);
}

/**
 * Token price from an int256 answer word scaled by the feed decimals. Returns
 * null for negative or imprecisely large answers rather than a wrong number.
 */
function stockAggregatorAnswerToPrice(string $answerHex): ?float
{
    if ($answerHex === '' || str_starts_with(strtolower($answerHex), 'f')) {
        return null;
    }

    $significant = ltrim($answerHex, '0');
    if ($significant === '') {
        return 0.0;
    }

    if (strlen($significant) > STOCK_ROUND_ID_EXACT_HEX_DIGITS) {
        return null;
    }

    return hexdec($significant) / (10 ** TOKENIZED_STOCKS_FEED_DECIMALS);
}

/**
 * Change across the plotted series, as a percentage of its first point.
 *
 * Every range reports the move over its own window, and that window is exactly
 * what the chart draws, so the number and the line can never disagree: `1D`
 * compares the newest quarter-hour bucket against the oldest, and `1W`/`1M` the
 * six-hour ones. A window that reaches past the feed's real history (a month
 * view on a feed that is only weeks old) reports the move over the history that
 * exists instead of inventing the missing span of it.
 *
 * @param list<array{t:int, v:float}> $series
 */
function stockComputeSeriesChangePercent(array $series): ?float
{
    $count = count($series);
    if ($count < 2) {
        return null;
    }

    $first = $series[0];
    $latest = $series[$count - 1];
    if ($first['v'] <= 0 || !is_finite($latest['v'])) {
        return null;
    }

    $change = (($latest['v'] - $first['v']) / $first['v']) * 100;

    return is_finite($change) ? $change : null;
}

function stockResponseCacheControl(string $kind): string
{
    return match ($kind) {
        /**
         * The stock list. Fifteen seconds matches the server price window, stays
         * out of the shared edge cache, and lets a reload inside that window
         * reuse the body instead of waiting on PHP again.
         */
        'catalog' => 'private, max-age=15',
        /**
         * A single token's price and chart. Never stored: not in the browser,
         * not at Cloudflare. `max-age`/`s-maxage` here used to hand a reload the
         * body it already had for a minute, and `stale-while-revalidate` let the
         * edge serve one up to ten minutes old while it refreshed in the
         * background — so a refresh could not move a number.
         */
        'ok' => 'no-store',
        // Dividends and splits move at most a few times a quarter.
        'actions' => 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600',
        // A feed that returned a price but almost no rounds must not stick in
        // the browser/CDN for minutes as a dashed "flat market" chart.
        'thin' => 'public, max-age=5, s-maxage=5, stale-while-revalidate=15',
        // A token Coinbase does not list is a stable answer about identity, not a
        // price, so it keeps a short cache: a feed full of cashtags would
        // otherwise re-ask for every one of them on every scroll.
        'missing' => 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
        'invalid' => 'public, max-age=300, s-maxage=86400',
        default => 'no-store'
    };
}

function stockCacheRead(string $key, bool $allowExpired = false): mixed
{
    return heyOgCacheReadStock($key, $allowExpired);
}

/** Day the stored catalog was written. Omitted when the cache has no timestamp. */
function stockCatalogLastmod(): ?string
{
    $row = heyOgCacheGet('stock', 'catalog');

    if (!is_array($row)) {
        return null;
    }

    $storedAt = (int) ($row['stored_at'] ?? 0);

    if ($storedAt < 1) {
        return null;
    }

    return gmdate('Y-m-d', $storedAt);
}

function stockCacheWrite(string $key, mixed $value, int $ttlSeconds): void
{
    heyOgCacheWriteStock($key, $value, $ttlSeconds);
}

/** Millisecond ISO 8601, matching the Node proxy's `toISOString()` shape. */
function stockIsoFromUnix(int $unixSeconds): string
{
    return gmdate('Y-m-d\TH:i:s', $unixSeconds) . '.000Z';
}

/**
 * Short origin throttle; each miss triggers a server-side RPC read.
 */
function stockConsumeRateLimit(): bool
{
    $ip = (string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');

    return heyOgCacheConsumeRateLimit(
        'rate-stock',
        $ip,
        TOKENIZED_STOCKS_RATE_LIMIT_MAX,
        TOKENIZED_STOCKS_RATE_LIMIT_WINDOW_SECONDS
    );
}

/**
 * @return array<string, mixed>|null Decoded JSON body.
 */
function stockHttpJson(string $url, ?array $body = null): ?array
{
    if (function_exists('curl_init')) {
        return stockHttpJsonCurl($url, $body);
    }

    $options = [
        'http' => [
            'header' => "Accept: application/json\r\nContent-Type: application/json\r\n",
            'ignore_errors' => true,
            'method' => $body === null ? 'GET' : 'POST',
            'timeout' => TOKENIZED_STOCKS_TIMEOUT_SECONDS
        ]
    ];

    if ($body !== null) {
        $options['http']['content'] = (string) json_encode($body);
    }

    $context = stream_context_create($options);
    $raw = @file_get_contents($url, false, $context);
    if (!is_string($raw) || $raw === '') {
        return null;
    }

    // `ignore_errors` still delivers rate-limit bodies; refuse non-2xx so the
    // RPC walker can move to the next endpoint. Prefer the PHP 8.4 helper so we
    // never touch the deprecated `$http_response_header` magic variable.
    $responseHeaders = function_exists('http_get_last_response_headers')
        ? http_get_last_response_headers()
        : null;
    if (
        is_array($responseHeaders) &&
        isset($responseHeaders[0]) &&
        preg_match('/HTTP\/\S+\s+(\d{3})/', (string) $responseHeaders[0], $match) === 1
    ) {
        $status = (int) $match[1];
        if ($status < 200 || $status >= 300) {
            return null;
        }
    }

    $decoded = json_decode($raw, true);

    return is_array($decoded) ? $decoded : null;
}

/**
 * @return array<string, mixed>|null
 */
function stockHttpJsonCurl(string $url, ?array $body): ?array
{
    $handle = curl_init($url);
    if ($handle === false) {
        return null;
    }

    curl_setopt($handle, CURLOPT_CONNECTTIMEOUT, TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS);
    curl_setopt($handle, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($handle, CURLOPT_TIMEOUT, TOKENIZED_STOCKS_TIMEOUT_SECONDS);
    curl_setopt($handle, CURLOPT_HTTPHEADER, ['Accept: application/json', 'Content-Type: application/json']);

    if ($body === null) {
        curl_setopt($handle, CURLOPT_HTTPGET, true);
    } else {
        curl_setopt($handle, CURLOPT_POST, true);
        curl_setopt($handle, CURLOPT_POSTFIELDS, (string) json_encode($body));
    }

    if (defined('CURLOPT_ENCODING')) {
        curl_setopt($handle, CURLOPT_ENCODING, '');
    }

    $raw = curl_exec($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
    // Any non-2xx (403/429/5xx) must skip this host so the caller walks the list.
    if ($status < 200 || $status >= 300 || !is_string($raw) || $raw === '') {
        return null;
    }

    $decoded = json_decode($raw, true);

    return is_array($decoded) ? $decoded : null;
}

/**
 * Price in USD out of one Relay price response, or null when it carries none.
 *
 * Relay answers `{"price": "118.92"}` for a token it can price and
 * `{"error": "Could not get price"}` for one it cannot, so the shape itself is
 * the whole contract: a positive, finite `price` or nothing.
 *
 * `v2` serializes the price as a plain decimal string (no exponent, at any
 * magnitude), so the value is parsed here rather than trusted as a float — the
 * wire type and this function's return type only agree after the conversion.
 * A JSON number is still accepted because a cached or proxied payload may carry
 * the v1 shape, and dropping those rows would blank the catalog on the day of
 * the switch.
 */
function stockRelayPriceFromPayload(mixed $payload): ?float
{
    if (!is_array($payload)) {
        return null;
    }

    $price = $payload['price'] ?? null;

    if (is_int($price) || is_float($price)) {
        $value = (float) $price;
    } elseif (is_string($price) && preg_match('/^\d+(?:\.\d+)?$/', trim($price)) === 1) {
        $value = (float) trim($price);
    } else {
        return null;
    }

    if (!is_finite($value) || $value <= 0) {
        return null;
    }

    return $value;
}

/**
 * GETs one URL per address concurrently and returns one slot per address
 * carrying that request's status code and decoded body.
 *
 * Slots are filled by position and never compacted, because a price is read back
 * out by position: a slot that shifted would put one token's price on another
 * token's row, which is a wrong price rather than a missing one.
 *
 * The status comes back so the caller can tell a token Relay cannot price (400,
 * and it always will) from the host refusing a burst (429, come back later).
 * Both leave the price blank, only one is worth retrying.
 *
 * `curl_multi` is required, as it already is for the RPC batches. A build
 * without it returns the empty slots rather than half-answering.
 *
 * @param list<string> $headers
 * @param list<string> $addresses
 * @return list<array{status:int, body:array<mixed>|null}>
 */
function stockHttpJsonGetsMulti(string $url, array $headers, array $addresses): array
{
    $empty = ['status' => 0, 'body' => null];
    $slots = array_fill(0, count($addresses), $empty);

    if ($addresses === [] || !function_exists('curl_multi_init')) {
        return $slots;
    }

    $multi = curl_multi_init();
    $handles = [];

    foreach ($addresses as $index => $address) {
        $query = http_build_query([
            'address' => $address,
            'chainId' => BASE_CHAIN_ID
        ]);
        $handle = curl_init($url . '?' . $query);
        if ($handle === false) {
            continue;
        }

        curl_setopt($handle, CURLOPT_CONNECTTIMEOUT, TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS);
        curl_setopt($handle, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($handle, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($handle, CURLOPT_TIMEOUT, TOKENIZED_STOCKS_TIMEOUT_SECONDS);

        if (defined('CURLOPT_ENCODING')) {
            curl_setopt($handle, CURLOPT_ENCODING, '');
        }

        curl_multi_add_handle($multi, $handle);
        $handles[$index] = $handle;
    }

    if ($handles === []) {
        curl_multi_close($multi);

        return $slots;
    }

    $running = 0;
    do {
        $status = curl_multi_exec($multi, $running);
        if ($running > 0 && $status === CURLM_OK) {
            curl_multi_select($multi, 1.0);
        }
    } while ($running > 0 && $status === CURLM_OK);

    foreach ($handles as $index => $handle) {
        $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
        $raw = curl_multi_getcontent($handle);
        $decoded = $status >= 200 && $status < 300 && is_string($raw)
            ? json_decode($raw, true)
            : null;

        // A transport failure reports status 0, which the caller reads as a bust.
        $slots[$index] = ['status' => $status, 'body' => is_array($decoded) ? $decoded : null];

        curl_multi_remove_handle($multi, $handle);
    }

    curl_multi_close($multi);

    return $slots;
}

/**
 * The Relay key, or null when this build has none configured.
 */
function stockRelayApiKey(): ?string
{
    $key = trim((string) (getenv(TOKENIZED_STOCKS_RELAY_API_KEY_ENV) ?: ''));

    return $key === '' ? null : $key;
}

/**
 * One price read's worth of the host's budget, claimed before it is sent.
 *
 * The upstream cap is per App and shared by every worker and visitor, so it has
 * to be spent where every request can see it: the same disk cache the price map
 * lives in. Running dry is not an error — the caller serves remembered numbers.
 */
function stockRelayClaimBudget(int $requests): bool
{
    if ($requests <= 0) {
        return true;
    }

    $now = microtime(true);

    for ($index = 0; $index < $requests; $index++) {
        if (!heyOgConsumeRequestBudget(
            TOKENIZED_STOCKS_RELAY_BUDGET_ACTOR,
            $now,
            TOKENIZED_STOCKS_RELAY_BUDGET_BURST,
            TOKENIZED_STOCKS_RELAY_BUDGET_PER_SECOND
        )) {
            return false;
        }
    }

    return true;
}

/** Jittered backoff: half the window is fixed, half is random. */
function stockRelayBackoffMs(int $baseMs): int
{
    $random = mt_rand() / max(1, mt_getrandmax());
    $jittered = (float) $baseMs * (0.5 + $random * 0.5);

    return max(1, (int) round(min((float) TOKENIZED_STOCKS_RELAY_BACKOFF_MAX_MS, $jittered)));
}

function stockRelayBackoff(int $baseMs): void
{
    usleep(stockRelayBackoffMs($baseMs) * 1000);
}

/**
 * USD per token for the contracts the catalog could not price, keyed by contract
 * address, reused for one short price window.
 *
 * One upstream request per contract, so the set is the expensive half of a
 * request — 29 calls against a 200-a-minute cap — and the window is what stops a
 * burst of reloads from spending the whole budget on the same answer. Misses are
 * stored too, so a contract Relay cannot price is not re-asked inside the window.
 *
 * Keyed by contract rather than by ticker: Relay answers about a token, and two
 * listings can share a ticker.
 *
 * @param list<string> $contracts
 * @return array<string, float|null>
 */
function stockReadRelayPrices(array $contracts): array
{
    $wanted = [];
    foreach ($contracts as $address) {
        $address = strtolower(trim((string) $address));

        if ($address !== '') {
            $wanted[$address] = true;
        }
    }

    if ($wanted === []) {
        return [];
    }

    $cached = stockCacheRead('relay_prices');
    $prices = is_array($cached) ? $cached : [];

    /**
     * Contracts the host has already refused, remembered far longer than a price.
     *
     * A refusal is a property of the token, not a quote: Relay answers 400 for
     * every wrapper it cannot route, and those are most of the catalog. Only the
     * float prices are re-asked once the fresh window closes — re-walking 124
     * refusals on every window was what kept a catalog build at ten seconds, and
     * a ten-second catalog is a cashtag card that appears ten seconds late in a
     * feed.
     */
    $refused = stockCacheRead('relay_prices_refused');
    $refused = is_array($refused) ? $refused : [];

    foreach ($wanted as $address => $_) {
        if (!array_key_exists($address, $prices) && array_key_exists($address, $refused)) {
            $prices[$address] = null;
        }
    }

    /**
     * Prices found inside the last ten minutes, applied *after* the walk so a
     * live read always wins. Only an absent key is filled: a present null is the
     * host refusing this token, and a remembered number must never stand in for
     * that.
     */
    $lastKnown = stockCacheRead('relay_prices_known');
    $lastKnown = is_array($lastKnown) ? $lastKnown : [];

    /**
     * A remembered price answers the row now. Waiting to re-ask Relay before
     * using it is what held the catalog for the whole quote budget after the
     * short cache expired, even though the number was already on disk.
     */
    foreach ($wanted as $address => $_) {
        if (!array_key_exists($address, $prices) && isset($lastKnown[$address]) && is_float($lastKnown[$address])) {
            $prices[$address] = $lastKnown[$address];
        }
    }

    // A contract is only missing while it has not been asked about, so a map the
    // budget cut short is finished off by the next request instead of being
    // re-priced from the start.
    $todo = array_diff_key($wanted, $prices);
    if ($todo === []) {
        return $prices;
    }

    $headers = ['Accept: application/json'];
    $apiKey = stockRelayApiKey();
    if ($apiKey !== null) {
        $headers[] = 'x-api-key: ' . $apiKey;
    }

    /**
     * Reads one wave and says what the host actually answered.
     *
     * A definitive refusal — any 4xx but `429` — is stored as a null price,
     * because asking again cannot change what Relay thinks of that token. A
     * throttle or an outage stores nothing: "the host never told us" is not the
     * same claim as "there is no price", so the address comes back as retryable
     * instead. Conflating the two is what previously cached a rate limit as a
     * permanent refusal and then re-walked it for minutes.
     *
     * @param list<string> $wave
     * @return array{0: array<string, float|null>, 1: list<string>, 2: bool}
     */
    $priceWave = static function (array $wave) use ($headers): array {
        $slots = stockHttpJsonGetsMulti(TOKENIZED_STOCKS_RELAY_PRICE_URL, $headers, $wave);

        $priced = [];
        $retryable = [];
        $sawRateLimit = false;

        foreach ($wave as $index => $address) {
            $slot = $slots[$index] ?? ['status' => 0, 'body' => null];
            $status = (int) $slot['status'];
            $price = stockRelayPriceFromPayload($slot['body']);

            if ($price !== null) {
                $priced[$address] = $price;
                continue;
            }

            if ($status >= 400 && $status < 500 && $status !== 429) {
                $priced[$address] = null;
                continue;
            }

            if ($status === 429) {
                $sawRateLimit = true;
            }

            $retryable[] = $address;
        }

        return [$priced, $retryable, $sawRateLimit];
    };

    /**
     * One walk at a time. Two page loads that start together are asking Relay
     * about the same contracts, so the second waits for the first's cache write
     * instead of duplicating the whole phase.
     */
    $hasLock = heyOgLockAcquire(
        TOKENIZED_STOCKS_RELAY_WALK_LOCK_KEY,
        TOKENIZED_STOCKS_RELAY_WALK_LOCK_TTL_SECONDS
    );

    if (!$hasLock) {
        $waitUntil = microtime(true) + TOKENIZED_STOCKS_RELAY_WALK_WAIT_SECONDS;

        while (microtime(true) < $waitUntil) {
            usleep(150000);

            $shared = stockCacheRead('relay_prices');

            if (!is_array($shared)) {
                continue;
            }

            foreach ($todo as $address => $_) {
                if (array_key_exists($address, $shared)) {
                    $prices[$address] = $shared[$address];
                }
            }

            $todo = array_diff_key($todo, $prices);

            if ($todo === []) {
                break;
            }
        }
    }

    try {
        $deadline = microtime(true) + TOKENIZED_STOCKS_RELAY_BUDGET_SECONDS;

        $priced = [];
        $retryable = [];
        $backoffMs = TOKENIZED_STOCKS_RELAY_BACKOFF_BASE_MS;
        $isThrottled = false;

        foreach ($todo !== [] ? array_chunk(array_keys($todo), TOKENIZED_STOCKS_RELAY_QUOTE_CONCURRENCY) : [] as $wave) {
            if (microtime(true) >= $deadline) {
                break;
            }

            // Spending past the host's own budget turns the last waves into 429s
            // and the next minute into a throttle, so prices stop here instead.
            if (!stockRelayClaimBudget(count($wave))) {
                break;
            }

            [$wavePrices, $waveRetryable, $waveThrottled] = $priceWave($wave);

            $priced += $wavePrices;
            $retryable = [...$retryable, ...$waveRetryable];

            if ($waveThrottled) {
                $isThrottled = true;

                if ((microtime(true) + TOKENIZED_STOCKS_RELAY_BACKOFF_MAX_MS / 1000) >= $deadline) {
                    break;
                }

                stockRelayBackoff($backoffMs);
                $backoffMs = min(TOKENIZED_STOCKS_RELAY_BACKOFF_MAX_MS, $backoffMs * 2);
            }
        }

        /**
         * The second look carries only what the host did not answer about — a
         * throttle or a transport failure — and never a refusal, because
         * re-asking about a token Relay cannot price is the exact traffic that
         * earns the 429s. The same budget covers it, so a slow host cannot buy
         * itself more time.
         */
        $attempt = 0;

        while ($retryable !== [] && $attempt < TOKENIZED_STOCKS_RELAY_RETRY_ATTEMPTS) {
            if (microtime(true) >= $deadline) {
                break;
            }

            if ($isThrottled) {
                stockRelayBackoff($backoffMs);
                $backoffMs = min(TOKENIZED_STOCKS_RELAY_BACKOFF_MAX_MS, $backoffMs * 2);
            }

            $next = [];
            $attempt++;

            foreach (array_chunk($retryable, TOKENIZED_STOCKS_RELAY_RETRY_CONCURRENCY) as $wave) {
                if (microtime(true) >= $deadline || !stockRelayClaimBudget(count($wave))) {
                    break;
                }

                [$wavePrices, $waveRetryable, $waveThrottled] = $priceWave($wave);

                foreach ($wavePrices as $address => $price) {
                    if ($price !== null || !array_key_exists($address, $priced)) {
                        $priced[$address] = $price;
                    }
                }

                $next = [...$next, ...$waveRetryable];

                if ($waveThrottled) {
                    $isThrottled = true;
                }
            }

            $retryable = $next;
        }

        $prices += $priced;

        /**
         * Anything the walk could not reach — the budget ran out, or the host
         * throttled it this round — is filled from the last known number so a
         * portfolio row never flips between priced and blank. A live read above
         * always wins.
         */
        foreach ($wanted as $address => $_) {
            if (!array_key_exists($address, $prices) && isset($lastKnown[$address]) && is_float($lastKnown[$address])) {
                $prices[$address] = $lastKnown[$address];
            }
        }

        ksort($prices);

        stockCacheWrite('relay_prices', $prices, TOKENIZED_STOCKS_RELAY_PRICE_TTL_SECONDS);

        // Every number found here outlives the quote window, so the next request
        // does not have to re-earn it before the same row can be valued again.
        $known = $lastKnown;
        /** A refusal is remembered on its own, longer clock: it is a fact about the token. */
        $refusals = $refused;

        foreach ($prices as $address => $price) {
            if (is_float($price)) {
                $known[$address] = $price;
            }
        }

        foreach ($priced as $address => $price) {
            if ($price === null) {
                $refusals[$address] = true;
            }
        }

        stockCacheWrite(
            'relay_prices_known',
            $known,
            TOKENIZED_STOCKS_LAST_KNOWN_PRICE_TTL_SECONDS
        );
        stockCacheWrite(
            'relay_prices_refused',
            $refusals,
            TOKENIZED_STOCKS_RELAY_REFUSAL_TTL_SECONDS
        );

        return $prices;
    } finally {
        if ($hasLock) {
            heyOgLockRelease(TOKENIZED_STOCKS_RELAY_WALK_LOCK_KEY);
        }
    }
}

/**
 * Posts several JSON-RPC bodies to one endpoint concurrently. Round reads are
 * dominated by network latency, so keeping a group in flight at once stops a
 * long walk from paying one sequential round trip per batch.
 *
 * @param list<array> $bodies
 * @return list<?array>|null Null when the endpoint answered nothing at all.
 */
function stockHttpJsonMulti(string $url, array $bodies): ?array
{
    $multi = curl_multi_init();
    $handles = [];

    foreach ($bodies as $index => $body) {
        $handle = curl_init($url);
        if ($handle === false) {
            continue;
        }

        curl_setopt($handle, CURLOPT_CONNECTTIMEOUT, TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS);
        curl_setopt($handle, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($handle, CURLOPT_TIMEOUT, TOKENIZED_STOCKS_TIMEOUT_SECONDS);
        curl_setopt($handle, CURLOPT_HTTPHEADER, ['Accept: application/json', 'Content-Type: application/json']);
        curl_setopt($handle, CURLOPT_POST, true);
        curl_setopt($handle, CURLOPT_POSTFIELDS, (string) json_encode($body));

        if (defined('CURLOPT_ENCODING')) {
            curl_setopt($handle, CURLOPT_ENCODING, '');
        }

        curl_multi_add_handle($multi, $handle);
        $handles[$index] = $handle;
    }

    if ($handles === []) {
        curl_multi_close($multi);

        return null;
    }

    $running = null;
    do {
        $status = curl_multi_exec($multi, $running);
        if ($status !== CURLM_OK) {
            break;
        }
        if ($running > 0) {
            curl_multi_select($multi, 1.0);
        }
    } while ($running > 0);

    $responses = [];
    $answered = false;
    foreach ($handles as $index => $handle) {
        $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
        $raw = curl_multi_getcontent($handle);
        // Non-2xx = skip this provider for the whole multi batch.
        if ($status < 200 || $status >= 300) {
            $responses[$index] = null;
            curl_multi_remove_handle($multi, $handle);
            continue;
        }

        $decoded = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            $responses[$index] = $decoded;
            $answered = true;
        } else {
            $responses[$index] = null;
        }

        curl_multi_remove_handle($multi, $handle);
    }

    curl_multi_close($multi);

    if (!$answered) {
        return null;
    }

    ksort($responses);

    return array_values($responses);
}

/**
 * Walks the RPC endpoint list from `$startOffset` so retries land on a
 * different endpoint instead of the throttled one.
 *
 * @return array<mixed>|null
 */
function stockRpcCall(array $body, int $startOffset = 0): ?array
{
    $endpoints = stockRpcEndpoints();
    $count = count($endpoints);
    for ($offset = 0; $offset < $count; $offset++) {
        $endpoint = $endpoints[($startOffset + $offset) % $count];
        $payload = stockHttpJson($endpoint, $body);
        if ($payload !== null) {
            return $payload;
        }
    }

    return null;
}

/**
 * Runs a group of JSON-RPC bodies, walking the endpoint list until one answers.
 *
 * @param list<array> $bodies
 * @return list<?array>
 */
function stockRpcCallMulti(array $bodies, int $startOffset = 0): array
{
    if ($bodies === []) {
        return [];
    }

    if (count($bodies) === 1 || !function_exists('curl_multi_init')) {
        $results = [];
        foreach ($bodies as $body) {
            $results[] = stockRpcCall($body, $startOffset);
        }

        return $results;
    }

    $endpoints = stockRpcEndpoints();
    $count = count($endpoints);
    for ($offset = 0; $offset < $count; $offset++) {
        $endpoint = $endpoints[($startOffset + $offset) % $count];
        $payloads = stockHttpJsonMulti($endpoint, $bodies);
        if ($payloads !== null) {
            return $payloads;
        }
    }

    return array_fill(0, count($bodies), null);
}

/**
 * The catalog URL for one page of the walk. Only `page_token` changes between
 * pages; the API rejects a token reused with different parameters.
 */
function stockCatalogPageUrl(?string $pageToken): string
{
    return $pageToken === null || $pageToken === ''
        ? TOKENIZED_STOCKS_CATALOG_URL
        : TOKENIZED_STOCKS_CATALOG_URL . '&page_token=' . rawurlencode($pageToken);
}

/**
 * Every raw listing record, following `next_page_token` until the API omits it.
 * `complete` is false when a page failed or the walk hit its ceiling, so the
 * caller can prefer a stored full catalog over a truncated one.
 *
 * @param (callable(string): ?array)|null $fetch Injected by tests.
 * @return array{complete: bool, tokens: list<mixed>}
 */
function stockReadCatalogPages(?callable $fetch = null): array
{
    $fetch ??= static fn (string $url): ?array => stockHttpJson($url);
    $tokens = [];
    $pageToken = null;

    for ($page = 0; $page < TOKENIZED_STOCKS_CATALOG_MAX_PAGES; $page++) {
        $payload = $fetch(stockCatalogPageUrl($pageToken));
        if (!is_array($payload) || !is_array($payload['tokens'] ?? null)) {
            return ['complete' => false, 'tokens' => $tokens];
        }

        array_push($tokens, ...array_values($payload['tokens']));
        $next = trim((string) ($payload['next_page_token'] ?? ''));
        if ($next === '') {
            return ['complete' => true, 'tokens' => $tokens];
        }

        $pageToken = $next;
    }

    return ['complete' => false, 'tokens' => $tokens];
}

/**
 * Token contract (lowercase) to its Chainlink NAV feed, from Coinbase's
 * `/nav-feeds`. Empty when the read fails, in which case the hand-kept ticker
 * map answers alone.
 *
 * @return array<string, string>
 */
function stockReadNavFeeds(): array
{
    $cached = stockCacheRead('nav_feeds');
    if (is_array($cached)) {
        return $cached;
    }

    $payload = stockHttpJson(TOKENIZED_STOCKS_NAV_FEEDS_URL);
    $feeds = stockParseNavFeeds($payload);

    if ($feeds === []) {
        $stale = stockCacheRead('nav_feeds', true);
        $fallback = is_array($stale) ? $stale : [];
        stockCacheWrite('nav_feeds', $fallback, TOKENIZED_STOCKS_NAV_FEEDS_FAILURE_TTL_SECONDS);

        return $fallback;
    }

    stockCacheWrite('nav_feeds', $feeds, TOKENIZED_STOCKS_NAV_FEEDS_TTL_SECONDS);

    return $feeds;
}

/**
 * Parallel GETs for a handful of JSON URLs. Slots keep input order; a failed
 * or non-2xx request leaves null.
 *
 * @param list<string> $urls
 * @return list<array<mixed>|null>
 */
function stockHttpJsonGetUrls(array $urls): array
{
    if ($urls === []) {
        return [];
    }

    if (!function_exists('curl_multi_init')) {
        return array_map(static fn (string $url): ?array => stockHttpJson($url), $urls);
    }

    $slots = array_fill(0, count($urls), null);
    $multi = curl_multi_init();
    $handles = [];

    foreach ($urls as $index => $url) {
        $handle = curl_init($url);
        if ($handle === false) {
            continue;
        }

        curl_setopt($handle, CURLOPT_CONNECTTIMEOUT, TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS);
        curl_setopt($handle, CURLOPT_HTTPHEADER, ['Accept: application/json']);
        curl_setopt($handle, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($handle, CURLOPT_TIMEOUT, TOKENIZED_STOCKS_TIMEOUT_SECONDS);
        curl_multi_add_handle($multi, $handle);
        $handles[$index] = $handle;
    }

    $running = 0;
    do {
        $status = curl_multi_exec($multi, $running);
        if ($running > 0 && $status === CURLM_OK) {
            curl_multi_select($multi, 1.0);
        }
    } while ($running > 0 && $status === CURLM_OK);

    foreach ($handles as $index => $handle) {
        $code = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
        $raw = curl_multi_getcontent($handle);
        $decoded = $code >= 200 && $code < 300 && is_string($raw) ? json_decode($raw, true) : null;
        $slots[$index] = is_array($decoded) ? $decoded : null;
        curl_multi_remove_handle($multi, $handle);
    }

    curl_multi_close($multi);

    return $slots;
}

function stockPositiveFloatOrNull(mixed $value): ?float
{
    if (!is_numeric($value)) {
        return null;
    }

    $number = (float) $value;

    return is_finite($number) && $number > 0 ? $number : null;
}

function stockIsoDateOrNull(mixed $value): ?string
{
    $text = trim((string) ($value ?? ''));

    return preg_match('/^\d{4}-\d{2}-\d{2}/', $text) === 1 ? $text : null;
}

/**
 * One corporate action in the compact shape the client draws. Takes the detail
 * body when there is one and falls back to the list summary, so a failed
 * detail read still shows the row (without its numbers).
 *
 * @param array<string, mixed> $raw
 * @return array<string, mixed>|null
 */
function stockNormalizeCorporateAction(array $raw): ?array
{
    $id = trim((string) ($raw['id'] ?? ''));
    if (preg_match('/^[0-9a-f-]{36}$/i', $id) !== 1) {
        return null;
    }

    $terms = is_array($raw['terms'] ?? null) ? $raw['terms'] : [];
    $termsType = (string) ($terms['type'] ?? '');
    $description = trim((string) ($raw['description'] ?? ''));

    $type = match (true) {
        str_contains($termsType, 'DIVIDEND') => 'dividend',
        str_contains($termsType, 'SPLIT') => 'split',
        stripos($description, 'dividend') !== false => 'dividend',
        stripos($description, 'split') !== false => 'split',
        default => 'other'
    };

    $status = str_ends_with((string) ($raw['status'] ?? ''), '_APPLIED') ? 'applied' : 'announced';

    $splitNumerator = stockPositiveFloatOrNull($terms['split_ratio_numerator'] ?? null);
    $splitDenominator = stockPositiveFloatOrNull($terms['split_ratio_denominator'] ?? null);
    if (
        $type === 'split'
        && ($splitNumerator === null || $splitDenominator === null)
        && preg_match('/(\d+(?:\.\d+)?)\s*-?\s*for\s*-?\s*(\d+(?:\.\d+)?)/i', $description, $match) === 1
    ) {
        $splitNumerator = stockPositiveFloatOrNull($match[1]);
        $splitDenominator = stockPositiveFloatOrNull($match[2]);
    }

    $txHash = trim((string) ($raw['execution_tx_hash'] ?? $raw['announcement_tx_hash'] ?? ''));

    return [
        'id' => strtolower($id),
        'type' => $type,
        'description' => $description,
        'status' => $status,
        'announcedAt' => trim((string) ($raw['announced_at'] ?? '')) ?: null,
        'appliedAt' => trim((string) ($raw['applied_at'] ?? '')) ?: null,
        'exDate' => stockIsoDateOrNull($terms['ex_date'] ?? null),
        'paymentDate' => stockIsoDateOrNull($terms['payment_date'] ?? null),
        'effectiveDate' => stockIsoDateOrNull($terms['effective_date'] ?? null),
        'dividendPerShare' => stockPositiveFloatOrNull($terms['dividend_rate_per_share'] ?? null),
        'splitNumerator' => $type === 'split' ? $splitNumerator : null,
        'splitDenominator' => $type === 'split' ? $splitDenominator : null,
        'multiplierBefore' => stockPositiveFloatOrNull($raw['multiplier_before'] ?? null),
        'multiplierAfter' => stockPositiveFloatOrNull($raw['multiplier_after'] ?? null),
        'txHash' => preg_match('/^0x[0-9a-fA-F]{64}$/', $txHash) === 1 ? $txHash : null
    ];
}

/**
 * Recent dividends and splits for one catalog symbol, newest first. Null when
 * Coinbase could not be read and nothing was stored; an empty list is a valid
 * "no actions yet" answer.
 *
 * @param (callable(list<string>): list<array<mixed>|null>)|null $fetchMany Injected by tests.
 * @return list<array<string, mixed>>|null
 */
function stockReadCorporateActions(string $symbol, ?callable $fetchMany = null): ?array
{
    $symbol = trim($symbol);
    if ($symbol === '' || preg_match('/^[A-Za-z0-9.]{1,16}$/', $symbol) !== 1) {
        return null;
    }

    $cacheKey = 'corporate_actions:' . strtoupper($symbol);
    $cached = stockCacheRead($cacheKey);
    if (is_array($cached)) {
        return $cached;
    }

    $fetchMany ??= static fn (array $urls): array => stockHttpJsonGetUrls($urls);
    $listUrl = TOKENIZED_STOCKS_CORPORATE_ACTIONS_URL . '?' . http_build_query([
        'page_size' => TOKENIZED_STOCKS_CORPORATE_ACTIONS_LIMIT,
        'ticker' => $symbol
    ]);
    $list = $fetchMany([$listUrl])[0] ?? null;

    if (!is_array($list)) {
        $stale = stockCacheRead($cacheKey, true);
        $fallback = is_array($stale) ? $stale : null;
        if ($fallback !== null) {
            stockCacheWrite($cacheKey, $fallback, TOKENIZED_STOCKS_CORPORATE_ACTIONS_FAILURE_TTL_SECONDS);
        }

        return $fallback;
    }

    $summaries = array_slice(
        array_values(array_filter(
            is_array($list['corporate_actions'] ?? null) ? $list['corporate_actions'] : [],
            'is_array'
        )),
        0,
        TOKENIZED_STOCKS_CORPORATE_ACTIONS_LIMIT
    );

    $details = [];
    $missing = [];
    foreach ($summaries as $index => $summary) {
        $id = strtolower(trim((string) ($summary['id'] ?? '')));
        if (preg_match('/^[0-9a-f-]{36}$/', $id) !== 1) {
            continue;
        }

        $stored = stockCacheRead('corporate_action:' . $id);
        if (is_array($stored)) {
            $details[$index] = $stored;
        } else {
            $missing[$index] = TOKENIZED_STOCKS_CORPORATE_ACTIONS_URL . '/' . rawurlencode($id);
        }
    }

    if ($missing !== []) {
        $bodies = $fetchMany(array_values($missing));
        foreach (array_keys($missing) as $position => $index) {
            $body = $bodies[$position] ?? null;
            if (!is_array($body)) {
                continue;
            }

            $details[$index] = $body;
            if (str_ends_with((string) ($body['status'] ?? ''), '_APPLIED')) {
                stockCacheWrite(
                    'corporate_action:' . strtolower((string) ($body['id'] ?? '')),
                    $body,
                    TOKENIZED_STOCKS_CORPORATE_ACTION_APPLIED_TTL_SECONDS
                );
            }
        }
    }

    $actions = [];
    foreach ($summaries as $index => $summary) {
        $normalized = stockNormalizeCorporateAction($details[$index] ?? $summary);
        if ($normalized !== null) {
            $actions[] = $normalized;
        }
    }

    stockCacheWrite($cacheKey, $actions, TOKENIZED_STOCKS_CORPORATE_ACTIONS_TTL_SECONDS);

    return $actions;
}

/**
 * @param array<string, mixed>|null $payload
 * @return array<string, string>
 */
function stockParseNavFeeds(?array $payload): array
{
    $feeds = [];
    $rows = is_array($payload['nav_feeds'] ?? null) ? $payload['nav_feeds'] : [];

    foreach ($rows as $row) {
        if (!is_array($row)) {
            continue;
        }

        $contract = strtolower(trim((string) ($row['contract_address'] ?? '')));
        $feed = trim((string) ($row['nav_feed_address'] ?? ''));
        if (preg_match('/^0x[0-9a-f]{40}$/', $contract) === 1 && preg_match('/^0x[0-9a-fA-F]{40}$/', $feed) === 1) {
            $feeds[$contract] = $feed;
        }
    }

    return $feeds;
}

/** B20 `PausableFeature.TRANSFER` (0), as Coinbase lists it in `paused_features`. */
const TOKENIZED_STOCKS_PAUSED_FEATURE_TRANSFER = 0;

/** Whether a listing's `paused_features` includes TRANSFER. */
function stockTransferIsPaused(mixed $pausedFeatures): bool
{
    if (!is_array($pausedFeatures)) {
        return false;
    }

    foreach ($pausedFeatures as $feature) {
        if (is_numeric($feature) && (int) $feature === TOKENIZED_STOCKS_PAUSED_FEATURE_TRANSFER) {
            return true;
        }
    }

    return false;
}

/**
 * One listing record as the route's internal token, or null when it lacks a
 * symbol or contract.
 *
 * @param array<string, mixed> $raw
 * @param array<string, string> $navFeeds lowercase contract => feed address
 * @return array<string, mixed>|null
 */
function stockCatalogTokenFromRaw(array $raw, array $navFeeds = []): ?array
{
    $symbol = trim((string) ($raw['symbol'] ?? ''));
    // The listing API can ship an address whose EIP-55 casing does not match
    // its checksum (Base's BIRDc does), which viem rejects on the client and
    // which then fails every call in a multicall batch. Emitting the
    // canonical lowercase form keeps every consumer working.
    $contractAddress = strtolower(trim((string) ($raw['contract_address'] ?? '')));
    if ($symbol === '' || $contractAddress === '') {
        return null;
    }

    $multiplier = is_numeric($raw['multiplier'] ?? null) ? (float) $raw['multiplier'] : null;
    /**
     * `nav_price` is already the price of one token. Coinbase's feed publishes
     * the underlying share price times the multiplier (a total-return value),
     * and `nav_price` mirrors that feed. Multiplying again counted the
     * multiplier twice: SNDKc (multiplier 8) read $5,836 against its own feed
     * and chart at $729.51.
     */
    $navPrice = is_numeric($raw['nav_price'] ?? null) && (float) $raw['nav_price'] > 0
        ? (float) $raw['nav_price']
        : null;
    $feedAddress = $navFeeds[$contractAddress] ?? stockFeedAddressForSymbol($symbol);

    return [
        'contractAddress' => $contractAddress,
        'feedAddress' => $feedAddress,
        'hasSeries' => $feedAddress !== null && $navPrice !== null,
        'iconUrl' => trim((string) ($raw['icon_url'] ?? '')) ?: null,
        'isin' => trim((string) ($raw['isin'] ?? '')) ?: null,
        'multiplier' => $multiplier,
        'name' => trim((string) ($raw['name'] ?? '')) ?: $symbol,
        'navPrice' => $navPrice,
        'navPriceUpdatedAt' => trim((string) ($raw['nav_price_updated_at'] ?? '')) ?: null,
        'symbol' => $symbol,
        // `paused_features` holds B20 `PausableFeature` ordinals; 0 is TRANSFER.
        // A paused transfer reverts every swap leg, so the client must not
        // offer a trade it knows will fail.
        'transferPaused' => stockTransferIsPaused($raw['paused_features'] ?? null),
        'ticker' => stockSymbolToTicker($symbol) ?? strtoupper($symbol),
        'tickerAliases' => stockTickerAliasesForSymbol($symbol),
        'totalSupply' => is_numeric($raw['total_supply'] ?? null) ? (float) $raw['total_supply'] : null
    ];
}

/**
 * Coinbase's long `description` per token, kept apart from the catalog: the
 * catalog is read on every request, and 435 descriptions would add about a
 * megabyte to each of those reads. Only the stock page's server HTML uses it.
 */
const TOKENIZED_STOCKS_DESCRIPTION_MAX_CHARS = 6000;
const TOKENIZED_STOCKS_DESCRIPTIONS_TTL_SECONDS = 7 * 86400;

/** @param list<mixed> $rawTokens */
function stockStoreDescriptions(array $rawTokens): void
{
    $stored = stockCacheRead('descriptions', true);
    // Refreshed at most hourly: the text changes about as often as a listing.
    if (is_array($stored) && time() - (int) ($stored['_at'] ?? 0) < 3600) {
        return;
    }

    $descriptions = ['_at' => time()];
    foreach ($rawTokens as $raw) {
        if (!is_array($raw)) {
            continue;
        }

        $contract = strtolower(trim((string) ($raw['contract_address'] ?? '')));
        $text = trim((string) ($raw['description'] ?? ''));
        if ($contract !== '' && $text !== '') {
            $descriptions[$contract] = mb_substr($text, 0, TOKENIZED_STOCKS_DESCRIPTION_MAX_CHARS);
        }
    }

    stockCacheWrite('descriptions', $descriptions, TOKENIZED_STOCKS_DESCRIPTIONS_TTL_SECONDS);
}

function stockReadDescription(string $contract): ?string
{
    $stored = stockCacheRead('descriptions', true);
    $text = is_array($stored) ? ($stored[strtolower($contract)] ?? null) : null;

    return is_string($text) && $text !== '' ? $text : null;
}

/**
 * True when a NAV's publish time is unknown or past the staleness bound. Feeds
 * hold their last value outside market hours, so the docs ask for a bound
 * before treating `nav_price` as current.
 */
function stockNavPriceIsStale(?string $updatedAt, int $now): bool
{
    $updatedAtUnix = is_string($updatedAt) ? strtotime($updatedAt) : false;

    return $updatedAtUnix === false || ($now - $updatedAtUnix) > TOKENIZED_STOCKS_STALE_AFTER_SECONDS;
}

/**
 * Normalized catalog tokens, reused for one short price window. `nav_price`
 * decides whether a token has a price and whether a Chainlink feed exists for a
 * chart.
 *
 * @return array{symbols: array<string, array<string, mixed>>, tokens: list<array<string, mixed>>}
 */
function stockReadCatalog(bool $allowLongerCache = false): array
{
    $cached = stockCacheRead('catalog');
    if (is_array($cached) && isset($cached['tokens'], $cached['symbols'])) {
        return $cached;
    }

    if ($allowLongerCache) {
        $pickerCached = stockCacheRead('catalog_picker');
        if (is_array($pickerCached) && isset($pickerCached['tokens'], $pickerCached['symbols'])) {
            return $pickerCached;
        }
    }

    $walk = stockReadCatalogPages();
    $navFeeds = stockReadNavFeeds();
    $tokens = [];
    $symbols = [];

    foreach ($walk['tokens'] as $raw) {
        $token = is_array($raw) ? stockCatalogTokenFromRaw($raw, $navFeeds) : null;
        if ($token === null) {
            continue;
        }

        $tokens[] = $token;
        $symbols[strtoupper($token['symbol'])] = $token;
    }

    /**
     * Coinbase answered with no tokens at all, which is a bad minute rather than
     * a market with nothing listed. The stored copy is read back here regardless
     * of age — a slightly old catalog beats none — because an empty one would
     * take every cashtag, card and holding row down with it. A walk that broke
     * after its first page is the same bad minute: a truncated catalog drops
     * holdings and cashtags just as quietly, so the stored copy wins there too
     * when there is one.
     */
    if ($tokens === [] || !$walk['complete']) {
        $stale = stockCacheRead('catalog', true);
        if (is_array($stale) && isset($stale['tokens'], $stale['symbols'])) {
            return $stale;
        }

        if ($tokens === []) {
            return ['symbols' => [], 'tokens' => []];
        }
    }

    // Aliases are written after every real symbol and only into keys still free,
    // so a token Coinbase later lists under an alias' own name is never shadowed.
    foreach ($tokens as $token) {
        foreach ($token['tickerAliases'] ?? [] as $alias) {
            if (!isset($symbols[$alias])) {
                $symbols[$alias] = $token;
            }
        }
    }

    $catalog = ['symbols' => $symbols, 'tokens' => $tokens];
    stockCacheWrite('catalog', $catalog, TOKENIZED_STOCKS_PRICE_TTL_SECONDS);
    stockStoreDescriptions($walk['tokens']);
    // Longer-lived copy for the composer stock picker (`/stocks?fast=1`), which
    // needs the 400+ ticker list quickly without a 1.5s Coinbase round trip every 15s.
    stockCacheWrite('catalog_picker', $catalog, 300);

    return $catalog;
}

/**
 * The list for a page that must not wait on the market: a share picture, a link
 * preview, a topic. The stored copy however old it is, since every look at a
 * price renews it, or a first reading where there is none.
 *
 * @return array{symbols: array<string, array<string, mixed>>, tokens: list<array<string, mixed>>}
 */
function stockReadStoredCatalog(): array
{
    $stored = stockCacheRead('catalog', true);

    return is_array($stored) && isset($stored['tokens'], $stored['symbols'])
        ? $stored
        : stockReadCatalog(true);
}

/**
 * @param array<string, mixed> $catalog
 * @return array<string, mixed>|null
 */
function stockResolveCatalogToken(array $catalog, string $rawToken): ?array
{
    // Callers hand over bare symbols, but request handlers see the cashtag the
    // reader typed (`$TSLAc`). Tolerating the sigil here keeps every entry point
    // resolving instead of silently falling back to the generic page.
    $tokenCandidates = stockCashtagSymbolCandidates(ltrim(trim($rawToken), '$'));

    foreach ($tokenCandidates as $candidate) {
        $token = $catalog['symbols'][$candidate] ?? null;
        if (is_array($token)) {
            return $token;
        }
    }

    return null;
}

/**
 * The feed's newest round, reused for one short price window.
 *
 * This is the value a card prints for a token Coinbase publishes no NAV for, so
 * it moves with the page like every other price; the window is what keeps a
 * reload from paying another `eth_call` for the same answer.
 *
 * @return array{answerHex:string, roundIdHex:string, updatedAt:int}|null
 */
function stockReadLatestRound(string $feedAddress): ?array
{
    $cacheKey = 'latest:' . $feedAddress;
    $cached = stockCacheRead($cacheKey);
    if (is_array($cached)) {
        return $cached;
    }

    $payload = stockRpcCall([
        'id' => 1,
        'jsonrpc' => '2.0',
        'method' => 'eth_call',
        'params' => [
            ['data' => AGGREGATOR_LATEST_ROUND_DATA_SELECTOR, 'to' => $feedAddress],
            'latest'
        ]
    ]);

    $decoded = stockDecodeAggregatorRound($payload['result'] ?? null);
    if ($decoded !== null) {
        stockCacheWrite($cacheKey, $decoded, TOKENIZED_STOCKS_PRICE_TTL_SECONDS);
    }

    return $decoded;
}

/**
 * Average interval between publications, derived from two known rounds. Round
 * ids advance once per update, so the time between them divided by the id gap is
 * the cadence. Feeds differ by ~6x (AAPL publishes ~5 rounds a day, COIN ~30),
 * and a fixed stride tuned for one badly mis-samples the other.
 */
function stockEstimateRoundCadenceMs(?float $latestUpdatedAtMs, ?float $probeUpdatedAtMs, int $offset): float
{
    if ($latestUpdatedAtMs === null || $probeUpdatedAtMs === null || $offset <= 0) {
        return (float) TOKENIZED_STOCKS_DEFAULT_CADENCE_MS;
    }

    $value = ($latestUpdatedAtMs - $probeUpdatedAtMs) / $offset;
    if (!is_finite($value) || $value <= 0) {
        return (float) TOKENIZED_STOCKS_DEFAULT_CADENCE_MS;
    }

    return min((float) STOCK_DAY_MS, max((float) TOKENIZED_STOCKS_MIN_CADENCE_MS, $value));
}

/** Rounds to skip between reads so one read lands per bucket. */
function stockSeriesStrideFor(int $bucketMs, float $cadenceMs): int
{
    return max(1, (int) ceil($bucketMs / max($cadenceMs, 1.0)));
}

/**
 * Number of rounds to actually read for a range, bounded by the window the
 * range charts. A sparse feed (cadence longer than a bucket) would otherwise
 * read `maxBuckets` consecutive rounds and walk far past the range's own window
 * — a quarter-hour `1D` on an 18-hour-cadence feed would fetch three days of
 * history to draw one. Reading only the rounds inside the window keeps the walk
 * proportional to the data that exists.
 */
function stockSeriesReadCountFor(int $bucketMs, int $maxBuckets, int $maxReads, float $cadenceMs): int
{
    $windowMs = $bucketMs * $maxBuckets;
    $roundsInWindow = (int) ceil($windowMs / max($cadenceMs, 1.0));

    return min($maxReads, $maxBuckets, $roundsInWindow);
}

/**
 * Encodes `aggregate3(Call3[])` calldata for the canonical Multicall3 contract.
 * One eth_call returns every `getRoundData` tuple in a single round trip, so a
 * long walk pays one request per bundle instead of one per round.
 *
 * The ABI for an array of structs with a dynamic member layers two offset
 * tables: the array head is `len` followed by one offset per element (relative
 * to the head's first offset word), and each element is `target`,
 * `allowFailure`, then an offset to its own `bytes` blob (relative to the
 * element). `getRoundData` reverts on a missing round, so every call is sent
 * with `allowFailure=true` and decoded as null to be retried.
 *
 * @param string $target Contract each call runs against (the Chainlink feed).
 * @param list<string> $callDatas `0x`-prefixed per-target calldata.
 */
function stockBuildMulticall3Data(string $target, array $callDatas): string
{
    $count = count($callDatas);
    $targetWord = substr(strtolower($target), 2);

    // Each callData blob: a length word followed by the data padded to 32 bytes.
    $blobs = [];
    foreach ($callDatas as $callData) {
        $data = str_starts_with($callData, '0x') ? substr($callData, 2) : $callData;
        $lengthWord = str_pad(dechex(intdiv(strlen($data), 2)), 64, '0', STR_PAD_LEFT);
        $blobs[] = $lengthWord . $data . str_repeat('0', (64 - strlen($data) % 64) % 64);
    }

    // Element region begins after `len` and the `$count` offset words; offsets in
    // the array head are relative to that region, so element 0 starts at count*32.
    $cursor = $count * 32;
    $elements = '';
    $offsets = [];
    foreach ($blobs as $blob) {
        $offsets[] = $cursor;
        // Static part is three words: target, allowFailure=true, blob offset.
        $elements .= str_pad($targetWord, 64, '0', STR_PAD_LEFT)
            . str_pad('1', 64, '0', STR_PAD_LEFT)
            . str_pad(dechex(96), 64, '0', STR_PAD_LEFT)
            . $blob;
        $cursor += 96 + intdiv(strlen($blob), 2);
    }

    $calls = str_pad(dechex($count), 64, '0', STR_PAD_LEFT);
    foreach ($offsets as $offset) {
        $calls .= str_pad(dechex($offset), 64, '0', STR_PAD_LEFT);
    }
    $calls .= $elements;

    return '0x82ad56cb' . str_pad('20', 64, '0', STR_PAD_LEFT) . $calls;
}

/**
 * Decodes an `aggregate3` return value into one slot per call, in order. A call
 * that reverted (success=false) maps to null so the caller can retry it exactly
 * like an empty `eth_call` result. Mirrors the call encoding: the array head is
 * `len` plus one offset per result, and each result is `success` plus an offset
 * to its `bytes` blob.
 *
 * @return list<string|null> `0x`-prefixed return data per call, or null.
 */
function stockDecodeMulticall3Result(string $result, int $expectedCount): array
{
    $hex = str_starts_with($result, '0x') ? substr($result, 2) : $result;
    if (strlen($hex) < 128) {
        return [];
    }

    $arrayOffsetBytes = (int) hexdec(substr($hex, 0, 64));
    $lengthBytes = (int) hexdec(substr($hex, $arrayOffsetBytes * 2, 64));
    $count = min($lengthBytes, $expectedCount);
    $decoded = [];
    $offsetsBlock = $arrayOffsetBytes + 32;

    for ($index = 0; $index < $count; $index++) {
        $elemOffsetBytes = (int) hexdec(substr($hex, ($offsetsBlock + $index * 32) * 2, 64));
        $elemAbsBytes = $offsetsBlock + $elemOffsetBytes;

        $success = hexdec(substr($hex, $elemAbsBytes * 2, 64)) !== 0;
        $dataOffsetBytes = (int) hexdec(substr($hex, ($elemAbsBytes + 32) * 2, 64));
        $dataAbsBytes = $elemAbsBytes + $dataOffsetBytes;

        $dataLengthBytes = (int) hexdec(substr($hex, $dataAbsBytes * 2, 64));
        $data = substr($hex, ($dataAbsBytes + 32) * 2, $dataLengthBytes * 2);

        $decoded[] = $success ? '0x' . $data : null;
    }

    return $decoded;
}

/**
 * Resamples irregular rounds onto a regular grid ending at $endMs.
 *
 * Each bucket carries the last price published at or before its end, so a feed
 * that holds a close overnight draws a flat segment instead of a gap. Buckets
 * older than the first observation are dropped, which is what caps a range to
 * the feed's real history rather than padding the chart with invented data.
 *
 * @param list<array{t:int, v:float}> $rounds
 * @return list<array{t:int, v:float}>
 */
function stockBuildBucketedSeries(array $rounds, int $bucketMs, int $maxBuckets, int $endMs): array
{
    if ($rounds === [] || $bucketMs <= 0 || $maxBuckets <= 0) {
        return [];
    }

    $lastBucketEnd = intdiv($endMs, $bucketMs) * $bucketMs + $bucketMs;
    $firstBucketEnd = $lastBucketEnd - $maxBuckets * $bucketMs;
    $series = [];
    $cursor = 0;
    $count = count($rounds);
    $carried = null;

    for ($bucketEnd = $firstBucketEnd + $bucketMs; $bucketEnd <= $lastBucketEnd; $bucketEnd += $bucketMs) {
        while ($cursor < $count && $rounds[$cursor]['t'] < $bucketEnd) {
            $carried = $rounds[$cursor]['v'];
            $cursor++;
        }

        if ($carried === null) {
            continue;
        }

        $series[] = ['t' => $bucketEnd - $bucketMs, 'v' => $carried];
    }

    return $series;
}

/**
 * Rounds published per bucket, measured once per feed from a single probe round.
 * Cached far longer than a series: cadence is a property of the feed's heartbeat,
 * not of the price.
 */
function stockReadRoundCadenceMs(string $feedAddress, array $latest): float
{
    $cacheKey = 'cadence:' . $feedAddress;
    $cached = stockCacheRead($cacheKey);
    if (is_numeric($cached)) {
        return (float) $cached;
    }

    $cadenceMs = (float) TOKENIZED_STOCKS_DEFAULT_CADENCE_MS;
    $probeRoundIdHex = stockRoundIdAtOffset($latest['roundIdHex'], TOKENIZED_STOCKS_CADENCE_PROBE_OFFSET);

    if ($probeRoundIdHex !== null) {
        $payload = stockRpcCall([
            [
                'id' => 0,
                'jsonrpc' => '2.0',
                'method' => 'eth_call',
                'params' => [
                    ['data' => AGGREGATOR_GET_ROUND_DATA_SELECTOR . $probeRoundIdHex, 'to' => $feedAddress],
                    'latest'
                ]
            ]
        ]);

        $probe = null;
        if (is_array($payload)) {
            foreach ($payload as $item) {
                if (is_array($item) && (int) ($item['id'] ?? -1) === 0) {
                    $probe = stockDecodeAggregatorRound($item['result'] ?? null);
                }
            }
        }

        if (is_array($probe)) {
            $cadenceMs = stockEstimateRoundCadenceMs(
                $latest['updatedAt'] * 1000,
                $probe['updatedAt'] * 1000,
                TOKENIZED_STOCKS_CADENCE_PROBE_OFFSET
            );
        }
    }

    stockCacheWrite($cacheKey, $cadenceMs, TOKENIZED_STOCKS_CADENCE_TTL_SECONDS);

    return $cadenceMs;
}

/**
 * Chainlink round history for one range, resampled onto a fixed cadence, newest
 * points last. Round ids are not contiguous within a phase and rate-limited
 * reads come back empty, so a missing round is skipped rather than treated as
 * the end of history.
 *
 * @return array{changePercent:?float, series:list<array{t:int, v:float}>}
 */
function stockReadSeries(string $feedAddress, string $range, bool $cacheOnly = false): ?array
{
    $plan = STOCK_RANGE_PLANS[$range] ?? STOCK_RANGE_PLANS[TOKENIZED_STOCKS_DEFAULT_RANGE];
    $cacheKey = 'series:' . $feedAddress . ':' . $range;
    $cached = stockCacheRead($cacheKey);
    if (is_array($cached) && isset($cached['series'])) {
        return $cached;
    }

    // The page's own HTML embeds a chart only when one is already stored; a
    // cold oracle walk belongs to the browser's request, not to the TTFB.
    if ($cacheOnly) {
        return null;
    }

    $latest = stockReadLatestRound($feedAddress);
    if ($latest === null) {
        return ['changePercent' => null, 'series' => []];
    }

    $latestPrice = stockAggregatorAnswerToPrice($latest['answerHex']);
    if ($latestPrice === null) {
        return ['changePercent' => null, 'series' => []];
    }

    $cadenceMs = stockReadRoundCadenceMs($feedAddress, $latest);
    $stride = stockSeriesStrideFor($plan['bucketMs'], $cadenceMs);
    $readCount = stockSeriesReadCountFor(
        $plan['bucketMs'],
        $plan['maxBuckets'],
        $plan['maxReads'],
        $cadenceMs
    );

    $pending = [];
    for ($step = 1; $step <= $readCount; $step++) {
        $roundIdHex = stockRoundIdAtOffset($latest['roundIdHex'], $step * $stride);
        if ($roundIdHex === null) {
            break;
        }
        $pending[] = $roundIdHex;
    }

    $observations = [$latest['updatedAt'] * 1000 => $latestPrice];
    $queuedReads = count($pending);
    $recoveredRounds = 0;
    $attempt = 0;

    while ($pending !== [] && $attempt < TOKENIZED_STOCKS_RPC_MAX_ATTEMPTS) {
        $failed = [];
        // One aggregate3 eth_call bundles a batch of getRoundData reads; the
        // bodies stay single-call so `stockRpcCallMulti` walks endpoints and
        // drives them concurrently with curl_multi.
        $chunks = array_chunk($pending, TOKENIZED_STOCKS_MULTICALL_BATCH_SIZE);
        $bodies = [];
        foreach ($chunks as $chunk) {
            $callDatas = array_map(
                static fn (string $roundIdHex): string => AGGREGATOR_GET_ROUND_DATA_SELECTOR . $roundIdHex,
                $chunk
            );

            $bodies[] = [
                'id' => 0,
                'jsonrpc' => '2.0',
                'method' => 'eth_call',
                'params' => [
                    [
                        'data' => stockBuildMulticall3Data($feedAddress, $callDatas),
                        'to' => TOKENIZED_STOCKS_MULTICALL3_ADDRESS
                    ],
                    'latest'
                ]
            ];
        }

        $payloads = stockRpcCallMulti($bodies, $attempt);

        foreach ($chunks as $batchIndex => $chunk) {
            $payload = $payloads[$batchIndex] ?? null;
            $resultHex = is_array($payload) && isset($payload['result']) && is_string($payload['result'])
                ? $payload['result']
                : null;
            $roundTuples = $resultHex === null
                ? []
                : stockDecodeMulticall3Result($resultHex, count($chunk));

            foreach ($chunk as $offset => $entry) {
                $decoded = stockDecodeAggregatorRound($roundTuples[$offset] ?? null);
                if ($decoded === null) {
                    $failed[] = $entry;
                    continue;
                }

                $price = stockAggregatorAnswerToPrice($decoded['answerHex']);
                if ($price !== null) {
                    $observations[$decoded['updatedAt'] * 1000] = $price;
                    $recoveredRounds++;
                }
            }
        }

        $pending = $failed;
        $attempt++;
    }

    ksort($observations);
    $rounds = [];
    foreach ($observations as $timeMs => $price) {
        $rounds[] = ['t' => (int) $timeMs, 'v' => $price];
    }

    // The day change comes from the raw rounds rather than the resampled grid:
    // on a daily grid the newest round lands in both the last and the previous
    // bucket, which reads as a flat 0% on a range that clearly moved.
    $series = stockBuildBucketedSeries(
        $rounds,
        $plan['bucketMs'],
        $plan['maxBuckets'],
        (int) round(microtime(true) * 1000)
    );

    // Every round read came back empty: that is throttling, not a quiet feed.
    // Caching it for the full series TTL would pin a flat chart for minutes, so
    // the short failure TTL lets the next request retry.
    $ttlSeconds = ($queuedReads > 0 && $recoveredRounds === 0)
        ? TOKENIZED_STOCKS_FAILURE_TTL_SECONDS
        : TOKENIZED_STOCKS_SERIES_TTL_SECONDS;

    $payload = [
        'changePercent' => stockComputeSeriesChangePercent($series),
        'series' => $series
    ];

    stockCacheWrite($cacheKey, $payload, $ttlSeconds);

    return $payload;
}

/**
 * Fallback chart for tokens Coinbase publishes no Chainlink feed for (422 of 435
 * at the time of writing). Most of them barely trade on Base, so there is no
 * onchain price history to draw; the only movement that exists is the
 * underlying share's. Yahoo's chart endpoint serves that history without a key.
 * It is unofficial and can change or throttle at any time, so every failure
 * falls back to the card's "no chart" state rather than an error.
 *
 * Token price = share price x multiplier (Base's own definition), so each close
 * is scaled by the token's current multiplier before it is drawn.
 */
const TOKENIZED_STOCKS_YAHOO_CHART_URL = 'https://query1.finance.yahoo.com/v8/finance/chart/';
/** Yahoo answers 429 to curl's default agent; a plain client name is accepted. */
const TOKENIZED_STOCKS_YAHOO_USER_AGENT = 'HeyStocks/1.0';
const TOKENIZED_STOCKS_YAHOO_TIMEOUT_SECONDS = 4;
/**
 * Chart reuse per range: the 1D grid is quarter-hourly, so five minutes; 1W
 * and 1M are drawn from hourly bars, so half an hour loses nothing visible.
 *
 * @var array<string, int>
 */
const TOKENIZED_STOCKS_YAHOO_SERIES_TTL_SECONDS = [
    '1D' => 180,
    '5D' => 900,
    '1M' => 1800,
    // Daily/weekly/monthly closes change at most once a day; an hour keeps today's close current.
    '6M' => 3600,
    'YTD' => 3600,
    '1Y' => 3600,
    '5Y' => 3600,
    'MAX' => 3600
];
/** A miss (unknown ticker, throttle, outage) is re-asked after a few minutes. */
const TOKENIZED_STOCKS_YAHOO_FAILURE_TTL_SECONDS = 180;
/**
 * How far the scaled last close may sit from the token's own price before the
 * series is refused. A ticker that resolves to a different security lands far
 * outside this; a real wrapper tracks its share within a few percent.
 */
const TOKENIZED_STOCKS_YAHOO_MAX_PRICE_GAP = 0.25;
/**
 * Yahoo range and interval per chart range. Each window reaches further back
 * than the range itself so the first bucket carries the previous close over a
 * weekend, exactly as a Chainlink feed holds its last round.
 *
 * @var array<string, array{interval:string, range:string}>
 */
const TOKENIZED_STOCKS_YAHOO_PLANS = [
    '1D' => ['interval' => '5m', 'range' => '5d'],
    '5D' => ['interval' => '30m', 'range' => '1mo'],
    '1M' => ['interval' => '60m', 'range' => '3mo'],
    '6M' => ['interval' => '1d', 'range' => '1y'],
    'YTD' => ['interval' => '1d', 'range' => '1y'],
    '1Y' => ['interval' => '1d', 'range' => '2y'],
    '5Y' => ['interval' => '1wk', 'range' => '10y'],
    'MAX' => ['interval' => '1mo', 'range' => 'max']
];

/** Words a company name carries that say nothing about which company it is. */
const TOKENIZED_STOCKS_NAME_STOPWORDS = [
    'the', 'inc', 'incorporated', 'corp', 'corporation', 'co', 'company', 'plc', 'ltd', 'limited',
    'holdings', 'holding', 'group', 'sa', 'nv', 'ag', 'se', 'adr', 'ads', 'class', 'common', 'stock',
    'shares', 'new', 'de'
];

/** @return list<string> */
function stockCompanyNameWords(string $name): array
{
    $ascii = function_exists('iconv') ? (string) @iconv('UTF-8', 'ASCII//TRANSLIT', $name) : $name;
    $words = preg_split('/[^a-z0-9]+/', strtolower($ascii), -1, PREG_SPLIT_NO_EMPTY) ?: [];

    return array_values(array_filter(
        $words,
        static fn (string $word): bool => !in_array($word, TOKENIZED_STOCKS_NAME_STOPWORDS, true)
    ));
}

/**
 * Whether Yahoo's listing is the company Coinbase tokenized. The ticker alone
 * is not proof, and checking against a DEX quote is worse: thin Base pools
 * quote PMc at $3,074 against a $293 share. Matching names verified 434 of the
 * 435 listed tokens; the last is a rename (General Electric is GE Aerospace),
 * which the initials rule covers.
 */
function stockCompanyNamesMatch(string $coinbaseName, string $yahooLongName, string $yahooShortName = ''): bool
{
    $ours = stockCompanyNameWords($coinbaseName);
    $theirs = array_flip(array_merge(stockCompanyNameWords($yahooLongName), stockCompanyNameWords($yahooShortName)));
    if ($ours === [] || $theirs === []) {
        return false;
    }

    if (isset($theirs[$ours[0]])) {
        return true;
    }

    foreach ($ours as $word) {
        if (strlen($word) > 3 && isset($theirs[$word])) {
            return true;
        }
    }

    $initials = implode('', array_map(static fn (string $word): string => $word[0], $ours));

    return strlen($initials) > 1 && isset($theirs[$initials]);
}

/** Yahoo's symbol for a catalog ticker (`BRK.B` is `BRK-B` there), or null. */
function stockYahooSymbolForTicker(string $ticker): ?string
{
    $upper = strtoupper(trim($ticker));
    if (preg_match('/^[A-Z][A-Z0-9.]{0,9}$/', $upper) !== 1) {
        return null;
    }

    return str_replace('.', '-', $upper);
}

/**
 * Closes from a Yahoo chart payload, scaled to one token, oldest first. Null
 * unless the payload is a USD instrument with at least two closes.
 *
 * @param array<string, mixed>|null $payload
 * @return array{longName: string, rounds: list<array{t:int, v:float}>, shortName: string, symbol: string}|null
 */
function stockParseYahooChart(?array $payload, float $multiplier): ?array
{
    $result = $payload['chart']['result'][0] ?? null;
    if (!is_array($result) || $multiplier <= 0) {
        return null;
    }

    $meta = is_array($result['meta'] ?? null) ? $result['meta'] : [];
    if (strtoupper((string) ($meta['currency'] ?? '')) !== 'USD') {
        return null;
    }

    $times = is_array($result['timestamp'] ?? null) ? $result['timestamp'] : [];
    $closes = $result['indicators']['quote'][0]['close'] ?? null;
    if (!is_array($closes)) {
        return null;
    }

    $rounds = [];
    foreach ($times as $index => $time) {
        $close = $closes[$index] ?? null;
        if (!is_numeric($time) || !is_numeric($close) || (float) $close <= 0) {
            continue;
        }

        $rounds[] = ['t' => (int) $time * 1000, 'v' => round((float) $close * $multiplier, 6)];
    }

    if (count($rounds) < 2) {
        return null;
    }

    usort($rounds, static fn (array $a, array $b): int => $a['t'] <=> $b['t']);

    return [
        'longName' => (string) ($meta['longName'] ?? ''),
        'rounds' => $rounds,
        'shortName' => (string) ($meta['shortName'] ?? ''),
        'symbol' => (string) ($meta['symbol'] ?? '')
    ];
}

/** True when the scaled share price agrees with the token's own price. */
function stockUnderlyingPriceIsPlausible(float $scaledLast, ?float $tokenPrice): bool
{
    if ($scaledLast <= 0) {
        return false;
    }

    if ($tokenPrice === null || $tokenPrice <= 0) {
        return true;
    }

    return abs($scaledLast / $tokenPrice - 1) <= TOKENIZED_STOCKS_YAHOO_MAX_PRICE_GAP;
}

/** @return array<string, mixed>|null */
function stockYahooFetch(string $url): ?array
{
    if (!function_exists('curl_init')) {
        return null;
    }

    $handle = curl_init($url);
    curl_setopt_array($handle, [
        CURLOPT_CONNECTTIMEOUT => TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS,
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => TOKENIZED_STOCKS_YAHOO_TIMEOUT_SECONDS,
        CURLOPT_USERAGENT => TOKENIZED_STOCKS_YAHOO_USER_AGENT
    ]);
    $raw = curl_exec($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    if (!is_string($raw) || $status < 200 || $status >= 300) {
        return null;
    }

    $decoded = json_decode($raw, true);

    return is_array($decoded) ? $decoded : null;
}

/**
 * The underlying share's history for one range, scaled to one token and
 * resampled onto the same grid as a Chainlink chart. Null when Yahoo has no
 * usable answer or the price does not match the token, so the card shows its
 * "no chart" state.
 *
 * @param array<string, mixed> $token
 * @param (callable(string): ?array)|null $fetch Injected by tests.
 * @return array{changePercent:?float, series:list<array{t:int, v:float}>, ticker:string}|null
 */
function stockReadUnderlyingSeries(
    array $token,
    string $range,
    ?float $tokenPrice,
    ?callable $fetch = null,
    bool $cacheOnly = false
): ?array {
    $yahooSymbol = stockYahooSymbolForTicker((string) ($token['ticker'] ?? ''));
    $plan = STOCK_RANGE_PLANS[$range] ?? null;
    $yahooPlan = TOKENIZED_STOCKS_YAHOO_PLANS[$range] ?? null;
    if ($yahooSymbol === null || $plan === null || $yahooPlan === null) {
        return null;
    }

    $multiplier = is_numeric($token['multiplier'] ?? null) && (float) $token['multiplier'] > 0
        ? (float) $token['multiplier']
        : 1.0;
    $cacheKey = 'yahoo_series:' . $yahooSymbol . ':' . $range;

    // A cached `rounds: null` is a remembered miss, so a throttled or unknown
    // ticker is not re-asked on every card render.
    $parsed = null;
    $answered = false;
    if ($fetch === null) {
        $cached = stockCacheRead($cacheKey);
        if (is_array($cached) && array_key_exists('rounds', $cached)) {
            $answered = true;
            $parsed = is_array($cached['rounds']) ? $cached : null;
        }
    }

    if (!$answered) {
        // Paused after a failure: no request, and no remembered miss either, so
        // the chart comes back as soon as the pause ends.
        if ($cacheOnly || ($fetch === null && stockYahooInBackoff())) {
            return null;
        }

        $url = TOKENIZED_STOCKS_YAHOO_CHART_URL . rawurlencode($yahooSymbol)
            . '?interval=' . $yahooPlan['interval'] . '&range=' . $yahooPlan['range'];
        $payload = ($fetch ?? static fn (string $target): ?array => stockYahooFetch($target))($url);
        // Unscaled closes are cached, so a multiplier change applies on the next
        // read instead of after the cache window.
        $parsed = stockParseYahooChart($payload, 1.0);

        if ($fetch === null) {
            if ($payload === null) {
                stockYahooRecordFailure();
            }
            stockCacheWrite(
                $cacheKey,
                $parsed ?? ['rounds' => null],
                $parsed === null
                    ? TOKENIZED_STOCKS_YAHOO_FAILURE_TTL_SECONDS
                    : (TOKENIZED_STOCKS_YAHOO_SERIES_TTL_SECONDS[$range] ?? 300)
            );
        }
    }

    if (
        $parsed === null
        || !stockCompanyNamesMatch((string) ($token['name'] ?? ''), $parsed['longName'] ?? '', $parsed['shortName'] ?? '')
    ) {
        return null;
    }

    $rounds = array_map(
        static fn (array $round): array => ['t' => (int) $round['t'], 'v' => round((float) $round['v'] * $multiplier, 6)],
        $parsed['rounds']
    );
    $nowMs = (int) round(microtime(true) * 1000);
    $series = stockBuildBucketedSeries(
        $rounds,
        $plan['bucketMs'],
        stockRangeBucketCount($range, $plan, $nowMs),
        $nowMs
    );
    $last = $series === [] ? 0.0 : (float) $series[count($series) - 1]['v'];

    if (count($series) < 2 || !stockUnderlyingPriceIsPlausible($last, $tokenPrice)) {
        return null;
    }

    return [
        'changePercent' => stockComputeSeriesChangePercent($series),
        'series' => $series,
        'ticker' => $parsed['symbol'] !== '' ? str_replace('-', '.', $parsed['symbol']) : (string) $token['ticker']
    ];
}

/**
 * Yahoo's `spark` endpoint prices up to 20 tickers per request without a key
 * (its `quote` endpoint now answers 401). It is the second price source after a
 * Coinbase NAV, mirroring the chart order: the share's last price times the
 * multiplier is the token's reference value by Base's own definition.
 */
const TOKENIZED_STOCKS_YAHOO_SPARK_URL = 'https://query1.finance.yahoo.com/v7/finance/spark';
const TOKENIZED_STOCKS_YAHOO_SPARK_BATCH = 20;
const TOKENIZED_STOCKS_YAHOO_SPARK_CONCURRENCY = 6;
/**
 * How the Yahoo load stays small. One catalog refresh is 22 spark requests, so:
 *
 * - each ticker's answer is reused for a minute while its market is trading,
 *   and for fifteen once its last trade is half an hour old (nights, weekends,
 *   holidays), when the price cannot move anyway;
 * - a ticker Yahoo does not know is remembered for fifteen minutes;
 * - one PHP worker refreshes at a time; the rest serve the stored answers
 *   instead of sending the same 22 requests in parallel;
 * - a failed or throttled request pauses every Yahoo read (prices and charts)
 *   with a doubling backoff, so a 429 is never answered with more traffic.
 *
 * Steady state is at most 22 requests a minute during US market hours and 22
 * every fifteen minutes outside them, however many people are reading.
 */
const TOKENIZED_STOCKS_YAHOO_PRICE_TTL_SECONDS = 60;
const TOKENIZED_STOCKS_YAHOO_CLOSED_TTL_SECONDS = 900;
/** A last trade older than this means the market is closed for that ticker. */
const TOKENIZED_STOCKS_YAHOO_CLOSED_AFTER_SECONDS = 1800;
const TOKENIZED_STOCKS_YAHOO_MISS_TTL_SECONDS = 900;
/** The stored per-ticker map outlives every entry in it. */
const TOKENIZED_STOCKS_YAHOO_PRICE_STORE_TTL_SECONDS = 86400;
const TOKENIZED_STOCKS_YAHOO_LOCK_KEY = 'yahoo_prices_refresh';
const TOKENIZED_STOCKS_YAHOO_LOCK_TTL_SECONDS = 20;
/**
 * A worker that finds the lock held waits this long, and only when the store
 * has nothing for it yet (the first read after a deploy). A cold refresh takes
 * about two seconds; giving up sooner sent waiting workers into the ten-second
 * Relay walk instead.
 */
const TOKENIZED_STOCKS_YAHOO_LOCK_WAIT_SECONDS = 5.0;
const TOKENIZED_STOCKS_YAHOO_BACKOFF_BASE_SECONDS = 60;
const TOKENIZED_STOCKS_YAHOO_BACKOFF_MAX_SECONDS = 900;
/** Daily closes for the sparkline: five trading days cover the last week. */
const TOKENIZED_STOCKS_YAHOO_SPARK_RANGE = '5d';

/**
 * Last USD price per Yahoo symbol from a spark payload. Symbols Yahoo did not
 * answer, or answered in another currency, are left out.
 *
 * @param array<string, mixed>|null $payload
 * @return array<string, array{changePercent: ?float, closes: list<array{0:int, 1:float}>, longName: string, price: float, shortName: string, updatedAt: ?int}>
 */
function stockParseYahooSpark(?array $payload): array
{
    $prices = [];
    $results = $payload['spark']['result'] ?? null;
    if (!is_array($results)) {
        return $prices;
    }

    foreach ($results as $result) {
        $meta = is_array($result) ? ($result['response'][0]['meta'] ?? null) : null;
        if (!is_array($meta) || strtoupper((string) ($meta['currency'] ?? '')) !== 'USD') {
            continue;
        }

        $symbol = strtoupper(trim((string) ($result['symbol'] ?? $meta['symbol'] ?? '')));
        $price = $meta['regularMarketPrice'] ?? null;
        if ($symbol === '' || !is_numeric($price) || (float) $price <= 0) {
            continue;
        }

        $closes = [];
        $times = $result['response'][0]['timestamp'] ?? [];
        $values = $result['response'][0]['indicators']['quote'][0]['close'] ?? [];
        if (is_array($times) && is_array($values)) {
            foreach ($times as $index => $closeTime) {
                $close = $values[$index] ?? null;
                if (is_numeric($closeTime) && is_numeric($close) && (float) $close > 0) {
                    $closes[] = [(int) $closeTime, round((float) $close, 6)];
                }
            }
        }

        $time = $meta['regularMarketTime'] ?? null;
        $change = $meta['regularMarketChangePercent'] ?? null;
        $positive = static fn (mixed $value): ?float => is_numeric($value) && (float) $value > 0
            ? round((float) $value, 6)
            : null;
        $prices[$symbol] = [
            'changePercent' => is_numeric($change) ? round((float) $change, 2) : null,
            'closes' => $closes,
            'dayHigh' => $positive($meta['regularMarketDayHigh'] ?? null),
            'dayLow' => $positive($meta['regularMarketDayLow'] ?? null),
            'yearHigh' => $positive($meta['fiftyTwoWeekHigh'] ?? null),
            'yearLow' => $positive($meta['fiftyTwoWeekLow'] ?? null),
            'longName' => (string) ($meta['longName'] ?? ''),
            'price' => (float) $price,
            'shortName' => (string) ($meta['shortName'] ?? ''),
            'updatedAt' => is_numeric($time) ? (int) $time : null
        ];
    }

    return $prices;
}

/**
 * GETs JSON URLs (Yahoo, DexScreener) a few at a time. Each slot is the decoded payload, or null
 * when that request failed.
 *
 * @param list<string> $urls
 * @return list<array<string, mixed>|null>
 */
function stockYahooFetchMany(array $urls): array
{
    if ($urls === [] || !function_exists('curl_multi_init')) {
        return array_map(static fn (string $url): ?array => stockYahooFetch($url), $urls);
    }

    $results = array_fill(0, count($urls), null);
    foreach (array_chunk($urls, TOKENIZED_STOCKS_YAHOO_SPARK_CONCURRENCY, true) as $wave) {
        $multi = curl_multi_init();
        $handles = [];
        foreach ($wave as $index => $url) {
            $handle = curl_init($url);
            curl_setopt_array($handle, [
                CURLOPT_CONNECTTIMEOUT => TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS,
                CURLOPT_HTTPHEADER => ['Accept: application/json'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => TOKENIZED_STOCKS_YAHOO_TIMEOUT_SECONDS,
                CURLOPT_USERAGENT => TOKENIZED_STOCKS_YAHOO_USER_AGENT
            ]);
            curl_multi_add_handle($multi, $handle);
            $handles[$index] = $handle;
        }

        do {
            $status = curl_multi_exec($multi, $running);
            if ($running > 0) {
                curl_multi_select($multi, 1.0);
            }
        } while ($running > 0 && $status === CURLM_OK);

        foreach ($handles as $index => $handle) {
            $raw = curl_multi_getcontent($handle);
            $code = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
            curl_multi_remove_handle($multi, $handle);
            $decoded = is_string($raw) && $code >= 200 && $code < 300 ? json_decode($raw, true) : null;
            $results[$index] = is_array($decoded) ? $decoded : null;
        }

        curl_multi_close($multi);
    }

    return $results;
}

/** True while a failed read has paused every request to `$upstream`. */
function stockUpstreamInBackoff(string $upstream, ?int $now = null): bool
{
    $backoff = stockCacheRead($upstream . '_backoff', true);

    return is_array($backoff) && (int) ($backoff['until'] ?? 0) > ($now ?? time());
}

/** Starts or doubles the pause on `$upstream` after a failed or throttled request. */
function stockUpstreamRecordFailure(string $upstream, ?int $now = null): void
{
    $now ??= time();
    $previous = stockCacheRead($upstream . '_backoff', true);
    $step = is_array($previous) ? min((int) ($previous['step'] ?? 0) + 1, 8) : 0;
    $seconds = min(TOKENIZED_STOCKS_YAHOO_BACKOFF_BASE_SECONDS * (2 ** $step), TOKENIZED_STOCKS_YAHOO_BACKOFF_MAX_SECONDS);
    // The step survives a while after the pause so repeated failures keep
    // doubling, and resets once the host has been healthy for a full max window.
    stockCacheWrite($upstream . '_backoff', ['step' => $step, 'until' => $now + $seconds], $seconds + TOKENIZED_STOCKS_YAHOO_BACKOFF_MAX_SECONDS);
}

function stockYahooInBackoff(?int $now = null): bool
{
    return stockUpstreamInBackoff('yahoo', $now);
}

function stockYahooRecordFailure(?int $now = null): void
{
    stockUpstreamRecordFailure('yahoo', $now);
}

/**
 * Seconds a stored ticker answer stays fresh: a minute while it trades, fifteen
 * once its last trade is old (market closed) or when Yahoo did not know it.
 *
 * @param array<string, mixed> $entry
 */
function stockYahooEntryTtl(array $entry, int $now): int
{
    if (($entry['p'] ?? null) === null) {
        return TOKENIZED_STOCKS_YAHOO_MISS_TTL_SECONDS;
    }

    $lastTrade = $entry['t'] ?? null;

    return is_numeric($lastTrade) && $now - (int) $lastTrade > TOKENIZED_STOCKS_YAHOO_CLOSED_AFTER_SECONDS
        ? TOKENIZED_STOCKS_YAHOO_CLOSED_TTL_SECONDS
        : TOKENIZED_STOCKS_YAHOO_PRICE_TTL_SECONDS;
}

/**
 * The last week of daily closes, scaled to one token, oldest first and ending
 * with `$current`. A close from the current session is replaced by `$current`
 * rather than drawn twice.
 *
 * @param list<array{0:int, 1:float}> $closes
 * @return list<float>
 */
function stockYahooSparkPoints(array $closes, float $multiplier, float $current, ?int $lastTrade, int $now): array
{
    $points = [];
    $sessionDay = $lastTrade !== null ? gmdate('Ymd', $lastTrade) : null;
    foreach ($closes as [$time, $close]) {
        if ($now - $time > TOKENIZED_STOCKS_SPARK_DAYS * 86400 || gmdate('Ymd', $time) === $sessionDay) {
            continue;
        }
        $points[] = round($close * $multiplier, 6);
    }
    $points[] = round($current, 6);

    return $points;
}

/**
 * The share's day and 52-week range and its previous close, scaled to one
 * token. The previous close is the last daily close from before the session
 * the latest trade belongs to. Fields Yahoo did not send stay null.
 *
 * @param array<string, mixed> $entry
 * @param list<array{0:int, 1:float}> $closes
 * @return array{dayHigh: ?float, dayLow: ?float, previousClose: ?float, yearHigh: ?float, yearLow: ?float}
 */
function stockYahooStats(array $entry, array $closes, float $multiplier, ?int $lastTrade): array
{
    $scale = static fn (mixed $value): ?float => is_numeric($value) && (float) $value > 0
        ? round((float) $value * $multiplier, 6)
        : null;
    $sessionDay = $lastTrade !== null ? gmdate('Ymd', $lastTrade) : null;
    $previousClose = null;
    foreach ($closes as [$time, $close]) {
        if (gmdate('Ymd', (int) $time) !== $sessionDay) {
            $previousClose = $close;
        }
    }

    return [
        'dayHigh' => $scale($entry['dh'] ?? null),
        'dayLow' => $scale($entry['dl'] ?? null),
        'previousClose' => $scale($previousClose),
        'yearHigh' => $scale($entry['yh'] ?? null),
        'yearLow' => $scale($entry['yl'] ?? null)
    ];
}

/**
 * Asks Yahoo about the stale tickers and merges the answers into the store.
 * Runs under the refresh lock; the store is re-read inside it so two writers
 * never drop each other's entries.
 *
 * @param list<string> $symbols
 * @param array<string, mixed> $store
 * @param callable(list<string>): list<array<string, mixed>|null> $fetchMany
 * @return array<string, mixed> the updated store
 */
function stockYahooRefresh(array $symbols, array $store, callable $fetchMany, int $now, bool $persist): array
{
    $chunks = array_chunk($symbols, TOKENIZED_STOCKS_YAHOO_SPARK_BATCH);
    $urls = array_map(
        static fn (array $chunk): string => TOKENIZED_STOCKS_YAHOO_SPARK_URL
            . '?symbols=' . rawurlencode(implode(',', $chunk))
            . '&range=' . TOKENIZED_STOCKS_YAHOO_SPARK_RANGE . '&interval=1d',
        $chunks
    );
    $payloads = $fetchMany($urls);
    $failed = false;

    foreach ($chunks as $index => $chunk) {
        $payload = $payloads[$index] ?? null;
        // A failed request says nothing about its tickers: keep what was
        // known rather than recording every one of them as a miss.
        if (!is_array($payload)) {
            $failed = true;
            continue;
        }

        $parsed = stockParseYahooSpark($payload);
        foreach ($chunk as $symbol) {
            $hit = $parsed[$symbol] ?? null;
            $store[$symbol] = [
                'at' => $now,
                'c' => $hit['changePercent'] ?? null,
                'dh' => $hit['dayHigh'] ?? null,
                'dl' => $hit['dayLow'] ?? null,
                'yh' => $hit['yearHigh'] ?? null,
                'yl' => $hit['yearLow'] ?? null,
                'k' => $hit['closes'] ?? [],
                'n' => $hit['longName'] ?? '',
                'p' => $hit['price'] ?? null,
                's' => $hit['shortName'] ?? '',
                't' => $hit['updatedAt'] ?? null
            ];
        }
    }

    if ($persist) {
        stockCacheWrite('yahoo_prices', $store, TOKENIZED_STOCKS_YAHOO_PRICE_STORE_TTL_SECONDS);
        if ($failed) {
            stockYahooRecordFailure($now);
        }
    }

    return $store;
}

/**
 * Yahoo prices for catalog tokens, scaled to one token, with the day's change
 * and a week of daily closes. Entries are reused per
 * `stockYahooEntryTtl`; `$cacheOnly` never goes upstream (the fast picker
 * path), and neither does a worker that finds the refresh lock held or Yahoo
 * paused after a failure. A listing whose company name does not match the
 * token's is dropped as a ticker collision.
 *
 * @param list<array<string, mixed>> $tokens
 * @param (callable(list<string>): list<array<string, mixed>|null>)|null $fetchMany Injected by tests.
 * @return array<string, array{change24h: ?float, price: float, spark7d: list<float>, updatedAt: ?int}> lowercase contract => price
 */
function stockReadYahooPrices(
    array $tokens,
    bool $cacheOnly = false,
    ?callable $fetchMany = null,
    ?int $now = null
): array {
    $now ??= time();
    $persist = $fetchMany === null;
    $store = $persist ? stockCacheRead('yahoo_prices', true) : [];
    $store = is_array($store) ? $store : [];

    $symbolFor = [];
    foreach ($tokens as $token) {
        $symbol = stockYahooSymbolForTicker((string) ($token['ticker'] ?? ''));
        if ($symbol !== null) {
            $symbolFor[strtolower((string) $token['contractAddress'])] = $symbol;
        }
    }

    $staleSymbols = static function (array $store) use ($symbolFor, $now): array {
        $stale = [];
        foreach (array_unique(array_values($symbolFor)) as $symbol) {
            $entry = $store[$symbol] ?? null;
            if (!is_array($entry) || $now - (int) ($entry['at'] ?? 0) > stockYahooEntryTtl($entry, $now)) {
                $stale[] = $symbol;
            }
        }

        return $stale;
    };

    $stale = $cacheOnly ? [] : $staleSymbols($store);
    if ($stale !== [] && !($persist && stockYahooInBackoff($now))) {
        $fetch = $fetchMany ?? static fn (array $targets): array => stockYahooFetchMany($targets);

        if (!$persist) {
            $store = stockYahooRefresh($stale, $store, $fetch, $now, false);
        } else {
            $lock = heyOgLockAcquireState(TOKENIZED_STOCKS_YAHOO_LOCK_KEY, TOKENIZED_STOCKS_YAHOO_LOCK_TTL_SECONDS);
            if ($lock === 'held') {
                // Another worker is refreshing. Serve what is stored; wait
                // briefly only when there is nothing at all to serve yet.
                $missing = static fn (array $current): bool => array_filter(
                    array_values($symbolFor),
                    static fn (string $symbol): bool => !isset($current[$symbol])
                ) !== [];
                $waitUntil = microtime(true) + TOKENIZED_STOCKS_YAHOO_LOCK_WAIT_SECONDS;
                while ($missing($store) && microtime(true) < $waitUntil) {
                    usleep(150000);
                    $shared = stockCacheRead('yahoo_prices', true);
                    $store = is_array($shared) ? $shared : $store;
                }
            } else {
                try {
                    // Re-read inside the lock: the previous holder may have
                    // just answered some of these.
                    $fresh = stockCacheRead('yahoo_prices', true);
                    $store = is_array($fresh) ? $fresh : $store;
                    $stillStale = $staleSymbols($store);
                    if ($stillStale !== []) {
                        $store = stockYahooRefresh($stillStale, $store, $fetch, $now, true);
                    }
                } finally {
                    if ($lock === 'acquired') {
                        heyOgLockRelease(TOKENIZED_STOCKS_YAHOO_LOCK_KEY);
                    }
                }
            }
        }
    }

    $byContract = [];
    foreach ($tokens as $token) {
        $byContract[strtolower((string) $token['contractAddress'])] = $token;
    }

    $prices = [];
    foreach ($symbolFor as $contract => $symbol) {
        $entry = $store[$symbol] ?? [];
        $sharePrice = $entry['p'] ?? null;
        $token = $byContract[$contract];
        if (
            !is_numeric($sharePrice)
            || (float) $sharePrice <= 0
            || !stockCompanyNamesMatch((string) ($token['name'] ?? ''), (string) ($entry['n'] ?? ''), (string) ($entry['s'] ?? ''))
        ) {
            continue;
        }

        $multiplier = is_numeric($token['multiplier'] ?? null) && (float) $token['multiplier'] > 0
            ? (float) $token['multiplier']
            : 1.0;
        $tokenPrice = round((float) $sharePrice * $multiplier, 6);
        $updatedAt = is_numeric($entry['t'] ?? null) ? (int) $entry['t'] : null;
        $closes = is_array($entry['k'] ?? null) ? $entry['k'] : [];

        $prices[$contract] = [
            'change24h' => is_numeric($entry['c'] ?? null) ? (float) $entry['c'] : null,
            'price' => $tokenPrice,
            'spark7d' => stockYahooSparkPoints($closes, $multiplier, $tokenPrice, $updatedAt, $now),
            'stats' => stockYahooStats($entry, $closes, $multiplier, $updatedAt),
            'updatedAt' => $updatedAt
        ];
    }

    return $prices;
}

/**
 * Pool depth, DEX price, 24h volume and Relay routability per tokenized stock,
 * read from the Supabase table `tokenized_stock_markets`.
 *
 * The table is the one source of truth: the `stock-markets-scan` function
 * fills it every minute from DexScreener and Relay, and keeps the last answer
 * when a source throttles. Every PHP host reads the same rows, so the
 * "Buyable on Hey" count is the same for every reader and every load. (It used
 * to come from each host's own disk cache and a $100 pool floor, and jumped
 * between 53 and 130.)
 *
 * The disk copy below is only a short mirror so a catalog read does not ask
 * Supabase every time; when Supabase cannot be reached the last copy is served.
 */
const TOKENIZED_STOCKS_MARKETS_CACHE_KEY = 'markets_table_v1';
const TOKENIZED_STOCKS_MARKETS_TTL_SECONDS = 60;
/** Last good copy kept for a Supabase outage. */
const TOKENIZED_STOCKS_MARKETS_STORE_TTL_SECONDS = 86400;
const TOKENIZED_STOCKS_MARKETS_TIMEOUT_SECONDS = 4;

/**
 * Rows of the Supabase table keyed by lowercase contract.
 *
 * @param list<array<string, mixed>>|null $rows
 * @return array<string, array{l: ?float, p: ?float, v: ?float, r: ?bool}>
 */
function stockMarketsFromRows(?array $rows): array
{
    $markets = [];
    if (!is_array($rows)) {
        return $markets;
    }
    $number = static fn (mixed $value): ?float => is_numeric($value) ? (float) $value : null;
    foreach ($rows as $row) {
        if (!is_array($row)) {
            continue;
        }
        $contract = strtolower(trim((string) ($row['contract_address'] ?? '')));
        if ($contract === '') {
            continue;
        }
        $markets[$contract] = [
            // A pool depth only counts once DexScreener has answered for it.
            'l' => ($row['liquidity_checked_at'] ?? null) !== null ? $number($row['liquidity_usd'] ?? null) : null,
            'p' => $number($row['price_usd'] ?? null),
            'v' => $number($row['volume_24h_usd'] ?? null),
            'r' => is_bool($row['relay_routable'] ?? null) ? $row['relay_routable'] : null
        ];
    }

    return $markets;
}

/** @return list<array<string, mixed>>|null Null when Supabase did not answer. */
function stockFetchMarketsTable(): ?array
{
    if (!function_exists('heyPublicEnv')) {
        require_once __DIR__ . '/publicSidebar.inc.php';
    }
    $url = heyPublicEnv('VITE_SUPABASE_URL');
    $key = heyPublicEnv('VITE_SUPABASE_ANON_KEY');
    if ($url === '' || $key === '' || !str_starts_with($url, 'https://') || !function_exists('curl_init')) {
        return null;
    }

    $handle = curl_init(
        rtrim($url, '/') . '/rest/v1/tokenized_stock_markets'
        . '?select=contract_address,liquidity_usd,price_usd,volume_24h_usd,liquidity_checked_at,relay_routable'
    );
    if ($handle === false) {
        return null;
    }
    curl_setopt($handle, CURLOPT_CONNECTTIMEOUT, TOKENIZED_STOCKS_CONNECT_TIMEOUT_SECONDS);
    curl_setopt($handle, CURLOPT_TIMEOUT, TOKENIZED_STOCKS_MARKETS_TIMEOUT_SECONDS);
    curl_setopt($handle, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($handle, CURLOPT_HTTPHEADER, [
        'Accept: application/json',
        'apikey: ' . $key,
        'Authorization: Bearer ' . $key,
        // The catalog is ~500 rows; the default page is 1000, ask for more anyway.
        'Range: 0-4999'
    ]);
    if (defined('CURLOPT_ENCODING')) {
        curl_setopt($handle, CURLOPT_ENCODING, '');
    }
    $raw = curl_exec($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
    if ($status < 200 || $status >= 300 || !is_string($raw)) {
        return null;
    }
    $decoded = json_decode($raw, true);

    return is_array($decoded) && array_is_list($decoded) ? $decoded : null;
}

/**
 * The table, mirrored on disk for a minute. `$cacheOnly` never asks Supabase.
 *
 * @param (callable(): (list<array<string, mixed>>|null))|null $fetch Injected by tests.
 * @return array<string, array{l: ?float, p: ?float, v: ?float, r: ?bool}>
 */
function stockReadMarkets(bool $cacheOnly = false, ?callable $fetch = null): array
{
    static $memo = null;
    if ($fetch === null && $memo !== null) {
        return $memo;
    }

    if ($fetch === null) {
        $fresh = stockCacheRead(TOKENIZED_STOCKS_MARKETS_CACHE_KEY);
        if (is_array($fresh)) {
            return $memo = $fresh;
        }
    }

    $rows = $cacheOnly ? null : ($fetch ?? 'stockFetchMarketsTable')();
    if ($rows !== null) {
        $markets = stockMarketsFromRows($rows);
        if ($fetch === null) {
            stockCacheWrite(TOKENIZED_STOCKS_MARKETS_CACHE_KEY, $markets, TOKENIZED_STOCKS_MARKETS_TTL_SECONDS);
            // A second key outlives the mirror so an outage still has an answer.
            stockCacheWrite(TOKENIZED_STOCKS_MARKETS_CACHE_KEY . '_last', $markets, TOKENIZED_STOCKS_MARKETS_STORE_TTL_SECONDS);
            $memo = $markets;
        }

        return $markets;
    }

    if ($fetch !== null) {
        return [];
    }
    $last = stockCacheRead(TOKENIZED_STOCKS_MARKETS_CACHE_KEY . '_last', true);

    return is_array($last) ? $last : [];
}

/**
 * Multi-source liquidity fallback for newly launched Base iShares ETFs:
 * GeckoTerminal indexes Aerodrome and Uniswap v4 pools before DexScreener.
 * Cached for 5 minutes so normal catalog reads pay zero extra latency.
 *
 * @return array<string, float> lowercased contract -> reserve USD
 */
function stockReadGeckoTerminalEtfLiquidity(): array
{
    static $memo = null;
    if ($memo !== null) {
        return $memo;
    }

    $cacheKey = 'stocks_gt_etf_liq_v1';
    $cached = stockCacheRead($cacheKey);
    if (is_array($cached)) {
        return $memo = $cached;
    }

    $contracts = [
        '0xb200000000000000000000edd89a22daa6fc7810', // IVVc
        '0xb20000000000000000000054e32549296d805cb2', // IQQc
        '0xb2000000000000000000001462e04dd600c172fe', // IEFAc
        '0xb200000000000000000000e8b282538c6cdebdd7', // IEMGc
        '0xb200000000000000000000efd976d1442314ec82', // SOXXc
        '0xb200000000000000000000568e6b6a8096aa847c', // ARTYc
        '0xb200000000000000000000363b5ec76c4eddd308', // IAUc
        '0xb2000000000000000000007a1715f7c6cba6a3d9', // SLVc
        '0xb2000000000000000000007f82332a8339284597', // SGOVc
        '0xb20000000000000000000062f9450166b8366f3c', // TLTc
        '0xb20000000000000000000048be148e888f416cb7'  // IBITc
    ];

    $result = [];
    if (function_exists('curl_init')) {
        $handle = curl_init(
            'https://api.geckoterminal.com/api/v2/networks/base/tokens/multi/' . implode(',', $contracts)
        );
        if ($handle !== false) {
            curl_setopt($handle, CURLOPT_CONNECTTIMEOUT, 2);
            curl_setopt($handle, CURLOPT_TIMEOUT, 3);
            curl_setopt($handle, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($handle, CURLOPT_HTTPHEADER, ['Accept: application/json']);
            $raw = curl_exec($handle);
            $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
            if ($status >= 200 && $status < 300 && is_string($raw)) {
                $decoded = json_decode($raw, true);
                foreach (($decoded['data'] ?? []) as $item) {
                    if (!is_array($item)) {
                        continue;
                    }
                    $attrs = is_array($item['attributes'] ?? null) ? $item['attributes'] : [];
                    $addr = strtolower(trim((string) ($attrs['address'] ?? '')));
                    $reserve = is_numeric($attrs['total_reserve_in_usd'] ?? null)
                        ? (float) $attrs['total_reserve_in_usd']
                        : 0.0;
                    if ($addr !== '' && $reserve > 0.0) {
                        $result[$addr] = round($reserve, 2);
                    }
                }
            }
        }
    }

    stockCacheWrite($cacheKey, $result, 300);

    return $memo = $result;
}

/**
 * Stored pool depth, DEX price and 24h volume for one contract.
 *
 * @return array{liquidityUsd: ?float, priceUsd: ?float, volume24hUsd: ?float}
 */
function stockReadMarketData(string $contract): array
{
    $entry = stockReadMarkets()[strtolower($contract)] ?? null;

    return [
        'liquidityUsd' => is_array($entry) ? ($entry['l'] ?? null) : null,
        'priceUsd' => is_array($entry) ? ($entry['p'] ?? null) : null,
        'volume24hUsd' => is_array($entry) ? ($entry['v'] ?? null) : null
    ];
}

/**
 * Whether a catalog row can be traded in Hey: any pool at all, or a route
 * Relay has quoted for a $1 buy. There is no depth floor: a user may want to
 * buy a dollar's worth. Null while neither source has answered.
 */
function stockRowIsTradable(?float $liquidityUsd, ?bool $routable): ?bool
{
    if ($liquidityUsd === null && $routable === null) {
        return null;
    }

    return ($liquidityUsd ?? 0.0) > 0.0 || $routable === true;
}

/**
 * Catalog rows for the wallet / list surfaces — the whole market — or, when
 * `$onlyContracts` is given, just those contracts.
 *
 * Scoping matters for latency, not payload size: the Relay price phase is one
 * upstream call per unpriced contract, so asking about the two symbols in a post
 * costs two calls instead of a walk over the whole catalog. A post embed only
 * has to recognise its cashtags, and blocking that on the market-wide price scan
 * put seconds in front of the card.
 *
 * Prices stay in a scoped response on purpose: most of the catalog has no
 * Coinbase NAV, and its only display price is the Relay quote, so a row without
 * one would leave the card claiming it has no price at all.
 *
 * @param list<string>|null $onlyContracts Null for the whole catalog.
 * @return list<array<string, mixed>>
 */
/**
 * Price history the upstream sources do not publish.
 *
 * Coinbase lists a NAV and Relay a spot price, and neither keeps history (the
 * Chainlink series covers 13 tickers). So the full catalog read records one
 * snapshot per UTC hour in the disk cache, and the catalog answers a 24-hour
 * change and a week of daily points from those snapshots once enough of them
 * exist. Until then the fields are simply absent and the client shows nothing.
 */
const TOKENIZED_STOCKS_SNAPSHOT_SECONDS = 3600;
const TOKENIZED_STOCKS_SNAPSHOT_RETAIN_SECONDS = 8 * 86400;
/** A snapshot within this many hours of the asked time stands in for it. */
const TOKENIZED_STOCKS_SNAPSHOT_TOLERANCE_HOURS = 2;
const TOKENIZED_STOCKS_SPARK_DAYS = 7;
/** Fewer points than this is not a line worth drawing. */
const TOKENIZED_STOCKS_SPARK_MIN_POINTS = 3;

/**
 * Bumped when the price behind the snapshots changes meaning, so 24h changes
 * and sparklines never compare two different kinds of price.
 *
 * v2: prices moved from Relay/LI.FI DEX quotes to the underlying share (Yahoo)
 *     for 413 tokens. Against the old quotes every one of them read as a
 *     -65% / +61% day (CAKEc, RBLXc) that never happened.
 */
const TOKENIZED_STOCKS_SNAPSHOT_KEY_PREFIX = 'price_snap_v2_';

function stockSnapshotKey(int $unixSeconds): string
{
    $hourStart = intdiv($unixSeconds, TOKENIZED_STOCKS_SNAPSHOT_SECONDS) * TOKENIZED_STOCKS_SNAPSHOT_SECONDS;

    return TOKENIZED_STOCKS_SNAPSHOT_KEY_PREFIX . gmdate('YmdH', $hourStart);
}

/** @var array<string, array<string, float>|null> */
$GLOBALS['stockSnapshotMemo'] = [];

/**
 * @return array<string, float>|null
 */
function stockReadSnapshot(string $key): ?array
{
    if (array_key_exists($key, $GLOBALS['stockSnapshotMemo'])) {
        return $GLOBALS['stockSnapshotMemo'][$key];
    }

    $value = stockCacheRead($key);
    $snapshot = null;

    if (is_array($value)) {
        $snapshot = [];
        foreach ($value as $address => $price) {
            if (is_string($address) && is_numeric($price) && (float) $price > 0) {
                $snapshot[$address] = (float) $price;
            }
        }
    }

    $GLOBALS['stockSnapshotMemo'][$key] = $snapshot;

    return $snapshot;
}

/**
 * Adds this read's prices to the current hour's snapshot. Merging rather than
 * writing once keeps a row the Relay walk only reached on a later read.
 *
 * @param list<array<string, mixed>> $rows
 */
function stockRecordPriceSnapshot(array $rows, int $now): void
{
    $key = stockSnapshotKey($now);
    $snapshot = stockReadSnapshot($key) ?? [];
    $changed = false;

    foreach ($rows as $row) {
        $price = $row['price'] ?? null;
        $address = strtolower((string) ($row['contractAddress'] ?? ''));

        if ($address === '' || (!is_float($price) && !is_int($price)) || $price <= 0) {
            continue;
        }

        if (!isset($snapshot[$address])) {
            $snapshot[$address] = round((float) $price, 6);
            $changed = true;
        }
    }

    if (!$changed) {
        return;
    }

    stockCacheWrite($key, $snapshot, TOKENIZED_STOCKS_SNAPSHOT_RETAIN_SECONDS);
    $GLOBALS['stockSnapshotMemo'][$key] = $snapshot;
}

/**
 * The snapshot nearest to `$unixSeconds`, looking up to the tolerance either
 * side (closest hour first), or null when none was recorded.
 *
 * @return array<string, float>|null
 */
function stockSnapshotNear(int $unixSeconds): ?array
{
    for ($offset = 0; $offset <= TOKENIZED_STOCKS_SNAPSHOT_TOLERANCE_HOURS; $offset++) {
        foreach ($offset === 0 ? [0] : [-$offset, $offset] as $hours) {
            $snapshot = stockReadSnapshot(stockSnapshotKey($unixSeconds + $hours * TOKENIZED_STOCKS_SNAPSHOT_SECONDS));

            if ($snapshot !== null) {
                return $snapshot;
            }
        }
    }

    return null;
}

/**
 * Whether a remembered snapshot is in the same units as the current price.
 *
 * Snapshots written before the NAV fix counted the multiplier twice (SNDKc was
 * stored at 8x), and a fallback quote can briefly land in the wrong unit too.
 * A real tokenized stock does not move fourfold within the week the snapshots
 * cover, so a point that far off is a unit error and is left out rather than
 * drawn as a cliff or a -87% day.
 */
function stockSnapshotIsComparable(float $price, float $reference): bool
{
    if ($price <= 0 || $reference <= 0) {
        return false;
    }

    return max($price, $reference) / min($price, $reference) <= 4;
}

/**
 * Sets `change24h` (percent) and `spark7d` (one price per day, oldest first,
 * ending with the current price) on each row the snapshots can support.
 *
 * @param list<array<string, mixed>> $rows
 * @return list<array<string, mixed>>
 */
function stockAttachPriceHistory(array $rows, int $now): array
{
    $dayAgo = stockSnapshotNear($now - 86400);
    $days = [];
    for ($day = TOKENIZED_STOCKS_SPARK_DAYS; $day >= 1; $day--) {
        $days[] = stockSnapshotNear($now - $day * 86400);
    }

    foreach ($rows as $index => $row) {
        $price = $row['price'] ?? null;
        $address = strtolower((string) ($row['contractAddress'] ?? ''));

        if ((!is_float($price) && !is_int($price)) || $price <= 0 || $address === '') {
            continue;
        }

        // Rows that already carry Yahoo's history keep it.
        if (isset($row['change24h']) || isset($row['spark7d'])) {
            continue;
        }

        $reference = $dayAgo[$address] ?? null;
        if ($reference !== null && stockSnapshotIsComparable((float) $price, $reference)) {
            $rows[$index]['change24h'] = round(((float) $price - $reference) / $reference * 100, 2);
        }

        $points = [];
        foreach ($days as $snapshot) {
            if (isset($snapshot[$address]) && stockSnapshotIsComparable((float) $price, $snapshot[$address])) {
                $points[] = $snapshot[$address];
            }
        }
        $points[] = round((float) $price, 6);

        if (count($points) >= TOKENIZED_STOCKS_SPARK_MIN_POINTS) {
            $rows[$index]['spark7d'] = $points;
        }
    }

    return $rows;
}

/**
 * LI.FI's token list for Base, priced in USD. A last-resort price for a stock
 * Coinbase publishes no NAV for and Relay cannot quote: it is a DEX price, so
 * it can sit far from the share's NAV (BMNRc read $21.68 there against a
 * $230.21 NAV), which is why it never replaces either of the other two.
 * One request covers every token and is reused for five minutes.
 */
const TOKENIZED_STOCKS_LIFI_TOKENS_URL = 'https://li.quest/v1/tokens?chains=8453';
const TOKENIZED_STOCKS_LIFI_PRICE_TTL_SECONDS = 300;
const TOKENIZED_STOCKS_LIFI_FAILURE_TTL_SECONDS = 60;

/**
 * @return array<string, float> lowercase contract => USD price
 */
function stockReadLifiPrices(): array
{
    $cached = stockCacheRead('lifi_prices');
    if (is_array($cached)) {
        return $cached;
    }

    $payload = stockHttpJson(TOKENIZED_STOCKS_LIFI_TOKENS_URL);
    $tokens = is_array($payload) ? ($payload['tokens']['8453'] ?? null) : null;

    if (!is_array($tokens)) {
        // Remember the miss briefly so a LI.FI outage is not re-asked per request.
        stockCacheWrite('lifi_prices', [], TOKENIZED_STOCKS_LIFI_FAILURE_TTL_SECONDS);
        return [];
    }

    $prices = [];
    foreach ($tokens as $token) {
        $address = is_array($token) ? strtolower((string) ($token['address'] ?? '')) : '';
        $price = is_array($token) ? ($token['priceUSD'] ?? null) : null;

        if (preg_match('/^0x[0-9a-f]{40}$/', $address) !== 1 || !is_numeric($price)) {
            continue;
        }

        $value = (float) $price;
        if (is_finite($value) && $value > 0) {
            $prices[$address] = $value;
        }
    }

    stockCacheWrite('lifi_prices', $prices, TOKENIZED_STOCKS_LIFI_PRICE_TTL_SECONDS);

    return $prices;
}

function stockListTokens(?array $onlyContracts = null, bool $cacheOnlyPrices = false): array
{
    $catalog = stockReadCatalog($cacheOnlyPrices);

    $only = null;
    if ($onlyContracts !== null) {
        $only = [];
        foreach ($onlyContracts as $address) {
            $only[strtolower(trim((string) $address))] = true;
        }
    }

    $isWanted = static function (array $token) use ($only): bool {
        if ($only === null) {
            return true;
        }

        return isset($only[strtolower((string) ($token['contractAddress'] ?? ''))]);
    };

    $relayPrices = [];
    $lifiPrices = [];

    // Price order matches the chart order: a Coinbase NAV, then the underlying
    // share from Yahoo, and only then the Relay and LI.FI market quotes for the
    // tokens Yahoo cannot price.
    // Yahoo is asked about NAV tokens too: their price stays the NAV, but the
    // day's change and the week of daily closes come from the same answer.
    $noNav = [];
    $wanted = [];
    foreach ($catalog['tokens'] as $token) {
        if (!$isWanted($token)) {
            continue;
        }
        $wanted[] = $token;
        if ($token['navPrice'] === null) {
            $noNav[] = $token;
        }
    }
    $yahooRows = stockReadYahooPrices($wanted, $cacheOnlyPrices);
    $markets = stockReadMarkets($cacheOnlyPrices);
    $liquidity = [];
    $gtEtfLiquidity = stockReadGeckoTerminalEtfLiquidity();
    $routes = [];
    foreach ($markets as $contract => $market) {
        if (($market['l'] ?? null) !== null) {
            $liquidity[$contract] = $market['l'];
        }
        if (($market['r'] ?? null) !== null) {
            $routes[$contract] = $market['r'];
        }
    }
    $yahooPrices = [];
    foreach ($noNav as $token) {
        $address = strtolower((string) $token['contractAddress']);
        if (isset($yahooRows[$address])) {
            $yahooPrices[$address] = $yahooRows[$address];
        }
    }

    if ($cacheOnlyPrices) {
        // Picker fast path: reuse any Relay/LI.FI prices already on disk without
        // blocking up to 10s on upstream quote walks for unpriced contracts.
        $cachedRelay = stockCacheRead('relay_prices', true);
        if (is_array($cachedRelay)) {
            $relayPrices = $cachedRelay;
        }
        $cachedKnown = stockCacheRead('relay_prices_known', true);
        if (is_array($cachedKnown)) {
            foreach ($cachedKnown as $address => $value) {
                if (!array_key_exists($address, $relayPrices) && is_numeric($value) && (float) $value > 0) {
                    $relayPrices[$address] = (float) $value;
                }
            }
        }
        $cachedLifi = stockCacheRead('lifi_prices', true);
        if (is_array($cachedLifi)) {
            $lifiPrices = $cachedLifi;
        }
    } else {
        // Only the rows the listing API could not price need a Relay read, once per
        // contract: decimals are Coinbase's business, not Relay's.
        $unpriced = [];
        foreach ($noNav as $token) {
            if (!isset($yahooPrices[strtolower((string) $token['contractAddress'])])) {
                $unpriced[] = (string) $token['contractAddress'];
            }
        }

        $relayPrices = stockReadRelayPrices($unpriced);
        foreach ($unpriced as $contract) {
            $key = strtolower($contract);
            $relayRaw = $relayPrices[$key] ?? null;
            if (!(is_numeric($relayRaw) && (float) $relayRaw > 0)) {
                $lifiPrices = stockReadLifiPrices();
                break;
            }
        }
    }
    $tokens = [];

    foreach ($catalog['tokens'] as $token) {
        if (!$isWanted($token)) {
            continue;
        }

        // A Coinbase NAV is the token's own value, so it always wins; the Relay
        // price only fills the rows the listing API left blank. A present null
        // is an answer (Relay refused). A missing key means the walk has not
        // reached this contract yet, so the client may ask once more.
        $address = strtolower((string) ($token['contractAddress'] ?? ''));
        $nav = $token['navPrice'] ?? null;
        $yahoo = $nav === null ? ($yahooPrices[$address] ?? null) : null;
        $yahooPrice = $yahoo['price'] ?? null;
        $relayAnswered = $nav === null && $yahooPrice === null && array_key_exists($address, $relayPrices);
        $relayPrice = null;
        $relayRaw = $relayAnswered ? $relayPrices[$address] : null;
        if (is_numeric($relayRaw) && (float) $relayRaw > 0) {
            $relayPrice = (float) $relayRaw;
        }
        $lifiPrice = $nav === null && $yahooPrice === null && $relayPrice === null
            ? ($lifiPrices[$address] ?? null)
            : null;
        $price = $nav ?? $yahooPrice ?? $relayPrice ?? $lifiPrice;
        // A Yahoo or LI.FI price settles the row: there is nothing left to wait for.
        $pricePending = $nav === null && $yahooPrice === null && !$relayAnswered && $lifiPrice === null;

        $row = [
            'contractAddress' => $token['contractAddress'],
            'hasPrice' => $price !== null,
            'hasSeries' => $token['hasSeries'],
            'iconUrl' => $token['iconUrl'],
            'isin' => $token['isin'],
            'name' => $token['name'],
            // Carried on the catalog so a balance list can value every token
            // from one request instead of one price request per token.
            'price' => $price,
            // Where the number came from: a NAV, a Relay quote, or LI.FI's
            // DEX price, which can sit far from the share's value.
            'priceSource' => match (true) {
                $nav !== null => 'coinbase',
                $yahooPrice !== null => 'yahoo',
                $relayPrice !== null => 'relay',
                $lifiPrice !== null => 'lifi',
                default => null
            },
            'symbol' => $token['symbol'],
            'ticker' => $token['ticker'],
            'tickerAliases' => $token['tickerAliases'] ?? []
        ];
        // Token units to share equivalents (ERC-8056 UI multiplier). Sent only
        // when it differs from 1, which is every token until its first split or
        // reinvested dividend, so the catalog stays the size it was.
        $multiplier = $token['multiplier'] ?? null;
        if (is_numeric($multiplier) && (float) $multiplier > 0 && (float) $multiplier !== 1.0) {
            $row['multiplier'] = (float) $multiplier;
        }
        if (($token['transferPaused'] ?? false) === true) {
            $row['transferPaused'] = true;
        }
        // Pool liquidity on Base, and whether the stock is tradable: a pool deep
        // enough to fill, or a route Relay has quoted. Each is absent until its
        // round has reached the token.
        $rowLiquidity = $liquidity[$address] ?? null;
        if (($rowLiquidity === null || $rowLiquidity <= 0.0) && isset($gtEtfLiquidity[$address])) {
            $rowLiquidity = $gtEtfLiquidity[$address];
        }
        if ($rowLiquidity !== null) {
            $row['liquidityUsd'] = $rowLiquidity;
        }
        $tradable = stockRowIsTradable($rowLiquidity, $routes[$address] ?? null);
        if ($tradable !== null) {
            $row['tradable'] = $tradable;
        }
        if ($pricePending) {
            $row['pricePending'] = true;
        }
        // Same staleness bound as the detail card, so a NAV frozen past it
        // prints with the "last close" notice instead of passing as live.
        if ($nav !== null && stockNavPriceIsStale($token['navPriceUpdatedAt'] ?? null, time())) {
            $row['priceIsStale'] = true;
        }
        if (
            $yahooPrice !== null
            && ($yahoo['updatedAt'] === null || time() - $yahoo['updatedAt'] > TOKENIZED_STOCKS_STALE_AFTER_SECONDS)
        ) {
            $row['priceIsStale'] = true;
        }
        // History from Yahoo when the row's price is Yahoo's or a NAV (which
        // tracks the same share). A Relay/LI.FI price is a different number, so
        // those rows keep the snapshot history below.
        $history = $yahooRows[$address] ?? null;
        if ($history !== null && $price !== null && ($nav !== null || $yahooPrice !== null)) {
            if ($history['change24h'] !== null) {
                $row['change24h'] = $history['change24h'];
            }
            $spark = $history['spark7d'];
            if ($nav !== null && $spark !== []) {
                $spark[count($spark) - 1] = round((float) $nav, 6);
            }
            if (count($spark) >= TOKENIZED_STOCKS_SPARK_MIN_POINTS) {
                $row['spark7d'] = $spark;
            }
        }
        $tokens[] = $row;
    }

    if (!$cacheOnlyPrices) {
        // Only a full read records: a cashtag batch prices a handful of rows, and
        // stopping there would still be correct, but the full list is the one the
        // stock page polls, so it is the steady writer.
        $now = time();
        try {
            if ($onlyContracts === null) {
                stockRecordPriceSnapshot($tokens, $now);
            }

            $tokens = stockAttachPriceHistory($tokens, $now);
        } catch (Throwable $error) {
            // History is decoration; a cache fault must never cost the catalog.
            error_log('stock price history unavailable: ' . $error->getMessage());
        }
    }

    return $tokens;
}

/**
 * One token's price, chart and key figures for a range.
 *
 * `$cacheOnly` is the stock page's server HTML: it answers only from stored
 * reads and returns null when the chart is not stored yet, so embedding the
 * first paint's data never adds an upstream round trip to the page's TTFB.
 *
 * @return array<string, mixed>|null
 */
function stockBuildPayload(string $rawToken, string $range, bool $cacheOnly = false): ?array
{
    $catalog = $cacheOnly ? stockReadStoredCatalog() : stockReadCatalog();
    $token = stockResolveCatalogToken($catalog, $rawToken);
    if ($token === null) {
        return null;
    }

    $normalizedRange = stockNormalizeRange($range);
    $price = null;

    if ($token['navPrice'] !== null) {
        $updatedAtUnix = is_string($token['navPriceUpdatedAt'])
            ? strtotime($token['navPriceUpdatedAt'])
            : false;
        $price = [
            'source' => 'coinbase',
            'stale' => stockNavPriceIsStale($token['navPriceUpdatedAt'], time()),
            'updatedAt' => $updatedAtUnix === false ? null : stockIsoFromUnix($updatedAtUnix),
            'value' => $token['navPrice']
        ];
    } elseif ($token['feedAddress'] !== null && !$cacheOnly) {
        $latest = stockReadLatestRound($token['feedAddress']);
        $value = $latest === null ? null : stockAggregatorAnswerToPrice($latest['answerHex']);
        if ($latest !== null && $value !== null) {
            $price = [
                'source' => 'chainlink',
                'stale' => (time() - $latest['updatedAt']) > TOKENIZED_STOCKS_STALE_AFTER_SECONDS,
                'updatedAt' => stockIsoFromUnix($latest['updatedAt']),
                'value' => $value
            ];
        }
    }

    // Same order as the catalog: no NAV and no Chainlink round, so the
    // underlying share's price from Yahoo, with its own timestamp.
    $yahoo = stockReadYahooPrices([$token], $cacheOnly)[strtolower((string) $token['contractAddress'])] ?? null;
    if ($price === null) {
        if ($yahoo !== null) {
            $price = [
                'source' => 'yahoo',
                'stale' => $yahoo['updatedAt'] === null
                    || (time() - $yahoo['updatedAt']) > TOKENIZED_STOCKS_STALE_AFTER_SECONDS,
                'updatedAt' => $yahoo['updatedAt'] === null ? null : stockIsoFromUnix($yahoo['updatedAt']),
                'value' => $yahoo['price']
            ];
        }
    }

    // Long ranges always come from the share's daily closes (see
    // STOCK_LONG_RANGES), so a Chainlink token skips its oracle walk there.
    $useOracle = $token['hasSeries'] && !in_array($normalizedRange, STOCK_LONG_RANGES, true);
    $chart = $useOracle
        ? stockReadSeries($token['feedAddress'], $normalizedRange, $cacheOnly)
        : ['changePercent' => null, 'series' => []];
    if ($chart === null) {
        return null;
    }
    $hasSeries = $useOracle;
    $seriesSource = $hasSeries ? 'chainlink' : null;
    $underlyingTicker = null;

    // No Coinbase/Chainlink series: chart the underlying share instead. The
    // token's own price (NAV, or the cached Relay/LI.FI quote) is the check that
    // Yahoo's ticker is the same security.
    if (!$hasSeries) {
        $tokenPrice = $price['value'] ?? null;
        if ($tokenPrice === null) {
            $rows = stockListTokens([$token['contractAddress']], true);
            $tokenPrice = is_numeric($rows[0]['price'] ?? null) ? (float) $rows[0]['price'] : null;
        }

        $underlying = stockReadUnderlyingSeries($token, $normalizedRange, $tokenPrice, null, $cacheOnly);
        if ($underlying !== null) {
            $chart = $underlying;
            $hasSeries = true;
            $seriesSource = 'underlying';
            $underlyingTicker = $underlying['ticker'];
        } elseif ($cacheOnly && $token['hasSeries']) {
            // A charted token whose long-range closes are not stored yet: let
            // the browser ask rather than embed an empty chart.
            return null;
        }
    }

    $market = stockReadMarketData((string) $token['contractAddress']);

    return [
        'changePercent' => $chart['changePercent'],
        'contractAddress' => $token['contractAddress'],
        'currency' => 'USD',
        'hasSeries' => $hasSeries,
        // `chainlink` (Coinbase's feed), `underlying` (the share's price from
        // Yahoo Finance, scaled by the multiplier), or null with no chart.
        'seriesSource' => $seriesSource,
        'underlyingTicker' => $underlyingTicker,
        'iconUrl' => $token['iconUrl'],
        'isin' => $token['isin'],
        'multiplier' => $token['multiplier'],
        'name' => $token['name'],
        'price' => $price,
        'range' => $normalizedRange,
        'series' => $chart['series'],
        'symbol' => $token['symbol'],
        'ticker' => $token['ticker'],
        'tickerAliases' => $token['tickerAliases'] ?? [],
        'transferPaused' => ($token['transferPaused'] ?? false) === true,
        'tokenMarketCap' => $price !== null && $token['totalSupply'] !== null
            ? $price['value'] * $token['totalSupply']
            : null,
        'totalSupply' => $token['totalSupply'],
        'stats' => stockBuildStats($yahoo['stats'] ?? null, $market, $price)
    ];
}

/**
 * Pools shallower than this are left out of the premium: a few hundred
 * dollars of liquidity quotes a price nobody could trade size at.
 */
const TOKENIZED_STOCKS_PREMIUM_MIN_LIQUIDITY_USD = 1000.0;
/** A gap past this is a stale or broken quote rather than a premium. */
const TOKENIZED_STOCKS_PREMIUM_MAX_ABS_PERCENT = 50.0;

/**
 * Key figures for the stock page: the share's day and 52-week range and its
 * previous close (Yahoo, scaled to one token), plus the token's own market on
 * Base (GeckoTerminal): pool depth, 24h volume and the DEX price. The premium
 * compares that DEX price with the token's reference value (NAV or the scaled
 * share price), i.e. how much more or less than fair value a buyer pays.
 *
 * @param array<string, ?float>|null $shareStats
 * @param array{liquidityUsd: ?float, priceUsd: ?float, volume24hUsd: ?float} $market
 * @param array<string, mixed>|null $price
 * @return array<string, ?float>
 */
function stockBuildStats(?array $shareStats, array $market, ?array $price): array
{
    $fairValue = is_array($price) && in_array($price['source'] ?? null, ['coinbase', 'chainlink', 'yahoo'], true)
        ? (float) $price['value']
        : null;
    $premium = null;
    if (
        $fairValue !== null
        && $fairValue > 0
        && $market['priceUsd'] !== null
        && ($market['liquidityUsd'] ?? 0.0) >= TOKENIZED_STOCKS_PREMIUM_MIN_LIQUIDITY_USD
    ) {
        $gap = ($market['priceUsd'] / $fairValue - 1) * 100;
        if (abs($gap) <= TOKENIZED_STOCKS_PREMIUM_MAX_ABS_PERCENT) {
            $premium = round($gap, 2);
        }
    }

    return [
        'dayHigh' => $shareStats['dayHigh'] ?? null,
        'dayLow' => $shareStats['dayLow'] ?? null,
        'dexPriceUsd' => $market['priceUsd'],
        'liquidityUsd' => $market['liquidityUsd'],
        'premiumPercent' => $premium,
        'previousClose' => $shareStats['previousClose'] ?? null,
        'volume24hUsd' => $market['volume24hUsd'],
        'yearHigh' => $shareStats['yearHigh'] ?? null,
        'yearLow' => $shareStats['yearLow'] ?? null
    ];
}
