<?php

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

require_once __DIR__ . '/og/vitals.inc.php';

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(vitalsReport(), JSON_PRETTY_PRINT);
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    exit;
}

$site = (string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin');
$agent = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
$view = $site === 'same-origin' && preg_match('/bot|crawl|spider|headless|lighthouse/i', $agent) !== 1
    ? vitalsParse((string) file_get_contents('php://input', false, null, 0, VITALS_MAX_BODY_BYTES + 1))
    : null;

// The address is only the key of a one-minute counter that stops floods, as on /unfurl.
$actor = hash('sha256', (string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? ''));

if ($view !== null && heyOgCacheConsumeRateLimit('rate-vitals', $actor, VITALS_RATE_LIMIT_MAX, 60)) {
    vitalsRecord($view);
}

http_response_code(204);
