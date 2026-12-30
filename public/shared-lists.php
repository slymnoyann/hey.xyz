<?php

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

require_once __DIR__ . '/og/sharedLists.inc.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
    http_response_code(405);
    exit;
}

$lists = heySharedLists();

if ($lists === null) {
    // The browser then reads the tables itself, as before.
    http_response_code(503);
    header('Cache-Control: no-store');
    echo '{}';
    exit;
}

// `some` is an object even when empty, or after a round trip through the cache.
$lists['excluded']['some'] = (object) ($lists['excluded']['some'] ?? []);

header('Cache-Control: public, max-age=300, s-maxage=300, stale-while-revalidate=600');
echo json_encode($lists, JSON_UNESCAPED_SLASHES);
