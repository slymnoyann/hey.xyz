<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/stockCard.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$cacheDir = sys_get_temp_dir() . '/hey-stock-card-' . getmypid();
putenv('HEY_OG_CACHE_DIR=' . $cacheDir);

/** Six days of prices, one every four hours. */
$payload = static function (array $values, ?float $price = null, array $more = []): array {
    $series = [];

    foreach ($values as $index => $value) {
        $series[] = ['t' => (1798000000 + $index * 14400) * 1000, 'v' => $value];
    }

    return $more + [
        'name' => 'NVIDIA Corporation',
        'price' => ['value' => $price ?? end($values)],
        'series' => $series,
        'symbol' => 'NVDAc'
    ];
};
$rising = array_map(static fn (int $step): float => 100.0 + $step, range(0, 35));

// What it says.
$data = heyStockCardData($payload($rising, 141.0));
$assert($data !== null && $data['name'] === 'NVIDIA', 'the name people say, without the legal form');
$assert(($data['cashtag'] ?? '') === '$NVDAc', 'the cashtag carries its sign once');
$assert(abs(($data['change'] ?? 0) - 41.0) < 0.001, 'the change runs from the first price to the printed one');
$assert(($data['points'][count($data['points'] ?? []) - 1] ?? 0) === 141.0, 'the line ends on the printed price');
$assert(count(heyStockCardData($payload(array_fill(0, 1000, 5.0)))['points']) <= HEY_STOCK_CARD_MAX_POINTS + 1, 'a long history is thinned out');

// When there is nothing to say.
$assert(heyStockCardData(null) === null, 'an unknown stock has no card');
$assert(heyStockCardData($payload([1.0, 2.0, 3.0])) === null, 'three prices are not a line');
$assert(heyStockCardData(['price' => null] + $payload($rising)) === null, 'no price, no card');
$assert(heyStockCardData($payload($rising, 0.0)) === null, 'a price of nothing is no price');
$assert(heyStockCardUrl(null, 'https://hey.xyz') === null, 'and no address either');

// Where it lives.
$url = (string) heyStockCardUrl($payload($rising), 'https://hey.xyz/');
$assert(str_starts_with($url, 'https://hey.xyz/og-card?stock=NVDAc&d='), 'cards are served from /og-card');
$assert(heyStockCardSlot(1798000000) === heyStockCardSlot(1798000000 + 60), 'one address holds for a while');
$assert(heyStockCardSlot(1798000000) !== heyStockCardSlot(1798000000 + HEY_STOCK_CARD_SLOT_SECONDS), 'and then changes');
$types = array_column(heyOgCardImageMeta($url, 'NVIDIA'), 'content', 'property');
$assert(($types['og:image:type'] ?? '') === 'image/jpeg', 'it is announced as the JPEG it is');
$assert(($types['og:image:width'] ?? '') === '1200', 'with its size');
$types = array_column(heyOgCardImageMeta('https://hey.xyz/og-card?t=Hi&v=1', 'Hi'), 'content', 'property');
$assert(($types['og:image:type'] ?? '') === 'image/png', 'the other cards stay PNGs');

foreach (['AAPLc', 'BRK.Bc', 'a'] as $symbol) {
    $assert(heyStockCardSymbol($symbol) === $symbol, $symbol . ' is a symbol');
}
foreach (['', '../../etc/passwd', 'A/B', str_repeat('A', 40), ['AAPLc'], null] as $symbol) {
    $assert(heyStockCardSymbol($symbol) === null, json_encode($symbol) . ' is not one');
}

// How it is written.
foreach (['Apple Inc.' => 'Apple', 'Eli Lilly & Co., Inc.' => 'Eli Lilly', 'The Boeing Company' => 'Boeing', 'Alphabet Inc. Class A' => 'Alphabet', 'Amazon.com, Inc.' => 'Amazon', 'JD.com, Inc.' => 'JD.com', 'Sandisk' => 'Sandisk'] as $name => $spoken) {
    $assert(heyStockSpokenName($name) === $spoken, "{$name} is said {$spoken}, not " . heyStockSpokenName($name));
}
$assert(heyStockCardMoney(1204.1) === '$1,204.10', 'thousands are set apart');
$assert(heyStockCardMoney(0.08341) === '$0.0834', 'a price under a dollar keeps its digits');

// What it looks like: a real picture, green up and red down.
$tone = static function (?string $jpeg): array {
    $picture = is_string($jpeg) ? imagecreatefromstring($jpeg) : false;

    return $picture === false ? [0, 0, 0] : array_values(array_intersect_key(
        imagecolorsforindex($picture, (int) imagecolorat($picture, 1060, 14)),
        ['red' => 0, 'green' => 0, 'blue' => 0]
    ));
};
$up = heyStockCardDraw(heyStockCardData($payload($rising)), null);
$size = is_string($up) ? getimagesizefromstring($up) : false;
$assert($size !== false && $size[0] === OG_CARD_WIDTH && $size[1] === OG_CARD_HEIGHT && $size['mime'] === 'image/jpeg', 'a 1200x630 JPEG comes out');
$assert(is_string($up) && strlen($up) < 200 * 1024, 'light enough for a messenger');
[$red, $green] = $tone($up);
$assert($green > $red, 'a month up is lit green');
[$red, $green] = $tone(heyStockCardDraw(heyStockCardData($payload(array_reverse($rising))), null));
$assert($red > $green, 'a month down is lit red');
$flat = heyStockCardDraw(heyStockCardData($payload(array_fill(0, 30, 12.5), null, ['name' => 'A name far too long to fit beside the logo of any company there is'])), 'not a picture');
$assert(is_string($flat), 'a flat month, a long name and a broken logo still draw');

// The list's own card.
$listed = static fn (array $changes): array => array_map(
    static fn (string $symbol, ?float $change): array => ['change24h' => $change, 'name' => $symbol . ' Inc.', 'symbol' => $symbol],
    array_slice(HEY_STOCK_LIST_CARD_COMPANIES, 0, count($changes)),
    $changes
);
$assert(heyStockListCardData($listed([1.0, 2.0, 3.0])) === null, 'three known companies are not a row');
$list = heyStockListCardData($listed([1.0, -2.0, 0.0, 1.5, 2.5, 3.5, 4.5]));
$assert(count($list['rows'] ?? []) === HEY_STOCK_LIST_CARD_SHOWN && $list['rows'][1]['change'] === -2.0, 'six are shown with their day');
$list = heyStockListCardData($listed([1.0, null, 0.0, 1.5, 2.5, 3.5]));
$assert(array_unique(array_column($list['rows'] ?? [], 'change')) === [null], 'one missing day leaves all of them out');
$assert(str_ends_with((string) parse_url((string) heyStockListCardUrl($listed(array_fill(0, 6, 1.0)), 'https://hey.xyz'), PHP_URL_PATH), '/og-card'), 'it lives beside the others');
$assert(is_string(heyStockListCardDraw(heyStockListCardData($listed(array_fill(0, 6, 1.0))), array_fill(0, 6, null))), 'it draws without a single logo');

// Kept until the next slot, and not a moment longer.
putenv('HEY_OG_CACHE_NOW=' . (heyStockCardSlot(1798000000) + 100));
heyOgCachePut('stock', heyStockCardStoreKey('NVDAc'), base64_encode((string) $up), heyOgDiskCacheNow(), heyOgDiskCacheNow() + 60);
$assert(heyStockCardRead('nvdaC') === $up, 'a drawn card is kept, however the symbol is written');
$assert(heyStockCardRead('AAPLc') === null, 'for its own stock only');
putenv('HEY_OG_CACHE_NOW=' . (heyStockCardSlot(1798000000) + HEY_STOCK_CARD_SLOT_SECONDS + 1));
$assert(heyStockCardRead('NVDAc') === null, 'and drawn anew in the next slot');
putenv('HEY_OG_CACHE_NOW');

if ($failed > 0) {
    exit(1);
}

echo "stockCard: ok\n";
