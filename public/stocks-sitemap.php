<?php

declare(strict_types=1);

require_once __DIR__ . '/og/tokenizedStocks.inc.php';

/**
 * Live sitemap of Coinbase tokenized stocks. Each URL is the indexable
 * /stock/{symbol} page. Search URLs stay noindex and are not listed.
 */

header('X-Content-Type-Options: nosniff');

try {
    $catalog = stockReadCatalog();
} catch (Throwable) {
    $catalog = stockCacheRead('catalog', true);
}

if (!is_array($catalog)) {
    $catalog = [];
}

$tokens = is_array($catalog['tokens'] ?? null) ? $catalog['tokens'] : [];
$symbols = [];
$bySymbol = [];

foreach ($tokens as $token) {
    if (!is_array($token)) {
        continue;
    }

    $symbol = trim((string) ($token['symbol'] ?? ''));
    if ($symbol !== '') {
        $symbols[] = ltrim($symbol, '$');
        $bySymbol[ltrim($symbol, '$')] = $token;
    }
}

$symbols = array_values(array_unique($symbols));
sort($symbols, SORT_STRING);
$lastmods = $symbols === [] ? [] : stockSitemapLastmods($bySymbol);

if ($symbols === []) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Hey-OG-Reason: stock-catalog-unavailable');
    echo 'Stock catalog is unavailable';
    exit;
}

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=900');

$lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
];

$append = static function (string $path, ?string $lastmod) use (&$lines): void {
    $loc = 'https://hey.xyz' . $path;
    $lastmodTag = $lastmod !== null ? '<lastmod>' . $lastmod . '</lastmod>' : '';
    $lines[] = '  <url><loc>'
        . htmlspecialchars($loc, ENT_XML1 | ENT_QUOTES, 'UTF-8')
        . '</loc>'
        . $lastmodTag
        . '</url>';
};

// The list changes when any stock does.
$append('/stock', $lastmods === [] ? null : max($lastmods));

foreach ($symbols as $symbol) {
    $append('/stock/' . rawurlencode($symbol), $lastmods[$symbol] ?? null);
}

/**
 * The day each stock page last changed in a way worth recrawling: listed,
 * renamed, a new ISIN, icon or share ratio. Prices are not part of it — a
 * `lastmod` that always says "today" is one search engines learn to ignore.
 * The fingerprints are stored so a later read can tell what changed; a stock
 * seen for the first time gets today's date.
 *
 * @param array<string, array<string, mixed>> $bySymbol
 * @return array<string, string> symbol => Y-m-d
 */
function stockSitemapLastmods(array $bySymbol): array
{
    $store = stockCacheRead('sitemap_lastmod', true);
    $store = is_array($store) ? $store : [];
    $today = gmdate('Y-m-d');
    $changed = false;
    $lastmods = [];

    foreach ($bySymbol as $symbol => $token) {
        $fingerprint = md5(json_encode([
            $token['contractAddress'] ?? null,
            $token['name'] ?? null,
            $token['isin'] ?? null,
            $token['iconUrl'] ?? null,
            $token['multiplier'] ?? null
        ]) ?: '');
        $entry = is_array($store[$symbol] ?? null) ? $store[$symbol] : null;

        if ($entry === null || ($entry['h'] ?? null) !== $fingerprint) {
            $entry = ['d' => $today, 'h' => $fingerprint];
            $store[$symbol] = $entry;
            $changed = true;
        }

        $lastmods[$symbol] = (string) $entry['d'];
    }

    if ($changed) {
        stockCacheWrite('sitemap_lastmod', $store, 400 * 86400);
    }

    return $lastmods;
}

$lines[] = '</urlset>';

echo implode("\n", $lines) . "\n";
