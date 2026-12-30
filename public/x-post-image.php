<?php

declare(strict_types=1);

require __DIR__ . '/og/bootstrap.php';
require_once __DIR__ . '/og/unfurl.inc.php';

header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'GET' && $method !== 'HEAD') {
    http_response_code(405);
    header('Cache-Control: no-store');
    exit;
}

$id = (string) ($_GET['id'] ?? '');

if (preg_match('/^\d{1,19}$/', $id) !== 1) {
    http_response_code(404);
    header('Cache-Control: no-store');
    exit;
}

if (!heyOgCacheConsumeRateLimit('rate-x-post-image', unfurlClientIp(), 120, 60)) {
    http_response_code(429);
    header('Cache-Control: no-store');
    exit;
}

$fetched = xPostImageFetch($id);

if ($fetched === null) {
    http_response_code(502);
    header('Cache-Control: no-store');
    exit;
}

http_response_code(200);
header('Content-Type: image/png');
header('Cache-Control: public, max-age=86400, s-maxage=86400');

if ($method === 'HEAD') {
    exit;
}

echo $fetched;

/** The post as X itself draws it. */
function xPostImageFetch(string $id): ?string
{
    $bytes = heyBotRead("https://jf.x.com/images/post/$id.png", 8, 'image/png,image/*;q=0.8')['body'] ?? '';

    return strlen($bytes) <= 2 * 1024 * 1024 && str_starts_with($bytes, "\x89PNG") ? $bytes : null;
}
