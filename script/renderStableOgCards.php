<?php

declare(strict_types=1);

/**
 * Draws each stable page card once into public/og/cards.
 *
 * Usage: php script/renderStableOgCards.php
 */

if (PHP_SAPI !== 'cli') {
    fwrite(STDERR, "renderStableOgCards.php is CLI only\n");
    exit(1);
}

ini_set('max_execution_time', '0');
set_time_limit(0);

require __DIR__ . '/../public/og/bootstrap.php';
set_time_limit(0);
require_once __DIR__ . '/../public/og/ogCard.inc.php';
require_once __DIR__ . '/../public/og/stableOgCards.inc.php';
require_once __DIR__ . '/../public/og/tokenizedStocks.inc.php';

if (!heyOgCardAvailable()) {
    fwrite(STDERR, "GD with FreeType is required to draw stable OG cards\n");
    exit(1);
}

$dir = dirname(__DIR__) . '/public/og/cards';

if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
    fwrite(STDERR, "Could not create {$dir}\n");
    exit(1);
}

$failed = 0;
$cards = array_merge(
    array_values(heyStableOgCards()),
    heyBridgeNetworkOgCards(),
    heyTokenizedStockOgCards(stockReadCatalog())
);

foreach ($cards as $card) {
    $path = $dir . '/' . $card['file'];
    $existing = is_file($path) ? (string) file_get_contents($path, false, null, 0, 8) : '';

    if (str_starts_with($existing, "\x89PNG\r\n\x1a\n")) {
        continue;
    }

    $png = heyOgCardDraw(heyStableOgCardDrawParams($card));

    if (!is_string($png) || !str_starts_with($png, "\x89PNG\r\n\x1a\n")) {
        fwrite(STDERR, "draw failed: {$card['file']}\n");
        $failed++;
        continue;
    }

    if (file_put_contents($path, $png) === false) {
        fwrite(STDERR, "write failed: {$path}\n");
        $failed++;
        continue;
    }

    echo $card['file'] . ' ' . strlen($png) . "\n";
}

if ($failed > 0) {
    exit(1);
}
