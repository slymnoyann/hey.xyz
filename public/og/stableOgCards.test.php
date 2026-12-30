<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/ogCard.inc.php';
require_once __DIR__ . '/stableOgCards.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$siteUrl = 'https://hey.xyz';
$cards = heyStableOgCards();
$assert(isset($cards['community'], $cards['terms'], $cards['stock'], $cards['bridge']), 'stable pages are registered');

foreach ($cards as $key => $card) {
    $disk = heyStableOgCardDiskPath($key);
    $assert($disk !== null && is_file($disk), "{$key} has a baked PNG");

    if ($disk === null || !is_file($disk)) {
        continue;
    }

    $bytes = (string) file_get_contents($disk);
    $assert(str_starts_with($bytes, "\x89PNG\r\n\x1a\n"), "{$key} is a PNG");
    $assert(
        strtok(heyStableOgCardUrl($key, $siteUrl), '?') === $siteUrl . '/og/cards/' . $card['file'],
        "{$key} og:image is the baked file"
    );
}

$assert(is_file(__DIR__ . '/cards/bridge-arbitrum.png'), 'a bridge network card is baked');
$assert(
    heyBakedCardUrl('bridge-arbitrum.png', $siteUrl, ['title' => 'Arbitrum']) === $siteUrl . '/og/cards/bridge-arbitrum.png?v=2',
    'bridge network og:image is the baked file, at the address of its newest drawing'
);
$assert(
    heyBakedCardUrl('stock-aaplc.png', $siteUrl, ['title' => 'Apple']) === $siteUrl . '/og/cards/stock-aaplc.png',
    'a set that was not drawn anew keeps its address'
);
$stockCards = glob(__DIR__ . '/cards/stock-*.png') ?: [];
$searchCards = glob(__DIR__ . '/cards/search-*.png') ?: [];
$assert(count($stockCards) > 200, 'tokenized stock pages have baked cards');
$assert(count($searchCards) > 200, 'cashtag search pages have baked cards');
$assert(
    count($stockCards) === count($searchCards),
    'each stock page card has a matching search card'
);

$meta = heyOgCardImageMeta($siteUrl . '/og/cards/community.png', 'Communities on Hey');
$said = array_column($meta, 'content', 'property');
$assert(
    ($said['og:image:width'] ?? '') === '1200' && ($said['og:image:height'] ?? '') === '630',
    'baked cards keep share dimensions'
);

if ($failed > 0) {
    fwrite(STDERR, "stableOgCards.test.php: {$failed} assertion(s) failed\n");
    exit(1);
}

echo "stableOgCards.test.php: OK\n";
