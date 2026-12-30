<?php

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

require __DIR__ . '/og/bootstrap.php';
require_once __DIR__ . '/og/unfurl.inc.php';

if (PHP_SAPI !== 'cli') {
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    header('X-Content-Type-Options: nosniff');
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($method !== 'GET') {
    unfurlSendJson(['error' => 'Method not allowed', 'reason' => 'invalid', 'detail' => 'method'], 405, 'invalid');
}

$rawUrl = trim((string) ($_GET['url'] ?? ''));

if ($rawUrl === '' || strlen($rawUrl) > UNFURL_MAX_URL_LENGTH) {
    unfurlSendJson(
        ['detail' => 'url', 'error' => 'Missing or invalid url parameter', 'reason' => 'invalid'],
        400,
        'invalid'
    );
}

$scheme = strtolower((string) (parse_url($rawUrl, PHP_URL_SCHEME) ?? ''));

if (!in_array($scheme, UNFURL_ALLOWED_SCHEMES, true)) {
    unfurlSendJson(['detail' => 'scheme', 'error' => 'Invalid url', 'reason' => 'invalid'], 400, 'invalid');
}

$normalizedForLimit = normalizeUnfurlTargetUrl($rawUrl);
$cachedForLimit = $normalizedForLimit !== null ? readUnfurlCache($normalizedForLimit) : null;
$isCacheHit = is_array($cachedForLimit) && unfurlCachedPayloadIsUsable($cachedForLimit);

if (!$isCacheHit && !unfurlConsumeRateLimit()) {
    unfurlSendJson(
        ['detail' => '', 'error' => 'Too many requests', 'reason' => 'upstream'],
        429,
        'wait'
    );
}

try {
    $result = resolveUnfurlResult($rawUrl);
} catch (Throwable $error) {
    error_log('unfurl fetch failed: ' . $error->getMessage());
    $synthetic = function_exists('embedUnfurlSyntheticBlock') && embedUnfurlSyntheticBlock();
    $mapped = $synthetic
        ? unfurlMapBlocked(true, 'skipped')
        : unfurlPresentFailure('upstream', unfurlRedactDetail($error->getMessage()));
    $normalized = normalizeUnfurlTargetUrl($rawUrl);

    if ($mapped['cache'] && $normalized !== null) {
        writeUnfurlCache($normalized, $mapped['cacheKind'], null);
    }

    unfurlSendJson($mapped['body'], $mapped['status'], $mapped['cacheKind']);
}

$kind = (string) ($result['kind'] ?? 'upstream');

if (($kind === 'ok' || $kind === 'held') && is_array($result['payload'])) {
    unfurlSendJson($result['payload'], 200, $kind);
}

$failure = $kind === 'invalid' && embedUnfurlSyntheticBlock()
    ? unfurlMapBlocked(true, (string) ($result['detail'] ?? 'skipped'))
    : unfurlPresentFailure($kind, (string) ($result['detail'] ?? ''));

unfurlSendJson($failure['body'], $failure['status'], $failure['cacheKind']);

/**
 * @param array<string, mixed> $payload
 */
function unfurlSendJson(array $payload, int $status, string $cacheKind): void
{
    // Return HTTP 200 with ok=false for "no preview" outcomes (404/422) so
    // browsers and Googlebot do not log noisy 4xx XHR errors to the console.
    if (PHP_SAPI !== 'cli' && ($status === 404 || $status === 422)) {
        $payload['ok'] = false;
        $status = 200;
    }

    $body = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

    if (PHP_SAPI === 'cli') {
        echo $status . "\n" . (is_string($body) ? $body : '{}');
        exit;
    }

    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: ' . unfurlResponseCacheControl($cacheKind));
    echo is_string($body) ? $body : '{}';
    exit;
}
