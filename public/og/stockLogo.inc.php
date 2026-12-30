<?php

declare(strict_types=1);

/**
 * A tokenized stock's logo as Coinbase keeps it, for the pictures drawn here:
 * stock-logo.php hands it to the app's canvas, stockCard.inc.php draws it.
 */

require_once __DIR__ . '/heyBot.inc.php';

/**
 * Coinbase answers the symbol with a redirect to its icon store. That one hop
 * is followed by hand, and only to that store, so no response can point this
 * server anywhere else.
 */
function stockLogoFetch(string $symbol): ?string
{
    $listed = stockLogoRequest(
        'https://api.coinbase.com/v1/tokenized-stocks/images/' . rawurlencode($symbol) . '.png'
    );

    if ($listed === null) {
        return null;
    }

    if ($listed['status'] === 200) {
        return stockLogoPng($listed['body']);
    }

    if (
        !in_array($listed['status'], [301, 302, 303, 307, 308], true)
        || preg_match('#^https://metadata\.coinbase\.com/[A-Za-z0-9_/-]+\.png$#', $listed['location']) !== 1
    ) {
        return null;
    }

    $stored = stockLogoRequest($listed['location']);

    return $stored !== null && $stored['status'] === 200 ? stockLogoPng($stored['body']) : null;
}

/** @return array{body: string, location: string, status: int}|null */
function stockLogoRequest(string $url): ?array
{
    if (!function_exists('curl_init')) {
        return null;
    }

    $handle = curl_init($url);
    if ($handle === false) {
        return null;
    }

    curl_setopt_array($handle, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_TIMEOUT => 6,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_HTTPHEADER => ['Accept: image/png,image/*;q=0.8'],
        CURLOPT_USERAGENT => HEY_API_USER_AGENT
    ]);

    if (defined('CURLPROTO_HTTPS')) {
        curl_setopt($handle, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS);
    }

    $body = curl_exec($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    $location = (string) curl_getinfo($handle, CURLINFO_REDIRECT_URL);
    $errno = curl_errno($handle);

    return $body === false || $errno !== 0
        ? null
        : ['body' => (string) $body, 'location' => $location, 'status' => $status];
}

function stockLogoPng(string $bytes): ?string
{
    return $bytes !== '' && strlen($bytes) <= 1024 * 1024 && str_starts_with($bytes, "\x89PNG")
        ? $bytes
        : null;
}
