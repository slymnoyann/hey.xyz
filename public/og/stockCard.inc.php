<?php

declare(strict_types=1);

/**
 * The picture a shared stock link opens with: whose stock it is, what it costs
 * and how its month went.
 *
 * It used to be the ticker and two sentences on a dark ground, the same for every
 * company. This is the share card the app itself draws (whatIfShareCard.ts), from
 * stored prices only, so a crawler never waits on the market. The last day it
 * shows is printed on it: link previews are kept for days, and a price with its
 * date stays true in an old one.
 *
 * Callers: og-card.php (`/og-card?stock=AAPLc&d=…`), and every page that links a
 * stock through heyStockCardUrl().
 */

require_once __DIR__ . '/ogCard.inc.php';
require_once __DIR__ . '/stockLogo.inc.php';
require_once __DIR__ . '/tokenizedStocks.inc.php';

/** Bump when the drawing changes: stored pictures and their addresses go with it. */
const HEY_STOCK_CARD_VERSION = '1';
/** A new picture, and a new address for it, four times a day. */
const HEY_STOCK_CARD_SLOT_SECONDS = 21600;
/** Drawn this many times larger and scaled down: GD has no smooth thick line. */
const HEY_STOCK_CARD_SCALE = 2;
/** Fewer prices than this do not make a line. */
const HEY_STOCK_CARD_MIN_POINTS = 8;
const HEY_STOCK_CARD_MAX_POINTS = 240;
const HEY_STOCK_CARD_MARGIN = 72;
const HEY_STOCK_CARD_CHART_TOP = 392;
const HEY_STOCK_CARD_CHART_BOTTOM = 536;
/** --color-success-400 and --color-danger-400 in src/styles.css. */
const HEY_STOCK_CARD_UP = [52, 211, 153];
const HEY_STOCK_CARD_DOWN = [248, 113, 113];

function heyStockCardSlot(?int $now = null): int
{
    $now ??= time();

    return $now - ($now % HEY_STOCK_CARD_SLOT_SECONDS);
}

function heyStockCardSymbol(mixed $raw): ?string
{
    return is_string($raw) && preg_match('/^[A-Za-z0-9][A-Za-z0-9.-]{0,15}$/', $raw) === 1 ? $raw : null;
}

/** The name people say (spokenCompanyName in portfolioShare.ts). */
function heyStockSpokenName(string $name): string
{
    $pattern = '/[\s,]+(?:&\s+)?(?:inc|incorporated|corp|corporation|co|company|ltd|limited|plc|pbc|llc|holdings?|class\s+[a-c]|n\.?v|s\.?a|ag|se)\.?$/i';
    $spoken = trim($name);

    while (preg_match($pattern, $spoken) === 1) {
        $spoken = (string) preg_replace($pattern, '', $spoken);
    }

    $spoken = (string) preg_replace('/^the\s+/i', '', $spoken);

    // The one web address among them that nobody says.
    return $spoken === '' ? $name : ($spoken === 'Amazon.com' ? 'Amazon' : $spoken);
}

/**
 * What the card says, from a stock's payload (`stockBuildPayload`). Null without
 * a price or a line worth drawing.
 *
 * @param array<string, mixed>|null $payload
 * @return array{cashtag:string, change:float, from:int, name:string, points:list<float>, price:float, symbol:string, to:int}|null
 */
function heyStockCardData(?array $payload): ?array
{
    $symbol = ltrim(trim((string) ($payload['symbol'] ?? '')), '$');
    $price = $payload['price']['value'] ?? null;
    $series = is_array($payload['series'] ?? null) ? $payload['series'] : [];
    $rows = [];

    foreach ($series as $row) {
        if (is_numeric($row['v'] ?? null) && (float) $row['v'] > 0 && is_numeric($row['t'] ?? null)) {
            $rows[] = [(int) $row['t'], (float) $row['v']];
        }
    }

    if ($symbol === '' || !is_numeric($price) || (float) $price <= 0 || count($rows) < HEY_STOCK_CARD_MIN_POINTS) {
        return null;
    }

    $price = (float) $price;
    $first = $rows[0];
    $last = $rows[count($rows) - 1];
    // The line ends on the price that is printed.
    $rows[count($rows) - 1] = [$last[0], $price];
    $step = max(1, (int) ceil(count($rows) / HEY_STOCK_CARD_MAX_POINTS));
    $points = [];

    foreach ($rows as $index => $row) {
        if ($index % $step === 0 || $index === count($rows) - 1) {
            $points[] = $row[1];
        }
    }

    return [
        'cashtag' => '$' . $symbol,
        'change' => ($price - $first[1]) / $first[1] * 100,
        'from' => intdiv($first[0], 1000),
        'name' => heyStockSpokenName(trim((string) ($payload['name'] ?? '')) ?: $symbol),
        'points' => $points,
        'price' => $price,
        'symbol' => $symbol,
        'to' => intdiv($last[0], 1000)
    ];
}

/**
 * The card's address, or null when there is nothing to draw it from. The address
 * changes with every new picture, so no cache on the way keeps an old one.
 *
 * @param array<string, mixed>|null $payload
 */
function heyStockCardUrl(?array $payload, string $siteUrl): ?string
{
    $data = heyOgCardAvailable() ? heyStockCardData($payload) : null;

    return $data === null
        ? null
        : rtrim($siteUrl, '/') . '/og-card?' . http_build_query([
            'stock' => $data['symbol'],
            'd' => gmdate('YmdH', heyStockCardSlot()) . '-' . HEY_STOCK_CARD_VERSION
        ], '', '&', PHP_QUERY_RFC3986);
}

/** The same for a page that only knows the symbol; stored prices, no request. */
function heyStockCardUrlForSymbol(string $symbol, string $siteUrl): ?string
{
    try {
        return heyStockCardUrl(stockBuildPayload($symbol, TOKENIZED_STOCKS_DEFAULT_RANGE, true), $siteUrl);
    } catch (Throwable $error) {
        error_log('stock card unavailable: ' . $error->getMessage());

        return null;
    }
}

/** One row per stock: the next slot's picture takes the place of this one's. */
function heyStockCardStoreKey(string $symbol): string
{
    return 'card:v' . HEY_STOCK_CARD_VERSION . ':' . strtolower($symbol);
}

function heyStockCardRead(string $symbol): ?string
{
    $row = heyOgCacheGet('stock', heyStockCardStoreKey($symbol));

    if ($row === null || $row['stored_at'] < heyStockCardSlot(heyOgDiskCacheNow())) {
        return null;
    }

    $stored = base64_decode($row['body'], true);

    return is_string($stored) && $stored !== '' ? $stored : null;
}

function heyStockCardRender(string $symbol): ?string
{
    $stored = heyStockCardRead($symbol);

    if ($stored !== null) {
        return $stored;
    }

    if (strtolower($symbol) === HEY_STOCK_LIST_CARD) {
        $data = heyStockListCardData(stockListTokens(null, true));
        $jpeg = $data === null ? null : heyStockListCardDraw($data, array_map(
            static fn (array $row): ?string => heyStockCardLogoFor($row['symbol']),
            $data['rows']
        ));
    } else {
        $data = heyStockCardData(stockBuildPayload($symbol, TOKENIZED_STOCKS_DEFAULT_RANGE, true));
        $jpeg = $data === null ? null : heyStockCardDraw($data, heyStockCardLogoFor($data['symbol']));
    }

    if ($jpeg !== null) {
        $now = heyOgDiskCacheNow();
        heyOgCachePut('stock', heyStockCardStoreKey($symbol), base64_encode($jpeg), $now, heyStockCardSlot($now) + HEY_STOCK_CARD_SLOT_SECONDS);
    }

    return $jpeg;
}

/** Kept a week: Coinbase hands a logo over in two steps, and the list needs six. */
function heyStockCardLogoFor(string $symbol): ?string
{
    $key = 'card-logo:' . strtolower($symbol);
    $row = heyOgCacheGet('stock', $key);

    if ($row !== null && $row['expires_at'] >= heyOgDiskCacheNow()) {
        return base64_decode($row['body'], true) ?: null;
    }

    $logo = stockLogoFetch($symbol);

    if ($logo !== null) {
        $now = heyOgDiskCacheNow();
        heyOgCachePut('stock', $key, base64_encode($logo), $now, $now + 604800);
    }

    return $logo;
}

/**
 * The stock list's own card: the companies everybody knows, and their day. Its
 * name among the stocks is one no stock can have.
 */
const HEY_STOCK_LIST_CARD = 'all';
const HEY_STOCK_LIST_CARD_COMPANIES = ['NVDAc', 'AAPLc', 'TSLAc', 'AMZNc', 'GOOGLc', 'MSFTc', 'METAc', 'NFLXc'];
const HEY_STOCK_LIST_CARD_SHOWN = 6;

/**
 * @param list<array<string, mixed>> $tokens stockListTokens() rows
 * @return array{count:int, rows:list<array{change:float|null, name:string, symbol:string}>}|null
 */
function heyStockListCardData(array $tokens): ?array
{
    $bySymbol = array_column($tokens, null, 'symbol');
    $rows = [];

    foreach (HEY_STOCK_LIST_CARD_COMPANIES as $symbol) {
        if (isset($bySymbol[$symbol]) && count($rows) < HEY_STOCK_LIST_CARD_SHOWN) {
            $change = $bySymbol[$symbol]['change24h'] ?? null;
            $rows[] = [
                'change' => is_numeric($change) ? (float) $change : null,
                'name' => heyStockSpokenName((string) ($bySymbol[$symbol]['name'] ?? $symbol)),
                'symbol' => $symbol
            ];
        }
    }

    if (count($rows) < HEY_STOCK_LIST_CARD_SHOWN) {
        return null;
    }

    // Everybody's day or nobody's: a gap under one logo looks like a mistake.
    if (in_array(null, array_column($rows, 'change'), true)) {
        $rows = array_map(static fn (array $row): array => ['change' => null] + $row, $rows);
    }

    return ['count' => count($tokens), 'rows' => $rows];
}

/** @param list<array<string, mixed>> $tokens stockListTokens() rows */
function heyStockListCardUrl(array $tokens, string $siteUrl): ?string
{
    return !heyOgCardAvailable() || heyStockListCardData($tokens) === null
        ? null
        : rtrim($siteUrl, '/') . '/og-card?stock=' . HEY_STOCK_LIST_CARD
            . '&d=' . gmdate('YmdH', heyStockCardSlot()) . '-' . HEY_STOCK_CARD_VERSION;
}

/** `/og-card?stock=…`: the picture, or the nearest one to it. */
function heyStockCardRespond(mixed $rawSymbol, string $method): void
{
    $symbol = heyStockCardSymbol($rawSymbol);
    $jpeg = null;

    if ($symbol !== null && heyOgCardAvailable()) {
        $jpeg = heyStockCardRead($symbol);

        if ($jpeg === null) {
            if (!heyOgCacheConsumeRateLimit('rate-og-card', heyOgClientIp(), 600, 60)) {
                http_response_code(429);
                header('Cache-Control: no-store');

                return;
            }

            $jpeg = heyStockCardRender($symbol);
        }
    }

    if ($jpeg === null) {
        header('Location: ' . DEFAULT_OG_IMAGE, true, 302);
        header('Cache-Control: public, max-age=300');

        return;
    }

    http_response_code(200);
    header('Content-Type: image/jpeg');
    header('Content-Length: ' . strlen($jpeg));
    header('X-Robots-Tag: index, follow');
    header('Cache-Control: public, max-age=' . HEY_STOCK_CARD_SLOT_SECONDS . ', s-maxage=604800');

    if ($method !== 'HEAD') {
        echo $jpeg;
    }
}

/** GD measures type in points at 96 dpi; the card is laid out in pixels. */
function heyStockCardPoints(float $pixels): float
{
    return $pixels * 0.75 * HEY_STOCK_CARD_SCALE;
}

function heyStockCardTextWidth(string $text, float $pixels, int $weight = 600): float
{
    $box = imagettfbbox(heyStockCardPoints($pixels), 0, heyOgCardFontPath($weight), $text);

    return is_array($box) ? ($box[2] - $box[0]) / HEY_STOCK_CARD_SCALE : 0.0;
}

/**
 * @param array{0:int, 1:int, 2:int} $rgb
 * @param float $right Where the text ends, for a line set to the right.
 */
function heyStockCardText(GdImage $canvas, string $text, float $pixels, float $x, float $baseline, array $rgb, int $weight = 600, ?float $right = null): void
{
    $left = $right === null ? $x : $right - heyStockCardTextWidth($text, $pixels, $weight);
    imagettftext(
        $canvas,
        heyStockCardPoints($pixels),
        0,
        (int) round($left * HEY_STOCK_CARD_SCALE),
        (int) round($baseline * HEY_STOCK_CARD_SCALE),
        (int) imagecolorallocate($canvas, ...$rgb),
        heyOgCardFontPath($weight),
        $text
    );
}

function heyStockCardFit(string $text, float $pixels, float $maxWidth): string
{
    if (heyStockCardTextWidth($text, $pixels) <= $maxWidth) {
        return $text;
    }

    while (mb_strlen($text, 'UTF-8') > 4) {
        $text = rtrim(mb_substr($text, 0, -1, 'UTF-8'));

        if (heyStockCardTextWidth($text . '…', $pixels) <= $maxWidth) {
            return $text . '…';
        }
    }

    return $text;
}

/** $345.62, $1,204.10, $0.0834. */
function heyStockCardMoney(float $value): string
{
    return '$' . number_format($value, $value < 1 ? 4 : 2, '.', ',');
}

/** The ground: black, with the trend's light falling in from the top right. */
function heyStockCardGround(array $rgb): ?GdImage
{
    // Worked out on a small picture and enlarged softly; per pixel at full size
    // the same light takes seconds.
    $width = 150;
    $height = 79;
    $small = imagecreatetruecolor($width, $height);

    for ($y = 0; $y < $height; $y++) {
        for ($x = 0; $x < $width; $x++) {
            $sky = max(0.0, 1 - hypot(($x - 132) / 92, ($y - 2) / 74));
            $tip = max(0.0, 1 - hypot(($x - 141) / 46, ($y - 56) / 34));
            $light = min(1.0, 0.5 * $sky * $sky + 0.16 * $tip * $tip);
            $mix = static fn (int $base, int $tone): int => (int) round($base + ($tone - $base) * $light);
            imagesetpixel($small, $x, $y, (int) imagecolorallocate($small, $mix(9, $rgb[0]), $mix(9, $rgb[1]), $mix(12, $rgb[2])));
        }
    }

    $ground = imagescale(
        $small,
        OG_CARD_WIDTH * HEY_STOCK_CARD_SCALE,
        OG_CARD_HEIGHT * HEY_STOCK_CARD_SCALE,
        IMG_BILINEAR_FIXED
    );

    return $ground === false ? null : $ground;
}

/** A row at a time, each as wide as the rounded corner leaves it. */
function heyStockCardRound(GdImage $canvas, GdImage $tile, int $left, int $top, int $size, int $radius): void
{
    for ($row = 0; $row < $size; $row++) {
        $depth = max($radius - $row, $row - ($size - 1 - $radius), 0);
        $inset = $depth > 0 ? (int) round($radius - sqrt(max(0, $radius ** 2 - $depth ** 2))) : 0;
        imagecopy($canvas, $tile, $left + $inset, $top + $row, $inset, $row, $size - 2 * $inset, 1);
    }
}

/** The company's logo on white, or its first letter. */
function heyStockCardLogo(GdImage $canvas, ?string $logo, string $name, int $x, int $y, int $side): void
{
    $scale = HEY_STOCK_CARD_SCALE;
    $size = $side * $scale;
    // An edge first: a black logo could not be seen on black.
    $edge = imagecreatetruecolor($size + 4 * $scale, $size + 4 * $scale);
    imagefill($edge, 0, 0, (int) imagecolorallocate($edge, 62, 62, 72));
    heyStockCardRound($canvas, $edge, ($x - 2) * $scale, ($y - 2) * $scale, $size + 4 * $scale, 32 * $scale);

    $tile = imagecreatetruecolor($size, $size);
    imagefill($tile, 0, 0, (int) imagecolorallocate($tile, 255, 255, 255));
    $picture = $logo === null ? false : @imagecreatefromstring($logo);

    if ($picture !== false) {
        imagecopyresampled($tile, $picture, 0, 0, 0, 0, $size, $size, imagesx($picture), imagesy($picture));
        heyStockCardRound($canvas, $tile, $x * $scale, $y * $scale, $size, 30 * $scale);

        return;
    }

    heyStockCardRound($canvas, $tile, $x * $scale, $y * $scale, $size, 30 * $scale);
    $letter = mb_strtoupper(mb_substr($name, 0, 1, 'UTF-8'), 'UTF-8');
    $width = heyStockCardTextWidth($letter, 60);
    heyStockCardText($canvas, $letter, 60, $x + ($side - $width) / 2, $y + $side / 2 + 21, [20, 20, 26]);
}

/**
 * The line in drawn pixels. Prices that stand still for hours and then step make a
 * staircase at this size: each point leans a little on its neighbours, and a curve
 * is laid through them. Both ends stay what they are.
 *
 * @param list<float> $points
 * @return list<array{0:float, 1:float}>
 */
function heyStockCardPath(array $points): array
{
    $scale = HEY_STOCK_CARD_SCALE;
    $end = count($points) - 1;

    for ($round = 0; $round < 2; $round++) {
        $before = $points;

        for ($index = 1; $index < $end; $index++) {
            $points[$index] = ($before[$index - 1] + 2 * $before[$index] + $before[$index + 1]) / 4;
        }
    }

    $low = min($points);
    $span = max($points) - $low;
    $right = (OG_CARD_WIDTH - HEY_STOCK_CARD_MARGIN) * $scale;
    $last = count($points) - 1;
    $height = HEY_STOCK_CARD_CHART_BOTTOM - HEY_STOCK_CARD_CHART_TOP;
    $path = [];

    foreach ($points as $index => $value) {
        $depth = $span > 0 ? 1 - ($value - $low) / $span : 0.5;
        $path[] = [$index / $last * $right, (HEY_STOCK_CARD_CHART_TOP + $depth * $height) * $scale];
    }

    $curve = [$path[0]];

    for ($index = 0; $index < $last; $index++) {
        [$x1, $y1] = $path[$index];
        [$x2, $y2] = $path[$index + 1];
        $y0 = $path[max(0, $index - 1)][1];
        $y3 = $path[min($last, $index + 2)][1];

        for ($part = 1; $part <= 4; $part++) {
            $t = $part / 4;
            $curve[] = [
                $x1 + ($x2 - $x1) * $t,
                0.5 * (2 * $y1 + ($y2 - $y0) * $t + (2 * $y0 - 5 * $y1 + 4 * $y2 - $y3) * $t ** 2 + (3 * $y1 - $y0 - 3 * $y2 + $y3) * $t ** 3)
            ];
        }
    }

    return $curve;
}

function heyStockCardChart(GdImage $canvas, array $path, array $rgb): void
{
    $scale = HEY_STOCK_CARD_SCALE;
    $floor = 606 * $scale;
    $last = count($path) - 1;
    [$endX, $endY] = $path[$last];

    // Where the month started, so up and down can be read without the number.
    $quiet = (int) imagecolorallocatealpha($canvas, 255, 255, 255, 104);
    for ($x = 0; $x < $endX; $x += 16 * $scale) {
        imagefilledrectangle($canvas, (int) $x, (int) $path[0][1] - 1, (int) min($x + 7 * $scale, $endX), (int) $path[0][1] + 1, $quiet);
    }

    // The light under the line. It thins out by height, not by how far below the
    // line it is: that drew a streak under every peak. Towards the end it goes
    // out, or it would stop at a wall.
    $ceiling = (HEY_STOCK_CARD_CHART_TOP - 4) * $scale;
    $band = ($floor - $ceiling) / 56;
    $fade = 260 * $scale;
    $segment = 0;
    for ($x = 0; $x < (int) $endX; $x += 2) {
        while ($segment < $last - 1 && $path[$segment + 1][0] < $x) {
            $segment++;
        }

        [$x0, $y0] = $path[$segment];
        [$x1, $y1] = $path[$segment + 1];
        $top = $y0 + ($y1 - $y0) * ($x1 > $x0 ? ($x - $x0) / ($x1 - $x0) : 0);
        $strength = 58 * min(1, ($endX - $x) / $fade);

        for ($level = max(0, (int) floor(($top - $ceiling) / $band)); $level < 56; $level++) {
            $opacity = (int) round($strength * (1 - $level / 56) ** 1.4);

            if ($opacity > 0) {
                imagefilledrectangle(
                    $canvas,
                    $x,
                    (int) round(max($top, $ceiling + $level * $band)),
                    $x + 1,
                    (int) round($ceiling + ($level + 1) * $band) - 1,
                    (int) imagecolorallocatealpha($canvas, $rgb[0], $rgb[1], $rgb[2], 127 - $opacity)
                );
            }
        }
    }

    $line = (int) imagecolorallocate($canvas, ...$rgb);
    $width = 6 * $scale;

    for ($index = 0; $index < $last; $index++) {
        [$x0, $y0] = $path[$index];
        [$x1, $y1] = $path[$index + 1];
        $length = hypot($x1 - $x0, $y1 - $y0) ?: 1;
        $dx = -($y1 - $y0) / $length * $width / 2;
        $dy = ($x1 - $x0) / $length * $width / 2;
        imagefilledpolygon($canvas, array_map(
            static fn (float $value): int => (int) round($value),
            [$x0 + $dx, $y0 + $dy, $x1 + $dx, $y1 + $dy, $x1 - $dx, $y1 - $dy, $x0 - $dx, $y0 - $dy]
        ), $line);
        imagefilledellipse($canvas, (int) round($x1), (int) round($y1), $width, $width, $line);
    }

    // Where it stands now.
    foreach ([[72, 112], [52, 100]] as [$size, $alpha]) {
        imagefilledellipse($canvas, (int) $endX, (int) $endY, $size * $scale, $size * $scale, (int) imagecolorallocatealpha($canvas, $rgb[0], $rgb[1], $rgb[2], $alpha));
    }

    imagefilledellipse($canvas, (int) $endX, (int) $endY, 30 * $scale, 30 * $scale, $line);
    imagefilledellipse($canvas, (int) $endX, (int) $endY, 16 * $scale, 16 * $scale, (int) imagecolorallocate($canvas, 255, 255, 255));
}

function heyStockCardPill(GdImage $canvas, string $text, float $x, float $middle, array $rgb): void
{
    $scale = HEY_STOCK_CARD_SCALE;
    $height = 60 * $scale;
    $width = (int) round((heyStockCardTextWidth($text, 36) + 48) * $scale);
    $left = (int) round($x * $scale);
    $top = (int) round($middle * $scale - $height / 2);
    // One shape in one colour: two overlapping clear ones show their seam.
    $fill = (int) imagecolorallocate($canvas, ...array_map(static fn (int $tone): int => (int) round(10 + $tone * 0.2), $rgb));
    imagefilledellipse($canvas, $left + intdiv($height, 2), $top + intdiv($height, 2), $height, $height, $fill);
    imagefilledellipse($canvas, $left + $width - intdiv($height, 2), $top + intdiv($height, 2), $height, $height, $fill);
    imagefilledrectangle($canvas, $left + intdiv($height, 2), $top, $left + $width - intdiv($height, 2), $top + $height, $fill);
    heyStockCardText($canvas, $text, 36, $x + 24, $middle + 13, $rgb);
}

/** @param array{cashtag:string, change:float, from:int, name:string, points:list<float>, price:float, symbol:string, to:int} $data */
function heyStockCardDraw(array $data, ?string $logo): ?string
{
    $margin = HEY_STOCK_CARD_MARGIN;
    $right = OG_CARD_WIDTH - $margin;
    $rgb = $data['change'] < 0 ? HEY_STOCK_CARD_DOWN : HEY_STOCK_CARD_UP;
    $white = [255, 255, 255];
    $muted = [168, 168, 182];
    $canvas = heyStockCardGround($rgb);

    if ($canvas === null) {
        return null;
    }

    imagealphablending($canvas, true);

    // Whose stock, and whose card.
    heyStockCardLogo($canvas, $logo, $data['name'], $margin, 60, 112);
    heyStockCardText($canvas, heyStockCardFit($data['name'], 48, 560), 48, 214, 108, $white);
    heyStockCardText($canvas, $data['cashtag'] . ' · Tokenized stock', 28, 214, 156, $muted, 400);
    heyStockCardBrand($canvas);

    // What it costs, and how the month went.
    $price = heyStockCardMoney($data['price']);
    $change = heyStockCardChange($data['change']);
    heyStockCardText($canvas, $price, 124, $margin - 6, 326, $white);
    heyStockCardPill($canvas, $change, $margin + heyStockCardTextWidth($price, 124) + 26, 284, $rgb);

    heyStockCardChart($canvas, heyStockCardPath($data['points']), $rgb);
    heyStockCardText($canvas, gmdate('M j', $data['from']), 24, $margin, 598, $muted, 400);
    heyStockCardText($canvas, gmdate('M j, Y', $data['to']), 24, 0, 598, $muted, 400, $right);

    return heyStockCardJpeg($canvas);
}

/** @param array{count:int, rows:list<array{change:float|null, name:string, symbol:string}>} $data */
function heyStockListCardDraw(array $data, array $logos): ?string
{
    $margin = HEY_STOCK_CARD_MARGIN;
    $changes = array_filter(array_column($data['rows'], 'change'), 'is_float');
    $canvas = heyStockCardGround(array_sum($changes) < 0 ? HEY_STOCK_CARD_DOWN : HEY_STOCK_CARD_UP);

    if ($canvas === null) {
        return null;
    }

    imagealphablending($canvas, true);
    heyStockCardText($canvas, 'Tokenized stocks', 74, $margin - 4, 128, [255, 255, 255]);
    heyStockCardText($canvas, number_format($data['count']) . ' companies and funds, bought with USDC on Base', 30, $margin, 186, [168, 168, 182], 400);
    heyStockCardBrand($canvas);

    $side = 144;
    $gap = (OG_CARD_WIDTH - 2 * $margin - count($data['rows']) * $side) / (count($data['rows']) - 1);

    foreach ($data['rows'] as $index => $row) {
        $left = $margin + $index * ($side + $gap);
        $middle = $left + $side / 2;
        heyStockCardLogo($canvas, $logos[$index] ?? null, $row['name'], (int) round($left), 268, $side);
        $name = heyStockCardFit($row['name'], 27, $side + $gap - 12);
        heyStockCardText($canvas, $name, 27, $middle - heyStockCardTextWidth($name, 27) / 2, 466, [255, 255, 255]);

        if ($row['change'] !== null) {
            $change = heyStockCardChange($row['change']);
            heyStockCardText($canvas, $change, 27, $middle - heyStockCardTextWidth($change, 27) / 2, 508, $row['change'] < 0 ? HEY_STOCK_CARD_DOWN : HEY_STOCK_CARD_UP);
        }
    }

    heyStockCardText($canvas, 'Prices, charts and what people say about them', 24, $margin, 588, [168, 168, 182], 400);
    heyStockCardText($canvas, gmdate('M j, Y', heyOgDiskCacheNow()), 24, 0, 588, [168, 168, 182], 400, OG_CARD_WIDTH - $margin);

    return heyStockCardJpeg($canvas);
}

/** +1.40%, −0.20%, 0.00%; no decimals from a hundred on. */
function heyStockCardChange(float $percent): string
{
    return ($percent > 0 ? '+' : ($percent < 0 ? '−' : ''))
        . number_format(abs($percent), abs($percent) >= 100 ? 0 : 2, '.', ',') . '%';
}

function heyStockCardBrand(GdImage $canvas): void
{
    $scale = HEY_STOCK_CARD_SCALE;
    $right = OG_CARD_WIDTH - HEY_STOCK_CARD_MARGIN;
    heyStockCardText($canvas, 'hey.xyz', 34, 0, 128, [255, 255, 255], 600, $right);
    $flower = @imagecreatefrompng(dirname(__DIR__) . '/logo-nav.png');

    if ($flower !== false) {
        $side = 46 * $scale;
        $left = $right - heyStockCardTextWidth('hey.xyz', 34) - 60;
        imagecopyresampled($canvas, $flower, (int) round($left * $scale), 93 * $scale, 0, 0, $side, $side, imagesx($flower), imagesy($flower));
    }
}

/** Down to its real size, which is what makes the lines smooth. */
function heyStockCardJpeg(GdImage $canvas): ?string
{
    $card = imagecreatetruecolor(OG_CARD_WIDTH, OG_CARD_HEIGHT);

    if ($card === false) {
        return null;
    }

    imagecopyresampled($card, $canvas, 0, 0, 0, 0, OG_CARD_WIDTH, OG_CARD_HEIGHT, imagesx($canvas), imagesy($canvas));
    imageinterlace($card, true);
    ob_start();
    // Messengers skip a preview over a few hundred kilobytes; as a PNG this was.
    imagejpeg($card, null, 88);
    $jpeg = ob_get_clean();

    return is_string($jpeg) && $jpeg !== '' ? $jpeg : null;
}
