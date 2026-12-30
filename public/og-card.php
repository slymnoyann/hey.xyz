<?php

declare(strict_types=1);

require __DIR__ . '/og/bootstrap.php';
require_once __DIR__ . '/og/ogCard.inc.php';

header('X-Content-Type-Options: nosniff');
header('Access-Control-Allow-Origin: *');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'GET' && $method !== 'HEAD') {
    http_response_code(405);
    header('Cache-Control: no-store');
    exit;
}

if (isset($_GET['stock'])) {
    require_once __DIR__ . '/og/stockCard.inc.php';
    heyStockCardRespond($_GET['stock'], $method);
    exit;
}

$params = heyOgCardRequestParams();
$etag = '"card-' . sha1(json_encode($params)) . '"';

if ($params['title'] === '' || !heyOgCardAvailable()) {
    header('Location: ' . DEFAULT_OG_IMAGE, true, 302);
    header('Cache-Control: public, max-age=300');
    exit;
}

$ifNoneMatch = trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? ''));

if ($ifNoneMatch !== '' && $ifNoneMatch === $etag) {
    http_response_code(304);
    header('ETag: ' . $etag);
    header('X-Robots-Tag: index, follow');
    header('Cache-Control: public, max-age=604800, s-maxage=2592000, immutable');
    exit;
}

// Cache hits are a file read, so they skip the per-IP budget. Only cold
// renders consume it; crawlers walking a sitemap must not trip the limiter.
$png = null;
$cachePath = heyOgCardCachePath($params);

if (is_file($cachePath)) {
    $cached = @file_get_contents($cachePath);
    $png = is_string($cached) && $cached !== '' ? $cached : null;
}

if ($png === null) {
    if (!heyOgCacheConsumeRateLimit('rate-og-card', heyOgClientIp(), 600, 60)) {
        http_response_code(429);
        header('Cache-Control: no-store');
        exit;
    }

    $png = heyOgCardRender($params);
}

if ($png === null) {
    header('Location: ' . DEFAULT_OG_IMAGE, true, 302);
    header('Cache-Control: public, max-age=300');
    exit;
}

http_response_code(200);
header('Content-Type: image/png');
header('Content-Length: ' . strlen($png));
header('ETag: ' . $etag);
header('X-Robots-Tag: index, follow');
header('Cache-Control: public, max-age=604800, s-maxage=2592000, immutable');

if ($method === 'HEAD') {
    exit;
}

echo $png;
