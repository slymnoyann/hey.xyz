<?php

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

require __DIR__ . '/og/bootstrap.php';

/**
 * The Lens accounts web3.bio links to a wallet, for the "other accounts" of a
 * profile. Every profile visit used to call the `web3-bio-profile` function,
 * 18,000 times a day, for an answer that hardly ever changes. The site asks
 * once a week per wallet, for everybody. Nothing found is kept for a day: the
 * function also answers with an empty list while web3.bio is away.
 */
const HEY_LENS_IDENTITIES_TTL_SECONDS = 604800;
const HEY_LENS_IDENTITIES_NONE_TTL_SECONDS = 86400;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

$owner = heyOgCacheNormalizeAddress((string) ($_GET['owner'] ?? ''));

if ($owner === null || !in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
    http_response_code($owner === null ? 400 : 405);
    header('Cache-Control: no-store');
    echo '{}';
    exit;
}

$now = heyOgDiskCacheNow();
$row = heyOgCacheGet('lens_identities', $owner);
$lens = $row === null ? null : (heyOgCacheDecodeEnvelope($row['body'])['value'] ?? null);

if ($row === null || $row['expires_at'] < $now) {
    $url = rtrim(heyPublicEnv('VITE_SUPABASE_URL'), '/');
    $key = heyPublicEnv('VITE_SUPABASE_ANON_KEY');
    $raw = $url === '' || $key === '' ? null : heyOgSideRead([
        'headers' => ["apikey: $key", "Authorization: Bearer $key", 'Accept: application/json'],
        'timeout' => 9,
        'url' => "$url/functions/v1/web3-bio-profile?owner=$owner"
    ]);
    $found = json_decode((string) $raw, true)['lens'] ?? null;
    $body = is_array($found) ? heyOgCacheEncodeFound($found) : null;

    if ($body !== null) {
        $lens = $found;
        $ttl = $found === [] ? HEY_LENS_IDENTITIES_NONE_TTL_SECONDS : HEY_LENS_IDENTITIES_TTL_SECONDS;
        heyOgCachePut('lens_identities', $owner, $body, $now, $now + $ttl);
    }
}

if (!is_array($lens)) {
    // The browser asks the function itself then.
    http_response_code(503);
    header('Cache-Control: no-store');
    echo '{}';
    exit;
}

header('Cache-Control: public, max-age=86400');
echo json_encode(['lens' => $lens], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
