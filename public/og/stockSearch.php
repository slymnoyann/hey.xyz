<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/stableOgCards.inc.php';
require_once __DIR__ . '/tokenizedStocks.inc.php';
require_once __DIR__ . '/stockCard.inc.php';

$siteUrl = resolveSiteUrl();
$query = rawurldecode(trim((string) ($_GET['q'] ?? '')));
$type = trim((string) ($_GET['type'] ?? ''));

$serveNoIndex = static function () use ($siteUrl): void {
    $cardImage = heyStableOgCardUrl('search', $siteUrl);

    sendOgResponse(buildOgHtml(
        $siteUrl . '/search',
        'Search • Hey',
        'Search posts, profiles, communities, and tokenized stocks on Hey.',
        $cardImage,
        'website',
        null,
        true,
        heyOgCardImageMeta($cardImage, 'Search Hey')
    ), 200, false, 'private, no-store');
};

if ($type !== 'posts' || $query === '' || !str_starts_with($query, '$')) {
    $serveNoIndex();
}

$catalog = stockReadCatalog();
// The candidate helper documents that the caller strips the sigil; passing
// `$TSLAc` through unresolved made all 268 stock sitemap URLs render the
// generic noindex "Search" card instead of the stock page.
$token = stockResolveCatalogToken($catalog, ltrim($query, '$'));

if (!is_array($token)) {
    $serveNoIndex();
}

$symbol = trim((string) ($token['symbol'] ?? ''));
$name = trim((string) ($token['name'] ?? ''));

if ($symbol === '') {
    $serveNoIndex();
}

$cashtag = str_starts_with($symbol, '$') ? $symbol : '$' . $symbol;
$title = $cashtag . ' tokenized stock posts on Hey';
$description = 'Read Hey posts about ' . $cashtag . ' (' . ($name !== '' ? $name : $cashtag) . '), a tokenized stock on Base. Trade it and follow posts on Hey.';
$canonicalUrl = $siteUrl . '/search?q=' . rawurlencode($cashtag) . '&type=posts';
$body = '<h1>' . escapeHtml($title) . '</h1>'
    . '<p>' . escapeHtml($description) . '</p>'
    . '<nav aria-label="' . escapeHtml($cashtag) . '"><ul>'
    . '<li><a href="'
    . escapeHtml($siteUrl . '/stock/' . rawurlencode($symbol))
    . '">'
    . escapeHtml($cashtag . ' price and chart')
    . '</a></li>'
    . '<li><a href="'
    . escapeHtml($siteUrl . '/stock')
    . '">All tokenized stocks</a></li>'
    . '</ul></nav>'
    . '<nav aria-label="Hey"><a href="' . escapeHtml($siteUrl) . '">Hey</a></nav>';

$cardFallback = [
    'title' => $cashtag,
    'description' => $name !== '' ? $name . ' — tokenized stock on Base. See posts and the live chart on Hey.' : $description,
    'kicker' => 'Tokenized stock',
    'subtitle' => $name !== '' ? $name . ' · Base' : 'Base'
];
$cardImage = heyStockCardUrlForSymbol($symbol, $siteUrl) ?? heyBakedCardUrl(
    heyBakedCardFile('search', ltrim($symbol, '$')) ?? '',
    $siteUrl,
    $cardFallback
);

sendOgResponse(buildOgHtml(
    $canonicalUrl,
    $title,
    $description,
    $cardImage,
    'website',
    null,
    true,
    heyOgCardImageMeta($cardImage, $title),
    null,
    null,
    null,
    null,
    null,
    wrapHeyPrerenderArticle($body, 'hey-pr--simple')
));
