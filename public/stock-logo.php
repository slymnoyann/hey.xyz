<?php

declare(strict_types=1);

// A warning printed ahead of the bytes would leave a broken picture.
ini_set('display_errors', '0');

/**
 * One tokenized stock's logo, from this origin.
 *
 * Pages show the logos straight from Coinbase. Drawing one into the shared
 * portfolio image is different: a canvas may only read a cross-origin picture
 * whose host allows it, and Coinbase allows its own site alone.
 */
require __DIR__ . '/og/bootstrap.php';
require_once __DIR__ . '/og/stockLogo.inc.php';
require_once __DIR__ . '/og/unfurl.inc.php';

header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'GET' && $method !== 'HEAD') {
    http_response_code(405);
    header('Cache-Control: no-store');
    exit;
}

$symbol = (string) ($_GET['symbol'] ?? '');

if (preg_match('/^[A-Za-z0-9][A-Za-z0-9.-]{0,15}$/', $symbol) !== 1) {
    http_response_code(404);
    header('Cache-Control: no-store');
    exit;
}

// One shared image asks for up to seven logos.
if (!heyOgCacheConsumeRateLimit('rate-stock-logo', unfurlClientIp(), 240, 60)) {
    http_response_code(429);
    header('Cache-Control: no-store');
    exit;
}

$logo = stockLogoFetch($symbol);

if ($logo === null) {
    http_response_code(502);
    header('Cache-Control: no-store');
    exit;
}

http_response_code(200);
header('Content-Type: image/png');
header('Cache-Control: public, max-age=604800, s-maxage=604800');

if ($method === 'HEAD') {
    exit;
}

echo $logo;
