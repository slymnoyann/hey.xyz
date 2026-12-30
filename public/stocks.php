<?php

declare(strict_types=1);

require_once __DIR__ . '/og/tokenizedStocks.inc.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($method !== 'GET') {
    stockSendJson(['error' => 'Method not allowed'], 405, 'invalid');
}

// Someone opened the address itself; the page they want is /stock. Only the
// bare address: the app always sends a query, so a redirect kept by a cache
// can never answer one of its requests.
if (
    ($_SERVER['QUERY_STRING'] ?? '') === ''
    && ($_SERVER['HTTP_SEC_FETCH_DEST'] ?? '') === 'document'
) {
    header('Cache-Control: no-store');
    header('CDN-Cache-Control: no-store');
    header('Location: /stock', true, 302);
    exit;
}

if (!stockConsumeRateLimit()) {
    stockSendJson(['error' => 'Too many requests'], 429, 'invalid');
}

/** Cashtags are handed over without the sigil, but accept it defensively. */
$rawSymbol = ltrim(trim((string) ($_GET['symbol'] ?? '')), '$');
$range = (string) ($_GET['range'] ?? '');
/**
 * A post embed only needs the rows for the cashtags it is about to draw, so it
 * asks for those instead of the whole market. Without this branch the embed had
 * to wait for the market-wide price walk (seconds) before it could even decide
 * whether `$AMDc` was a stock.
 */
$rawSymbols = trim((string) ($_GET['symbols'] ?? ''));

if ($rawSymbols !== '') {
    $requested = preg_split('/[\s,]+/', $rawSymbols) ?: [];
    $requested = array_slice(
        array_values(array_filter(array_map('trim', $requested), static fn (string $value): bool => $value !== '')),
        0,
        TOKENIZED_STOCKS_MAX_BATCH_SYMBOLS
    );

    try {
        $catalog = stockReadCatalog();
        $contracts = [];
        $symbols = [];
        foreach ($requested as $candidate) {
            $token = stockResolveCatalogToken($catalog, $candidate);
            if ($token !== null) {
                $contracts[] = (string) $token['contractAddress'];

                $symbol = (string) $token['symbol'];
                if (!in_array($symbol, $symbols, true)) {
                    $symbols[] = $symbol;
                }
            }
        }

        /**
         * Bundle the default-range detail alongside the catalog rows so a card
         * needs one round trip instead of two. Capped to the visible window:
         * the cashtags are all resolved above, but only the first few carry a
         * chart, keeping one post from amplifying into a series walk per tag.
         */
        $stocks = [];
        foreach (array_slice($symbols, 0, TOKENIZED_STOCKS_BATCH_DETAIL_LIMIT) as $symbol) {
            $stock = stockBuildPayload($symbol, TOKENIZED_STOCKS_DEFAULT_RANGE);
            if ($stock !== null) {
                $stocks[$symbol] = $stock;
            }
        }

        // An empty list is a valid answer: either nothing was asked or none of
        // the cashtags is a tokenized stock, and the client must learn that
        // rather than fall back to the whole catalog.
        stockSendJson(
            [
                'ranges' => STOCK_RANGES,
                'tokens' => stockListTokens($contracts),
                'stocks' => $stocks
            ],
            200,
            'ok'
        );
    } catch (Throwable $error) {
        error_log('tokenized stock batch lookup failed: ' . $error->getMessage());
        stockSendJson(['error' => 'Upstream fetch failed'], 502, 'invalid');
    }
}

/** Dividends and splits for one token: `/stocks?actions=AAPLc`. */
$rawActionsSymbol = ltrim(trim((string) ($_GET['actions'] ?? '')), '$');

if ($rawActionsSymbol !== '') {
    if (strlen($rawActionsSymbol) > TOKENIZED_STOCKS_MAX_RAW_SYMBOL_LENGTH) {
        stockSendJson(['error' => 'Invalid symbol'], 400, 'invalid');
    }

    try {
        $token = stockResolveCatalogToken(stockReadCatalog(), $rawActionsSymbol);
        if ($token === null) {
            stockSendJson(['actions' => []], 200, 'missing');
        }

        $actions = stockReadCorporateActions((string) $token['symbol']);
    } catch (Throwable $error) {
        error_log('tokenized stock corporate actions failed: ' . $error->getMessage());
        $actions = null;
    }

    if ($actions === null) {
        // Not 'invalid': that kind is edge-cached for a day, and an upstream
        // blip must not hide the section that long.
        stockSendJson(['error' => 'Upstream fetch failed'], 502, 'upstream');
    }

    stockSendJson(['actions' => $actions], 200, 'actions');
}

if ($rawSymbol === '') {
    $fast = (string) ($_GET['fast'] ?? '') === '1';
    stockSendJson(
        ['ranges' => STOCK_RANGES, 'tokens' => stockListTokens(null, $fast)],
        200,
        'catalog'
    );
}

if (strlen($rawSymbol) > TOKENIZED_STOCKS_MAX_RAW_SYMBOL_LENGTH) {
    stockSendJson(['error' => 'Invalid symbol'], 400, 'invalid');
}

try {
    $stock = stockBuildPayload($rawSymbol, $range);
} catch (Throwable $error) {
    error_log('tokenized stock lookup failed: ' . $error->getMessage());
    stockSendJson(['error' => 'Upstream fetch failed'], 502, 'invalid');
}

// A null stock is a definitive "not a tokenized stock" answer, and the client
// treats a missing body as a failed request, so every resolution has to be sent
// — including the negative one. Without this the branch fell off the end of the
// script: PHP answered 200 with an empty text/html body, `response.json()`
// threw on the client, and the card silently dropped to its catalog price with
// no chart (the Node dev proxy had always sent this payload).
stockSendJson(
    ['stock' => $stock],
    200,
    $stock === null
        ? 'missing'
        : (
            !empty($stock['hasSeries'])
            && (!isset($stock['series']) || !is_array($stock['series']) || count($stock['series']) < 2)
                ? 'thin'
                : 'ok'
        )
);

/**
 * Prices are reused server-side for only a few seconds (`TOKENIZED_STOCKS_PRICE_TTL_SECONDS`)
 * and are never stored in a browser or at the edge: these responses carry
 * `no-store`, because a `max-age` or an `s-maxage` would let a reload be answered
 * with the body it already had, which is exactly what made the numbers look
 * stuck. The flip side is that every reload reaches PHP and triggers server-side
 * Coinbase and Relay reads — add a Cloudflare rate-limit rule for /stocks* rather
 * than a cache rule. A null stock is a definitive "not a tokenized stock" answer
 * and stays cached briefly so a feed full of cashtags cannot amplify.
 *
 * @param array<string, mixed> $payload
 */
function stockSendJson(array $payload, int $status, string $cacheKind): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: ' . stockResponseCacheControl($cacheKind));
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
