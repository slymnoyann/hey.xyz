<?php

declare(strict_types=1);

require __DIR__ . '/tokenizedStocks.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$assert(stockNormalizeRange('1d') === '1D', 'lowercases range input');
$assert(stockNormalizeRange('1M') === '1M', 'keeps a known range');
$assert(stockNormalizeRange('bogus') === TOKENIZED_STOCKS_DEFAULT_RANGE, 'falls back to the default range');

$assert(stockSymbolToTicker('AAPLc') === 'AAPL', 'strips the trailing c');
$assert(stockSymbolToTicker('aaplc') === 'AAPL', 'uppercases the ticker');
$assert(stockSymbolToTicker('C') === 'C', 'keeps a single letter symbol intact');
$assert(stockSymbolToTicker('') === null, 'empty symbol has no ticker');

$assert(
    stockTickerAliasesForSymbol('GOOGLc') === ['GOOG'],
    'a token answers to the alias naming its unlisted class'
);
$assert(stockTickerAliasesForSymbol('googlc') === ['GOOG'], 'alias lookup ignores case');
$assert(stockTickerAliasesForSymbol('AAPLc') === [], 'a token without an alias returns none');
$assert(stockTickerAliasesForSymbol('') === [], 'empty symbols have no aliases');

$assert(stockFeedAddressForSymbol('AAPLc') === CHAINLINK_FEED_BY_TICKER['AAPL'], 'maps a priced token to its feed');
$assert(stockFeedAddressForSymbol('NFLXc') === null, 'a token without nav_price has no feed');
$assert(stockFeedAddressForSymbol('ZZZZ') === null, 'unknown symbols have no feed');

$assert(stockCashtagSymbolCandidates('NFLX') === ['NFLX', 'NFLXC'], 'bare cashtag tries the appended c');
$assert(
    stockCashtagSymbolCandidates('nflxc') === ['NFLXC', 'NFLXCC', 'NFLX'],
    'cased cashtag tries the raw, appended and stripped forms'
);
$assert(stockCashtagSymbolCandidates('ETH') === ['ETH', 'ETHC'], 'crypto cashtags still produce candidates');
$assert(stockCashtagSymbolCandidates('$AAPL') === [], 'the sigil is stripped by the caller, not here');
$assert(stockCashtagSymbolCandidates('123') === [], 'numeric-only tokens are rejected');
$assert(stockCashtagSymbolCandidates('') === [], 'empty tokens are rejected');

$catalog = [
    'symbols' => ['TSLAC' => ['symbol' => 'TSLAc']],
    'tokens' => [['symbol' => 'TSLAc']]
];
$assert(
    stockResolveCatalogToken($catalog, 'TSLAc') === ['symbol' => 'TSLAc'],
    'bare cashtag resolves against the uppercased catalog key'
);
$assert(
    stockResolveCatalogToken($catalog, '$TSLAc') === ['symbol' => 'TSLAc'],
    'the request sigil is tolerated by the catalog resolver'
);
$assert(stockResolveCatalogToken($catalog, '$NOPE') === null, 'unknown cashtags do not resolve');

$phaseTwoHigh = str_pad('2', 48, '0', STR_PAD_LEFT);
$latestRoundIdHex = $phaseTwoHigh . str_pad(dechex(249), 16, '0', STR_PAD_LEFT);
$assert(
    stockRoundIdAtOffset($latestRoundIdHex, 1) === $phaseTwoHigh . str_pad(dechex(248), 16, '0', STR_PAD_LEFT),
    'decrements the low half of a round id'
);
$assert(
    substr(stockRoundIdAtOffset($latestRoundIdHex, 1) ?? '', 0, 48) === $phaseTwoHigh,
    'keeps the phase half untouched'
);
$assert(
    stockRoundIdAtOffset($latestRoundIdHex, 249) === $phaseTwoHigh . str_repeat('0', 16),
    'reaches the first round of the phase'
);
$assert(stockRoundIdAtOffset($latestRoundIdHex, 250) === null, 'refuses to borrow into the previous phase');
$assert(
    stockRoundIdAtOffset($phaseTwoHigh . '1234567890abcdef', 1) === null,
    'refuses low halves beyond exact float range'
);
$assert(stockRoundIdAtOffset(str_repeat('0', 64), 1) === null, 'refuses negative round ids');

$answerWord = str_pad(dechex(34151300000), 64, '0', STR_PAD_LEFT);
$updatedAt = 1780000000;
$encodedRound = '0x'
    . $latestRoundIdHex
    . $answerWord
    . str_pad(dechex($updatedAt - 3600), 64, '0', STR_PAD_LEFT)
    . str_pad(dechex($updatedAt), 64, '0', STR_PAD_LEFT)
    . $latestRoundIdHex;

$decoded = stockDecodeAggregatorRound($encodedRound);
$assert(is_array($decoded), 'decodes a five word round tuple');
$assert($decoded !== null && $decoded['updatedAt'] === $updatedAt, 'reads updatedAt from the tuple');
$assert($decoded !== null && $decoded['roundIdHex'] === $latestRoundIdHex, 'keeps the round id as hex');
$assert(
    $decoded !== null && abs((stockAggregatorAnswerToPrice($decoded['answerHex']) ?? 0) - 341.513) < 0.0000001,
    'scales the answer by the feed decimals'
);
$assert(stockDecodeAggregatorRound('0x1234') === null, 'rejects short tuples');
$assert(stockDecodeAggregatorRound(null) === null, 'rejects missing results');
$assert(
    stockDecodeAggregatorRound('0x' . $latestRoundIdHex . $answerWord . str_repeat('0', 64) . str_repeat('0', 64) . $latestRoundIdHex) === null,
    'rejects a zero updatedAt'
);

$assert(stockAggregatorAnswerToPrice('') === null, 'rejects an empty answer');
$assert(stockAggregatorAnswerToPrice(str_repeat('0', 64)) === 0.0, 'reads a zero answer');
$assert(stockAggregatorAnswerToPrice('f' . str_repeat('f', 63)) === null, 'rejects a negative answer');
$assert(
    stockAggregatorAnswerToPrice('1234567890abcdef' . str_repeat('0', 48)) === null,
    'rejects answers beyond exact float range'
);

$dayStart = 1780000000000;
$assert(stockComputeSeriesChangePercent([]) === null, 'no change without a series');
$assert(stockComputeSeriesChangePercent([['t' => $dayStart, 'v' => 100.0]]) === null, 'no change from a single point');
$assert(
    abs((stockComputeSeriesChangePercent([
        ['t' => $dayStart, 'v' => 100.0],
        ['t' => $dayStart + 86400000, 'v' => 110.0]
    ]) ?? 0) - 10.0) < 0.0000001,
    'computes a percent change'
);
$assert(
    stockComputeSeriesChangePercent([
        ['t' => $dayStart, 'v' => 0.0],
        ['t' => $dayStart + 86400000, 'v' => 110.0]
    ]) === null,
    'ignores a zero reference price'
);
/** The change spans the plotted window, so the oldest bucket is the reference. */
$assert(
    abs((stockComputeSeriesChangePercent([
        ['t' => $dayStart, 'v' => 100.0],
        ['t' => $dayStart + 3600000, 'v' => 105.0],
        ['t' => $dayStart + 90000000, 'v' => 110.0]
    ]) ?? 0) - 10.0) < 0.0000001,
    'measures the move across the whole series, not the last step'
);
$assert(
    abs((stockComputeSeriesChangePercent([
        ['t' => $dayStart, 'v' => 100.0],
        ['t' => $dayStart + 90000000, 'v' => 110.0],
        ['t' => $dayStart + 93600000, 'v' => 120.0]
    ]) ?? 0) - 20.0) < 0.0000001,
    'reports the move from the first plotted point'
);
$assert(
    abs((stockComputeSeriesChangePercent([
        ['t' => $dayStart, 'v' => 200.0],
        ['t' => $dayStart + 86400000, 'v' => 150.0]
    ]) ?? 0) + 25.0) < 0.0000001,
    'reports a negative change'
);

$assert(stockResponseCacheControl('ok') === 'no-store', 'prices are never stored, so a reload re-reads them');
$assert(
    stockResponseCacheControl('catalog') === 'private, max-age=15',
    'the stock list reuses its body for the server price window only'
);
// The window is the one thing keeping a burst of reloads off Relay's 200-a-minute
// cap, but it also must stay short enough that a human refresh sees it move.
$assert(
    TOKENIZED_STOCKS_PRICE_TTL_SECONDS > 0 && TOKENIZED_STOCKS_PRICE_TTL_SECONDS <= 30,
    'prices are reused for seconds, never long enough to look stuck on a refresh'
);
$assert(
    stockResponseCacheControl('thin') === 'public, max-age=5, s-maxage=5, stale-while-revalidate=15',
    'thin series caches briefly so a dashed chart does not stick'
);
$assert(
    stockResponseCacheControl('missing') === 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
    'unknown symbols are cached briefly'
);
$assert(stockResponseCacheControl('invalid') === 'public, max-age=300, s-maxage=86400', 'invalid input caches longer');
$assert(stockResponseCacheControl('anything') === 'no-store', 'unknown kinds are not cached');

$assert(stockIsoFromUnix(1780000000) === '2026-05-28T20:26:40.000Z', 'formats millisecond ISO 8601');
$assert(
    stockRpcEndpoints() === TOKENIZED_STOCKS_RPC_URLS,
    'falls back to the built-in RPC list'
);
$assert(in_array('https://mainnet.base.org', TOKENIZED_STOCKS_RPC_URLS, true), 'keeps the official RPC as a fallback');
$assert(
    TOKENIZED_STOCKS_RPC_URLS[count(TOKENIZED_STOCKS_RPC_URLS) - 1] === 'https://mainnet.base.org',
    'puts the throttled official RPC last'
);
$assert(count(STOCK_RANGES) === count(STOCK_RANGE_PLANS), 'range tabs and plans stay in sync');
$assert(STOCK_RANGE_PLANS['1D']['bucketMs'] === STOCK_FIVE_MIN_MS, 'the shortest range charts a five-minute point');
$assert(STOCK_RANGE_PLANS['1D']['maxBuckets'] === 288, 'a day holds 288 five-minute points');
$assert(STOCK_RANGE_PLANS['5D']['bucketMs'] === STOCK_HALF_HOUR_MS, 'five days chart half-hour points');
$assert(STOCK_RANGE_PLANS['5D']['maxBuckets'] === 240, 'five days hold 240 half-hour points');
$assert(STOCK_RANGE_PLANS['1M']['bucketMs'] === STOCK_TWO_HOURS_MS, 'a month charts two-hour points');
$assert(STOCK_RANGE_PLANS['1M']['maxBuckets'] === 360, 'a month holds 360 two-hour points');
$assert(STOCK_RANGE_PLANS['5Y']['maxBuckets'] === 261, 'five years hold 261 weekly points');
$assert(STOCK_RANGE_PLANS['MAX']['maxBuckets'] === 720, 'max holds up to 720 monthly points');
$assert(
    STOCK_RANGE_PLANS['1D']['maxReads'] <= STOCK_RANGE_PLANS['1D']['maxBuckets'],
    'oracle reads stay bounded even on five-minute buckets'
);
$assert(
    stockSeriesReadCountFor(STOCK_QUARTER_HOUR_MS, 96, 96, TOKENIZED_STOCKS_DEFAULT_CADENCE_MS) === 5,
    'a sparse feed reads only the rounds inside its window'
);
$assert(
    stockSeriesReadCountFor(STOCK_SIX_HOURS_MS, 120, 120, STOCK_HOUR_MS) === 120,
    'a dense feed still caps at its bucket count'
);

$assert(stockSeriesStrideFor(STOCK_DAY_MS, STOCK_HOUR_MS * 5) === 5, 'a sparse feed reads every fifth round');
$assert(stockSeriesStrideFor(STOCK_DAY_MS, STOCK_HOUR_MS / 2) === 48, 'a dense feed skips more rounds per bucket');
$assert(stockSeriesStrideFor(STOCK_HOUR_MS, STOCK_HOUR_MS * 4) === 1, 'a bucket shorter than the cadence still reads one round');

/**
 * Calldata cross-checked against `viem`'s `encodeFunctionData` for
 * `aggregate3((address,bool,bytes)[])` with two getRoundData calls, so the
 * hand-rolled offset tables cannot drift from the canonical ABI encoding.
 */
$multicallFeed = '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D';
$multicallRid = static fn (int $n): string => str_pad(dechex($n), 64, '0', STR_PAD_LEFT);
$multicallWord = static fn (string $hex): string => str_pad($hex, 64, '0', STR_PAD_LEFT);
$multicallReference =
    '0x82ad56cb'
    . $multicallWord('20')   // offset to the calls array
    . $multicallWord('2')    // array length
    . $multicallWord('40')   // offset to element 0
    . $multicallWord('100')  // offset to element 1
    . $multicallWord(strtolower(substr($multicallFeed, 2))) . $multicallWord('1') . $multicallWord('60')
    . $multicallWord('24')   // callData length (36 bytes)
    . substr(AGGREGATOR_GET_ROUND_DATA_SELECTOR, 2) . $multicallRid(1) . str_repeat('0', 56)
    . $multicallWord(strtolower(substr($multicallFeed, 2))) . $multicallWord('1') . $multicallWord('60')
    . $multicallWord('24')
    . substr(AGGREGATOR_GET_ROUND_DATA_SELECTOR, 2) . $multicallRid(2) . str_repeat('0', 56);
$multicallData = stockBuildMulticall3Data($multicallFeed, [
    AGGREGATOR_GET_ROUND_DATA_SELECTOR . $multicallRid(1),
    AGGREGATOR_GET_ROUND_DATA_SELECTOR . $multicallRid(2)
]);
$assert($multicallData === $multicallReference, 'aggregate3 calldata matches the canonical ABI encoding');

// Return value for two results: one successful 160-byte tuple, one revert.
// Verified with `viem`'s decodeFunctionResult against the same byte layout.
$multicallReturn = '0x'
    . '0000000000000000000000000000000000000000000000000000000000000020'
    . '0000000000000000000000000000000000000000000000000000000000000002'
    . '0000000000000000000000000000000000000000000000000000000000000040'
    . '0000000000000000000000000000000000000000000000000000000000000140'
    . '0000000000000000000000000000000000000000000000000000000000000001'
    . '0000000000000000000000000000000000000000000000000000000000000040'
    . '00000000000000000000000000000000000000000000000000000000000000a0'
    . $multicallRid(1)
    . $multicallRid(2)
    . $multicallRid(3)
    . $multicallRid(4)
    . $multicallRid(5)
    . '0000000000000000000000000000000000000000000000000000000000000000'
    . '0000000000000000000000000000000000000000000000000000000000000040'
    . '0000000000000000000000000000000000000000000000000000000000000000';
$decodedMulticall = stockDecodeMulticall3Result($multicallReturn, 2);
$assert(
    count($decodedMulticall) === 2 && $decodedMulticall[1] === null,
    'aggregate3 decoding maps a revert to null'
);
$assert(
    is_string($decodedMulticall[0]) && strlen($decodedMulticall[0]) === 2 + 64 * 5,
    'aggregate3 decoding returns the full 5-word round tuple'
);
$assert(
    stockEstimateRoundCadenceMs(20000000.0, 5000000.0, 5) === 3000000.0,
    'cadence is the time between rounds divided by the id gap'
);
$assert(
    stockEstimateRoundCadenceMs(null, 5000000.0, 5) === (float) TOKENIZED_STOCKS_DEFAULT_CADENCE_MS,
    'a missing probe falls back to the default cadence'
);
$assert(
    stockEstimateRoundCadenceMs(5000000.0, 20000000.0, 5) === (float) TOKENIZED_STOCKS_DEFAULT_CADENCE_MS,
    'a non-positive gap falls back to the default cadence'
);

$bucketHour = 3600000;
$bucketEndMs = 100 * $bucketHour;
$hourlyRound = static fn (int $hoursAgo, float $price): array => [
    't' => $bucketEndMs - $hoursAgo * $bucketHour,
    'v' => $price
];

$bucketed = stockBuildBucketedSeries(
    [$hourlyRound(30, 100.0), $hourlyRound(3, 110.0), $hourlyRound(0, 120.0)],
    $bucketHour,
    6,
    $bucketEndMs
);
$assert(count($bucketed) === 6, 'resampling always fills the requested buckets');
$assert(
    array_column($bucketed, 'v') === [100.0, 100.0, 110.0, 110.0, 110.0, 120.0],
    'each bucket carries the last price published before its end'
);
$assert(
    $bucketed[0]['t'] === $bucketEndMs - 5 * $bucketHour,
    'buckets are aligned to the cadence, not to the first observation'
);

$shortHistory = stockBuildBucketedSeries(
    [$hourlyRound(2, 120.0)],
    $bucketHour,
    24,
    $bucketEndMs
);
$assert(count($shortHistory) === 3, 'buckets older than the first observation are dropped');
$assert(
    stockBuildBucketedSeries([], $bucketHour, 24, $bucketEndMs) === [],
    'no rounds means no series'
);

$relayPrice = static fn (mixed $price): array => ['price' => $price];

/**
 * The live CAKEc read, on `v2`: Relay answers `{"price": "118.92"}` for a token
 * it can price and `{"error": "Could not get price"}` for one it cannot. The
 * price arrives as a decimal string at every magnitude, so it is parsed here
 * rather than trusted as a float.
 */
$assert(
    abs((stockRelayPriceFromPayload(['price' => '118.920071029']) ?? 0) - 118.920071029) < 0.0000001,
    'reads the decimal string off a v2 Relay response'
);
$assert(
    abs((stockRelayPriceFromPayload(['price' => '1753.5']) ?? 0) - 1753.5) < 0.0000001,
    'prices a share worth four figures'
);
$assert(
    abs((stockRelayPriceFromPayload(['price' => '1']) ?? 0) - 1.0) < 0.0000001,
    'accepts an integer price'
);
$assert(
    abs((stockRelayPriceFromPayload(['price' => '0.00797861']) ?? 0) - 0.00797861) < 0.0000001,
    'accepts a sub-cent price'
);
$assert(
    abs((stockRelayPriceFromPayload(['price' => '0.000000000349076496006']) ?? 0) - 0.000000000349076496006) < 1e-18,
    'keeps a price small enough to arrive in exponential notation on v1'
);
// v1 numbers are still accepted, so a cached or proxied payload does not blank.
$assert(
    abs((stockRelayPriceFromPayload(['price' => 118.92]) ?? 0) - 118.92) < 0.0000001,
    'still reads a price sent as a JSON number'
);

// The refusal shape: a token Relay cannot price.
$assert(
    stockRelayPriceFromPayload(['error' => 'Could not get price']) === null,
    'a Relay refusal means no price'
);
$assert(stockRelayPriceFromPayload(null) === null, 'no payload means no price');
$assert(stockRelayPriceFromPayload([]) === null, 'an empty payload means no price');
$assert(stockRelayPriceFromPayload($relayPrice('1e-9')) === null, 'an exponent price is not a plain decimal');
$assert(stockRelayPriceFromPayload($relayPrice('')) === null, 'an empty string means no price');
$assert(stockRelayPriceFromPayload($relayPrice('$118.92')) === null, 'a decorated string means no price');
$assert(stockRelayPriceFromPayload($relayPrice(0)) === null, 'a zero price means no price');
$assert(stockRelayPriceFromPayload($relayPrice(-1)) === null, 'a negative price means no price');
$assert(stockRelayPriceFromPayload($relayPrice(null)) === null, 'a null price means no price');
$assert(stockRelayPriceFromPayload($relayPrice(NAN)) === null, 'a non-finite price means no price');

$assert(
    str_ends_with(TOKENIZED_STOCKS_RELAY_PRICE_URL, '/currencies/token/price/v2'),
    'reads the v2 price route, so the v1 sunset does not blank the fallback'
);
$assert(
    TOKENIZED_STOCKS_RELAY_REFUSAL_TTL_SECONDS >= 600,
    'a refusal outlives several price windows instead of being re-asked every minute'
);
$assert(
    TOKENIZED_STOCKS_RELAY_PRICE_TTL_SECONDS > TOKENIZED_STOCKS_PRICE_TTL_SECONDS,
    'a fallback price is reused longer than a NAV, which is what keeps the walk off the rate limit'
);
$assert(
    stockRelayBackoffMs(TOKENIZED_STOCKS_RELAY_BACKOFF_BASE_MS) > 0
    && stockRelayBackoffMs(TOKENIZED_STOCKS_RELAY_BACKOFF_MAX_MS) <= TOKENIZED_STOCKS_RELAY_BACKOFF_MAX_MS,
    'backoff stays inside its cap'
);

/**
 * The key is optional on this route: Relay answers the same read without it and
 * uses one only to lift the rate limit, so a build with no key still prices
 * every row it can rather than refusing to fall back at all.
 */
putenv(TOKENIZED_STOCKS_RELAY_API_KEY_ENV . '=  spaced  ');
$assert(stockRelayApiKey() === 'spaced', 'trims the configured key');
putenv(TOKENIZED_STOCKS_RELAY_API_KEY_ENV . '=');
$assert(stockRelayApiKey() === null, 'a blank key reads as none');
putenv(TOKENIZED_STOCKS_RELAY_API_KEY_ENV);
$assert(stockRelayApiKey() === null, 'an unset key reads as none');

/*
 * Price history from hourly snapshots. The memo stands in for the disk cache,
 * so no snapshot read reaches it.
 */
$historyNow = gmmktime(15, 20, 0, 11, 25, 2026);
$aapl = '0xaaaa000000000000000000000000000000000001';
$thin = '0xbbbb000000000000000000000000000000000002';
$GLOBALS['stockSnapshotMemo'] = [];
for ($hours = -(8 * 24 + 3); $hours <= 3; $hours++) {
    $GLOBALS['stockSnapshotMemo'][stockSnapshotKey($historyNow + $hours * 3600)] = null;
}
// A day ago is missing on the hour but present one hour later: tolerance.
$GLOBALS['stockSnapshotMemo'][stockSnapshotKey($historyNow - 86400 + 3600)] = [$aapl => 200.0, $thin => 10.0];
for ($day = 2; $day <= 7; $day++) {
    $GLOBALS['stockSnapshotMemo'][stockSnapshotKey($historyNow - $day * 86400)] = [$aapl => 190.0 + $day];
}
$history = stockAttachPriceHistory(
    [
        ['contractAddress' => '0xAAAA000000000000000000000000000000000001', 'price' => 210.0],
        ['contractAddress' => $thin, 'price' => 9.0],
        ['contractAddress' => '0xcccc000000000000000000000000000000000003', 'price' => null]
    ],
    $historyNow
);
$assert(($history[0]['change24h'] ?? null) === 5.0, 'change is measured against the snapshot a day back');
$assert(count($history[0]['spark7d'] ?? []) === 8, 'a week of daily points ends with the current price');
$assert(($history[0]['spark7d'][0] ?? null) === 197.0, 'points run oldest first');
$assert(($history[0]['spark7d'][7] ?? null) === 210.0, 'the last point is the live price');
$assert(($history[1]['change24h'] ?? null) === -10.0, 'a falling price reads negative');
$assert(!isset($history[1]['spark7d']), 'two points are not drawn as a line');
$assert(!isset($history[2]['change24h']) && !isset($history[2]['spark7d']), 'an unpriced row gets no history');
$assert(stockSnapshotKey($historyNow) === 'price_snap_v2_2026112515', 'snapshots are keyed by UTC hour');
$GLOBALS['stockSnapshotMemo'] = [];

$assert(stockSnapshotIsComparable(729.5, 700.0), 'a normal daily move is comparable');
$assert(!stockSnapshotIsComparable(729.5, 5836.09), 'an 8x snapshot from the double-multiplier bug is dropped');
$assert(!stockSnapshotIsComparable(729.5, 0.0), 'a zero reference is never comparable');

// `nav_price` is already per token: the feed publishes share price x multiplier.
$sndk = stockCatalogTokenFromRaw([
    'contract_address' => '0xB20000000000000000000000000000000000AbCd',
    'multiplier' => 8,
    'name' => 'Sandisk Corporation',
    'nav_price' => 729.51175432,
    'nav_price_updated_at' => '2026-11-30T07:25:20Z',
    'symbol' => 'SNDKc'
]);
$assert(($sndk['navPrice'] ?? null) === 729.51175432, 'nav_price is used as the token price without re-applying the multiplier');
$assert(($sndk['multiplier'] ?? null) === 8.0, 'the multiplier is still carried for display');
$assert(($sndk['contractAddress'] ?? null) === '0xb20000000000000000000000000000000000abcd', 'contract addresses are lowercased');
$assert(($sndk['feedAddress'] ?? null) === CHAINLINK_FEED_BY_TICKER['SNDK'], 'falls back to the hand-kept feed map');
$assert(($sndk['hasSeries'] ?? null) === true, 'a priced token with a feed has a chart');
$assert(($sndk['transferPaused'] ?? null) === false, 'a listing without paused_features can transfer');

$assert(stockTransferIsPaused([0]) === true, 'paused_features 0 is TRANSFER');
$assert(stockTransferIsPaused(['0', 2]) === true, 'a string ordinal still reads as TRANSFER');
$assert(stockTransferIsPaused([1, 2, 3]) === false, 'mint, burn and seize pauses leave transfers open');
$assert(stockTransferIsPaused(null) === false, 'an omitted paused_features means nothing is paused');
$pausedToken = stockCatalogTokenFromRaw([
    'contract_address' => '0xB20000000000000000000000000000000000dEaD',
    'name' => 'Paused Corp',
    'paused_features' => [0],
    'symbol' => 'PAUSc'
]);
$assert(($pausedToken['transferPaused'] ?? null) === true, 'a TRANSFER pause is carried on the token');
$assert(stockCatalogTokenFromRaw(['symbol' => 'X']) === null, 'a record without a contract is dropped');
$zeroNav = stockCatalogTokenFromRaw(['contract_address' => '0x1', 'nav_price' => 0, 'symbol' => 'ZEROc']);
$assert(
    is_array($zeroNav) && array_key_exists('navPrice', $zeroNav) && $zeroNav['navPrice'] === null,
    'a zero nav_price is not a usable price'
);

$navFeeds = stockParseNavFeeds(['nav_feeds' => [
    ['contract_address' => '0xB2000000000000000000000000000000000000Aa', 'nav_feed_address' => '0x1111111111111111111111111111111111111111'],
    ['contract_address' => 'not-an-address', 'nav_feed_address' => '0x2222222222222222222222222222222222222222'],
    'junk'
]]);
$assert(
    $navFeeds === ['0xb2000000000000000000000000000000000000aa' => '0x1111111111111111111111111111111111111111'],
    'nav feeds are keyed by lowercase contract and malformed rows are skipped'
);
$assert(stockParseNavFeeds(null) === [], 'a failed nav feed read parses to nothing');
$fromLiveFeed = stockCatalogTokenFromRaw(
    ['contract_address' => '0xB2000000000000000000000000000000000000Aa', 'nav_price' => 95.37, 'symbol' => 'NEWc'],
    $navFeeds
);
$assert(
    ($fromLiveFeed['feedAddress'] ?? null) === '0x1111111111111111111111111111111111111111'
        && ($fromLiveFeed['hasSeries'] ?? null) === true,
    'a feed from /nav-feeds gives a token missing from the hand-kept map a chart'
);

$assert(stockCatalogPageUrl(null) === TOKENIZED_STOCKS_CATALOG_URL, 'the first page carries no token');
$assert(
    stockCatalogPageUrl('a b/c') === TOKENIZED_STOCKS_CATALOG_URL . '&page_token=a%20b%2Fc',
    'later pages keep the other parameters and encode the token'
);
$requested = [];
$pages = [
    TOKENIZED_STOCKS_CATALOG_URL => ['next_page_token' => 'p2', 'tokens' => [['symbol' => 'A'], ['symbol' => 'B']]],
    TOKENIZED_STOCKS_CATALOG_URL . '&page_token=p2' => ['tokens' => [['symbol' => 'C']]]
];
$walk = stockReadCatalogPages(static function (string $url) use (&$requested, $pages): ?array {
    $requested[] = $url;
    return $pages[$url] ?? null;
});
$assert($walk['complete'] === true && count($walk['tokens']) === 3, 'the walk follows next_page_token to the last page');
$assert(count($requested) === 2, 'the walk stops when next_page_token is omitted');
$broken = stockReadCatalogPages(static fn (string $url): ?array => $url === TOKENIZED_STOCKS_CATALOG_URL
    ? ['next_page_token' => 'p2', 'tokens' => [['symbol' => 'A']]]
    : null);
$assert($broken['complete'] === false && count($broken['tokens']) === 1, 'a failed later page marks the walk incomplete');
$looping = stockReadCatalogPages(static fn (string $url): ?array => ['next_page_token' => 'again', 'tokens' => []]);
$assert($looping['complete'] === false, 'a token loop stops at the page ceiling');

$assert(stockYahooSymbolForTicker('UL') === 'UL', 'a plain ticker is its own Yahoo symbol');
$assert(stockYahooSymbolForTicker('brk.b') === 'BRK-B', 'share classes use a dash on Yahoo');
$assert(stockYahooSymbolForTicker('') === null && stockYahooSymbolForTicker('A/B') === null, 'malformed tickers are refused');

// One bar per 1W bucket: hourly bars can all land in one six-hour bucket,
// which made the series test depend on the time of day.
$yahooNow = time();
$yahooPayload = static fn (string $currency, array $closes): array => ['chart' => ['result' => [[
    'indicators' => ['quote' => [['close' => $closes]]],
    'meta' => ['currency' => $currency, 'longName' => 'Unilever PLC', 'shortName' => 'Unilever PLC', 'symbol' => 'UL'],
    'timestamp' => array_map(static fn (int $i): int => $yahooNow - (count($closes) - $i) * 6 * 3600, array_keys($closes))
]]]];
$parsedYahoo = stockParseYahooChart($yahooPayload('USD', [65.0, null, 66.0, 66.5]), 2.0);
$assert(
    $parsedYahoo !== null && array_column($parsedYahoo['rounds'], 'v') === [130.0, 132.0, 133.0],
    'closes are scaled by the multiplier and null bars are skipped'
);
$assert(stockParseYahooChart($yahooPayload('GBp', [65.0, 66.0]), 1.0) === null, 'a non-USD listing is refused');
$assert(stockParseYahooChart($yahooPayload('USD', [65.0]), 1.0) === null, 'one close is not a chart');
$assert(stockParseYahooChart(null, 1.0) === null, 'a failed read parses to nothing');

$assert(stockUnderlyingPriceIsPlausible(66.42, 65.20), 'a share tracking its token within a few percent is accepted');
$assert(!stockUnderlyingPriceIsPlausible(66.42, 640.0), 'a ticker that resolves to another security is refused');
$assert(stockUnderlyingPriceIsPlausible(66.42, null), 'with no token price there is nothing to compare against');

$ulToken = ['multiplier' => 1.0, 'name' => 'Unilever Plc', 'ticker' => 'UL'];
$underlying = stockReadUnderlyingSeries(
    $ulToken,
    '5D',
    65.2,
    static fn (string $url): ?array => str_contains($url, '/UL?interval=30m&range=1mo')
        ? $yahooPayload('USD', [64.0, 65.0, 66.0, 66.4])
        : null
);
$assert(
    $underlying !== null && $underlying['ticker'] === 'UL' && count($underlying['series']) >= 2,
    'a token without a feed charts its underlying share'
);
$assert(
    stockReadUnderlyingSeries($ulToken, '5D', 640.0, static fn (string $url): ?array => $yahooPayload('USD', [64.0, 66.4])) === null,
    'a series that disagrees with the token price falls back to no chart'
);
$assert(
    stockReadUnderlyingSeries($ulToken, '5D', 65.2, static fn (string $url): ?array => null) === null,
    'a Yahoo failure falls back to no chart'
);

$assert(
    stockReadUnderlyingSeries(
        ['multiplier' => 1.0, 'name' => 'Ultralife Corp', 'ticker' => 'UL'],
        '5D',
        66.0,
        static fn (string $url): ?array => $yahooPayload('USD', [64.0, 66.4])
    ) === null,
    'a chart whose listing is another company falls back to no chart'
);

$assert(stockCompanyNamesMatch('Unilever Plc', 'Unilever PLC'), 'suffix casing does not matter');
$assert(stockCompanyNamesMatch('Philip Morris International Inc.', 'Philip Morris International Inc.'), 'identical names match');
$assert(stockCompanyNamesMatch('General Electric Company', 'GE Aerospace'), 'a renamed company matches on its initials');
$assert(stockCompanyNamesMatch('Alphabet Inc. Class C', 'Alphabet Inc.'), 'share-class wording is ignored');
$assert(!stockCompanyNamesMatch('Unilever Plc', 'Ultralife Corporation'), 'a different company does not match');
$assert(!stockCompanyNamesMatch('Inc.', 'Unilever PLC'), 'a name of only suffixes never matches');

$sparkPayload = ['spark' => ['result' => [
    ['response' => [['meta' => ['currency' => 'USD', 'longName' => 'Philip Morris International Inc.', 'regularMarketPrice' => 187.8, 'regularMarketTime' => 1796000000, 'shortName' => 'Philip Morris International Inc', 'symbol' => 'PM']]], 'symbol' => 'PM'],
    ['response' => [['meta' => ['currency' => 'GBp', 'longName' => 'Unilever PLC', 'regularMarketPrice' => 4500, 'symbol' => 'ULVR.L']]], 'symbol' => 'ULVR.L']
]]];
$parsedSpark = stockParseYahooSpark($sparkPayload);
$assert(array_keys($parsedSpark) === ['PM'] && $parsedSpark['PM']['price'] === 187.8, 'spark keeps USD listings only');

$sparkTokens = [
    ['contractAddress' => '0xAA', 'multiplier' => 1.5588, 'name' => 'Philip Morris International Inc.', 'ticker' => 'PM'],
    ['contractAddress' => '0xBB', 'multiplier' => 1.0, 'name' => 'Rocket Companies, Inc.', 'ticker' => 'RKT'],
    ['contractAddress' => '0xCC', 'multiplier' => 1.0, 'name' => 'Some Other Business', 'ticker' => 'PM']
];
$sparkUrls = [];
$yahooRows = stockReadYahooPrices($sparkTokens, false, static function (array $urls) use (&$sparkUrls, $sparkPayload): array {
    $sparkUrls = $urls;
    return array_fill(0, count($urls), $sparkPayload);
}, 1796000100);
$assert(count($sparkUrls) === 1 && str_contains($sparkUrls[0], 'symbols=PM%2CRKT'), 'one spark request carries every ticker once');
$assert(($yahooRows['0xaa']['price'] ?? null) === round(187.8 * 1.5588, 6), 'a share price is scaled by the multiplier');
$assert(!isset($yahooRows['0xbb']), 'a ticker Yahoo did not answer has no price');
$assert(!isset($yahooRows['0xcc']), 'a ticker whose company name differs is refused');
$assert(
    stockReadYahooPrices($sparkTokens, false, static fn (array $urls): array => array_fill(0, count($urls), null)) === [],
    'a failed spark read prices nothing'
);
$assert(
    stockReadYahooPrices($sparkTokens, true, static function (array $urls): array {
        throw new RuntimeException('cache-only must not fetch');
    }) === [],
    'the cache-only path never goes upstream'
);

$ttlNow = 1796000000;
$assert(stockYahooEntryTtl(['p' => 66.4, 't' => $ttlNow - 60], $ttlNow) === 60, 'a trading ticker is re-read after a minute');
$assert(stockYahooEntryTtl(['p' => 66.4, 't' => $ttlNow - 7200], $ttlNow) === 900, 'a closed market is re-read after fifteen minutes');
$assert(stockYahooEntryTtl(['p' => null, 't' => null], $ttlNow) === 900, 'an unknown ticker is re-asked after fifteen minutes');

$dayS = 86400;
$sparkPoints = stockYahooSparkPoints(
    [[$ttlNow - 9 * $dayS, 50.0], [$ttlNow - 3 * $dayS, 60.0], [$ttlNow - 2 * $dayS, 62.0], [$ttlNow - 600, 63.0]],
    2.0,
    127.0,
    $ttlNow - 300,
    $ttlNow
);
$assert($sparkPoints === [120.0, 124.0, 127.0], 'a week of closes, scaled, without the current session, ending on the live price');

$historyRows = stockReadYahooPrices(
    [['contractAddress' => '0xAA', 'multiplier' => 1.0, 'name' => 'Philip Morris International Inc.', 'ticker' => 'PM']],
    false,
    static fn (array $urls): array => array_fill(0, count($urls), ['spark' => ['result' => [[
        'response' => [[
            'indicators' => ['quote' => [['close' => [180.0, 184.0, 187.8]]]],
            'meta' => ['currency' => 'USD', 'longName' => 'Philip Morris International Inc.', 'regularMarketChangePercent' => 2.07, 'regularMarketPrice' => 187.8, 'regularMarketTime' => $ttlNow - 120],
            'timestamp' => [$ttlNow - 2 * $dayS, $ttlNow - $dayS, $ttlNow - 120]
        ]],
        'symbol' => 'PM'
    ]]]]),
    $ttlNow
);
$assert(($historyRows['0xaa']['change24h'] ?? null) === 2.07, 'the day change comes from the same spark answer');
$assert(($historyRows['0xaa']['spark7d'] ?? null) === [180.0, 184.0, 187.8], 'the sparkline comes from the same spark answer');

// Market data comes from the Supabase table `tokenized_stock_markets`.
$marketRows = [
    ['contract_address' => '0xAA', 'liquidity_usd' => '1000000.75', 'price_usd' => 187.5, 'volume_24h_usd' => 62500, 'liquidity_checked_at' => '2026-12-12T12:00:00Z', 'relay_routable' => true],
    ['contract_address' => '0xbb', 'liquidity_usd' => 1.2, 'price_usd' => null, 'volume_24h_usd' => 0, 'liquidity_checked_at' => '2026-12-12T12:00:00Z', 'relay_routable' => null],
    ['contract_address' => '0xcc', 'liquidity_usd' => null, 'price_usd' => null, 'volume_24h_usd' => null, 'liquidity_checked_at' => null, 'relay_routable' => false],
    ['contract_address' => '0xdd', 'liquidity_usd' => 0, 'price_usd' => null, 'volume_24h_usd' => null, 'liquidity_checked_at' => null, 'relay_routable' => null]
];
$markets = stockReadMarkets(false, static fn (): array => $marketRows);
$assert(
    ($markets['0xaa'] ?? null) === ['l' => 1000000.75, 'p' => 187.5, 'v' => 62500.0, 'r' => true],
    'table rows are keyed by lowercase contract with numbers parsed'
);
$assert(($markets['0xbb']['l'] ?? null) === 1.2, 'a one-dollar pool is kept as it is');
$assert(($markets['0xcc']['r'] ?? null) === false && array_key_exists('l', $markets['0xcc'] ?? []) && $markets['0xcc']['l'] === null, 'a refused route with no pool answer stays a refusal');
$assert(array_key_exists('l', $markets['0xdd'] ?? []) && $markets['0xdd']['l'] === null, 'a depth DexScreener has not answered for is unknown, not zero');
$assert(stockReadMarkets(false, static fn (): ?array => null) === [], 'a failed Supabase read yields nothing in tests');
$assert(
    stockReadMarkets(true, static function (): array {
        throw new RuntimeException('cache-only must not fetch');
    }) === [],
    'the cache-only path never asks Supabase'
);

$assert(stockRowIsTradable(250.0, null) === true, 'a deep pool is tradable');
$assert(stockRowIsTradable(1.2, null) === true, 'there is no depth floor: any pool is tradable');
$assert(stockRowIsTradable(0.0, true) === true, 'a Relay route with no indexed pool is tradable');
$assert(stockRowIsTradable(0.0, false) === false, 'no pool and no route is not tradable');
$assert(stockRowIsTradable(0.0, null) === false, 'no pool and no route answer yet is not tradable');
$assert(stockRowIsTradable(null, null) === null, 'nothing known leaves tradable unset');

$navNow = 1796000000;
$assert(!stockNavPriceIsStale(gmdate('c', $navNow - 3600), $navNow), 'an hour-old NAV is current');
$assert(stockNavPriceIsStale(gmdate('c', $navNow - TOKENIZED_STOCKS_STALE_AFTER_SECONDS - 1), $navNow), 'a NAV past the bound is stale');
$assert(stockNavPriceIsStale(null, $navNow), 'a NAV without a timestamp is stale');

$dividend = stockNormalizeCorporateAction([
    'id' => '399166B9-8068-42a5-8924-8ce881d49376',
    'description' => 'Cash Dividend',
    'status' => 'CORPORATE_ACTION_STATUS_APPLIED',
    'announced_at' => '2026-11-12T01:36:05Z',
    'applied_at' => '2026-11-16T15:58:03Z',
    'multiplier_before' => 1,
    'multiplier_after' => 1.0005003893019802,
    'announcement_tx_hash' => '0x550e8608beff144bf7ee7ce20c397936749ae1f2db701324a0931cf8ded59c98',
    'execution_tx_hash' => '0x194cf3f65e657060df3425c76cf9b03c5cc19ca0c2afe647e4f882c18c50de40',
    'terms' => [
        'type' => 'CORPORATE_ACTION_TYPE_CASH_DIVIDEND',
        'ex_date' => '2026-11-12',
        'payment_date' => '2026-11-16',
        'dividend_rate_per_share' => '0.27'
    ]
]);
$assert(is_array($dividend) && $dividend['type'] === 'dividend', 'cash dividend is typed as a dividend');
$assert(($dividend['id'] ?? '') === '399166b9-8068-42a5-8924-8ce881d49376', 'action id is lowercased');
$assert(($dividend['status'] ?? '') === 'applied', 'applied status is shortened');
$assert(($dividend['dividendPerShare'] ?? null) === 0.27, 'dividend rate is parsed as a number');
$assert(($dividend['exDate'] ?? null) === '2026-11-12', 'ex-date is kept');
$assert(
    ($dividend['txHash'] ?? '') === '0x194cf3f65e657060df3425c76cf9b03c5cc19ca0c2afe647e4f882c18c50de40',
    'the execution transaction wins over the announcement'
);

$split = stockNormalizeCorporateAction([
    'id' => '4d449eba-9206-4c35-8c1e-921c20e864d5',
    'description' => '8-for-1 Stock Split',
    'status' => 'CORPORATE_ACTION_STATUS_ANNOUNCED'
]);
$assert(($split['type'] ?? '') === 'split', 'a list summary with Split in the name is a split');
$assert(($split['status'] ?? '') === 'announced', 'announced status is shortened');
$assert(
    ($split['splitNumerator'] ?? null) === 8.0 && ($split['splitDenominator'] ?? null) === 1.0,
    'split ratio falls back to the description when terms are missing'
);
$assert(is_array($split) && array_key_exists('multiplierAfter', $split) && $split['multiplierAfter'] === null, 'missing multipliers stay null');
$assert(stockNormalizeCorporateAction(['id' => 'nope']) === null, 'a malformed id is dropped');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

fwrite(STDOUT, "tokenized stocks tests passed\n");
