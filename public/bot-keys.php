<?php

declare(strict_types=1);

/**
 * HeyBot's public key, at /.well-known/http-message-signatures-directory.
 *
 * A site, or Cloudflare for it, checks the bot's signed requests against this
 * key (https://hey.xyz/bot). The first visit after the site is set up makes it.
 */

ini_set('display_errors', '0');
ini_set('log_errors', '1');

require_once __DIR__ . '/og/heyBot.inc.php';

// Signed fresh for every visit: an old copy would show an expired signature.
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
$isLocal = PHP_SAPI === 'cli-server';

// Signed for this site only. A copy of the key under another name is not HeyBot.
if ($host !== 'hey.xyz' && !$isLocal) {
    http_response_code(404);
    exit;
}

$directory = heyBotKeyDirectory($host, !$isLocal);

if ($directory === null) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo function_exists('sodium_crypto_sign_detached')
        ? "No key yet: the server could not write its key file.\n"
        : "No key yet: the PHP extension \"sodium\" is off on this server.\n";
    exit;
}

foreach ($directory['headers'] as $header) {
    header($header);
}

echo $directory['body'];
