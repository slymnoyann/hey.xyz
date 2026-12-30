<?php

declare(strict_types=1);

/**
 * Dynamic 1200×630 Open Graph cards.
 *
 * Routes that used to fall back to the generic cover image can hand this module
 * a title/description and get a real, page-specific share image. Rendering needs
 * GD with FreeType; when that is unavailable the helpers return
 * DEFAULT_OG_IMAGE so previews degrade to the previous behaviour instead of a
 * broken URL. Rendered PNGs are content-addressed by their inputs and cached.
 */

const OG_CARD_WIDTH = 1200;
const OG_CARD_HEIGHT = 630;
const OG_CARD_VERSION = '1';
const OG_CARD_TITLE_MAX = 110;
const OG_CARD_DESCRIPTION_MAX = 200;
const OG_CARD_KICKER_MAX = 26;
const OG_CARD_SUBTITLE_MAX = 64;
const OG_CARD_MEDIA_MAX_WIDTH = 1040;
const OG_CARD_MEDIA_MAX_HEIGHT = 550;
const OG_CARD_MEDIA_BLUR_WIDTH = 96;
const OG_CARD_MEDIA_BLUR_HEIGHT = 50;
const OG_CARD_MEDIA_BLUR_PASSES = 6;

/**
 * Hosts we are willing to download a thumbnail from. The card endpoint is
 * public, so an arbitrary `i=` value must not become an SSRF primitive.
 *
 * @return list<string>
 */
function heyOgCardImageHosts(): array
{
    return [
        'static.hey.xyz',
        'ik.imagekit.io',
        'media.orbapi.xyz',
        'gw.ipfs-lens.dev',
        'orbapi.xyz'
    ];
}

function heyOgCardFontPath(int $weight = 600): string
{
    $file = $weight >= 600 ? 'Inter-SemiBold.ttf' : 'Inter-Regular.ttf';

    return dirname(__DIR__) . '/fonts/og/' . $file;
}

function heyOgCardAvailable(): bool
{
    static $available = null;

    if ($available !== null) {
        return $available;
    }

    $available = function_exists('imagettftext')
        && function_exists('imagecreatetruecolor')
        && function_exists('imagepng')
        && is_file(heyOgCardFontPath(400))
        && is_file(heyOgCardFontPath(600));

    return $available;
}

/**
 * Collapse arbitrary page copy into something the card font can draw. The
 * bundled cut covers Latin, Latin Extended, Cyrillic and Greek; emoji and other
 * scripts are dropped instead of rendering as tofu boxes.
 */
function heyOgCardText(string $raw, int $maxChars): string
{
    $text = html_entity_decode(strip_tags($raw), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = str_replace(["\r", "\n", "\t"], ' ', $text);
    $text = preg_replace('/[^\p{Latin}\p{Cyrillic}\p{Greek}\p{N}\p{P}\p{Sc}\p{Sm}\p{Sk}\s]/u', '', $text) ?? '';
    $text = preg_replace('/\s+/u', ' ', $text) ?? '';
    $text = trim($text);

    if ($text === '' || $maxChars <= 0) {
        return '';
    }

    if (mb_strlen($text, 'UTF-8') <= $maxChars) {
        return $text;
    }

    return rtrim(mb_substr($text, 0, $maxChars - 1, 'UTF-8'), " ,.;:-") . '…';
}

function heyOgCardImageAllowed(string $url): bool
{
    if ($url === '' || strlen($url) > 600) {
        return false;
    }

    $parts = parse_url($url);

    if (!is_array($parts)) {
        return false;
    }

    if (strtolower((string) ($parts['scheme'] ?? '')) !== 'https') {
        return false;
    }

    if (isset($parts['user']) || isset($parts['pass'])) {
        return false;
    }

    $host = strtolower((string) ($parts['host'] ?? ''));

    if ($host === '') {
        return false;
    }

    foreach (heyOgCardImageHosts() as $allowed) {
        if ($host === $allowed || str_ends_with($host, '.' . $allowed)) {
            return true;
        }
    }

    return false;
}

/**
 * Pick the drawable copy for one card field, falling back to the English
 * equivalent when the requested script (CJK, Tamil, emoji-only names) has no
 * glyphs in the bundled font cut. Callers that localize page titles pass
 * fallback* so a Japanese or Chinese page never loses its dedicated card.
 */
function heyOgCardField(array $options, string $key, int $maxChars): string
{
    $raw = (string) ($options[$key] ?? '');
    $value = heyOgCardText($raw, $maxChars);
    $fallback = heyOgCardText((string) ($options['fallback' . ucfirst($key)] ?? ''), $maxChars);

    if ($value === '') {
        return $fallback;
    }

    if ($fallback === '' || $fallback === $value) {
        return $value;
    }

    // Localized copy can survive sanitizing as a stray Latin brand word plus
    // punctuation (Japanese "LensHey。"). When most of the source letters are
    // not drawable, the English line reads better than the fragment.
    $sourceLetters = preg_match_all('/[\p{L}\p{N}]/u', $raw);
    $drawableLetters = preg_match_all('/[\p{Latin}\p{Cyrillic}\p{Greek}\p{N}]/u', $value);

    if ($sourceLetters > 0 && $drawableLetters < $sourceLetters * 0.5) {
        return $fallback;
    }

    return $value;
}

/**
 * @param array{
 *   title?: string,
 *   description?: string,
 *   kicker?: string,
 *   subtitle?: string,
 *   image?: string,
 *   media?: string,
 *   fallbackTitle?: string,
 *   fallbackDescription?: string,
 *   fallbackKicker?: string,
 *   fallbackSubtitle?: string
 * } $options
 */
function heyOgCardUrl(array $options, ?string $siteUrl = null): string
{
    $title = heyOgCardField($options, 'title', OG_CARD_TITLE_MAX);

    if ($title === '' || !heyOgCardAvailable()) {
        return DEFAULT_OG_IMAGE;
    }

    $params = ['t' => $title, 'v' => OG_CARD_VERSION];

    $description = heyOgCardField($options, 'description', OG_CARD_DESCRIPTION_MAX);
    if ($description !== '') {
        $params['d'] = $description;
    }

    $kicker = heyOgCardField($options, 'kicker', OG_CARD_KICKER_MAX);
    if ($kicker !== '') {
        $params['k'] = $kicker;
    }

    $subtitle = heyOgCardField($options, 'subtitle', OG_CARD_SUBTITLE_MAX);
    if ($subtitle !== '') {
        $params['s'] = $subtitle;
    }

    $image = trim((string) ($options['image'] ?? ''));
    if ($image !== '' && heyOgCardImageAllowed($image)) {
        $params['i'] = $image;
    }

    $media = trim((string) ($options['media'] ?? ''));
    if ($media !== '' && heyOgCardImageAllowed($media)) {
        $params['m'] = $media;
    }

    $origin = $siteUrl ?? resolveSiteUrl();

    return rtrim($origin, '/') . '/og-card?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
}

/**
 * Extra meta tags for a card image so crawlers get fixed dimensions and alt.
 *
 * @return list<array{property?:string, name?:string, content:string}>
 */
function heyOgCardImageMeta(string $image, string $alt = ''): array
{
    if (!str_contains($image, '/og-card?') && !str_contains($image, '/og/cards/')) {
        return [];
    }

    $meta = [
        ['property' => 'og:image:type', 'content' => heyOgInferImageMime($image) ?? 'image/png'],
        ['property' => 'og:image:width', 'content' => (string) OG_CARD_WIDTH],
        ['property' => 'og:image:height', 'content' => (string) OG_CARD_HEIGHT]
    ];

    $alt = heyOgCardText($alt, 120);

    if ($alt !== '') {
        $meta[] = ['property' => 'og:image:alt', 'content' => $alt];
        $meta[] = ['name' => 'twitter:image:alt', 'content' => $alt];
    }

    return $meta;
}

/**
 * Sanitised card request parameters, read from the current query string.
 *
 * @return array{title:string, description:string, kicker:string, subtitle:string, image:string, media:string}
 */
function heyOgCardRequestParams(): array
{
    $read = static function (string $key, int $max): string {
        $value = $_GET[$key] ?? '';

        return is_string($value) ? heyOgCardText($value, $max) : '';
    };

    $rawImage = $_GET['i'] ?? '';
    $image = is_string($rawImage) ? trim($rawImage) : '';
    $rawMedia = $_GET['m'] ?? '';
    $media = is_string($rawMedia) ? trim($rawMedia) : '';

    return [
        'title' => $read('t', OG_CARD_TITLE_MAX),
        'description' => $read('d', OG_CARD_DESCRIPTION_MAX),
        'kicker' => $read('k', OG_CARD_KICKER_MAX),
        'subtitle' => $read('s', OG_CARD_SUBTITLE_MAX),
        'image' => heyOgCardImageAllowed($image) ? $image : '',
        'media' => heyOgCardImageAllowed($media) ? $media : ''
    ];
}

/**
 * @param array{title:string, description:string, kicker:string, subtitle:string, image:string, media:string} $params
 */
function heyOgCardCachePath(array $params): string
{
    return heyOgDiskCacheDir()
        . '/cards/'
        . sha1(OG_CARD_VERSION . '|' . json_encode($params))
        . '.png';
}

/**
 * @param array{title:string, description:string, kicker:string, subtitle:string, image:string, media:string} $params
 */
function heyOgCardRender(array $params): ?string
{
    if ($params['title'] === '' || !heyOgCardAvailable()) {
        return null;
    }

    $cachePath = heyOgCardCachePath($params);

    if (is_file($cachePath)) {
        $cached = @file_get_contents($cachePath);

        if (is_string($cached) && $cached !== '') {
            return $cached;
        }
    }

    $png = heyOgCardDraw($params);

    if ($png === null) {
        return null;
    }

    $dir = dirname($cachePath);

    if (heyOgDiskCacheEnsureDir($dir)) {
        $tmp = $cachePath . '.' . getmypid() . '.tmp';

        if (@file_put_contents($tmp, $png) !== false) {
            @rename($tmp, $cachePath);
        }

        if (is_file($tmp)) {
            @unlink($tmp);
        }
    }

    return $png;
}

/**
 * @param array{title:string, description:string, kicker:string, subtitle:string, image:string, media:string} $params
 */
function heyOgCardDraw(array $params): ?string
{
    // A `media` card is picture-first: timelines crop every share image to
    // ~1.91:1, so a tall screenshot is drawn whole over a blurred copy of
    // itself instead of losing most of its height. Returning null (instead of
    // falling back to the text layout) keeps a failed thumbnail fetch out of
    // the permanent disk cache.
    if (($params['media'] ?? '') !== '') {
        return heyOgCardDrawMedia($params);
    }

    $width = OG_CARD_WIDTH;
    $height = OG_CARD_HEIGHT;
    $canvas = imagecreatetruecolor($width, $height);

    if ($canvas === false) {
        return null;
    }

    imagealphablending($canvas, true);
    heyOgCardPaintBackground($canvas, $width, $height);

    $panelWidth = 420;
    $hasPanel = false;

    if (($params['image'] ?? '') !== '') {
        $panel = heyOgCardLoadThumbnail((string) $params['image'], $panelWidth, $height);

        if ($panel !== null) {
            imagecopy($canvas, $panel, $width - $panelWidth, 0, 0, 0, $panelWidth, $height);

            heyOgCardPaintEdgeScrim($canvas, $width - $panelWidth, $height);
            $hasPanel = true;
        }
    }

    $padding = 72;
    $contentRight = $hasPanel ? $width - $panelWidth - $padding : $width - $padding;
    $contentWidth = $contentRight - $padding;

    $titleFont = heyOgCardFontPath(600);
    $bodyFont = heyOgCardFontPath(400);

    $cursorY = 74;

    if ($params['kicker'] !== '') {
        $cursorY = heyOgCardPaintKicker($canvas, $params['kicker'], $padding, $cursorY, $titleFont) + 32;
    }

    $titleSize = heyOgCardTitleSize($params['title'], $contentWidth);
    $titleLineHeight = (int) round($titleSize * 1.18);
    $titleLines = heyOgCardWrap($params['title'], $titleFont, $titleSize, $contentWidth, 3);
    $titleBlockHeight = count($titleLines) * $titleLineHeight;

    $footerBaseline = $height - 68;
    $contentBottom = $footerBaseline - 64;
    $descriptionSize = $contentWidth > 800 ? 28 : 26;
    $descriptionLineHeight = (int) round($descriptionSize * 1.42);
    $descriptionLines = [];

    $descriptionRoom = $contentBottom - ($cursorY + $titleBlockHeight + 30);

    if ($params['description'] !== '' && $descriptionRoom >= $descriptionLineHeight) {
        $descriptionLines = heyOgCardWrap(
            $params['description'],
            $bodyFont,
            $descriptionSize,
            $contentWidth,
            min(3, (int) floor($descriptionRoom / $descriptionLineHeight))
        );
    }

    $usedHeight = $titleBlockHeight
        + ($descriptionLines === [] ? 0 : 30 + (count($descriptionLines) * $descriptionLineHeight));
    $availableHeight = $contentBottom - $cursorY;
    $balance = (int) round(max(0, $availableHeight - $usedHeight) * 0.24);
    $titleTop = $cursorY + min(64, $balance);

    $titleColor = (int) imagecolorallocate($canvas, 255, 255, 255);
    foreach ($titleLines as $index => $line) {
        imagettftext(
            $canvas,
            $titleSize,
            0,
            $padding,
            $titleTop + $titleSize + ($index * $titleLineHeight),
            $titleColor,
            $titleFont,
            $line
        );
    }

    if ($descriptionLines !== []) {
        $muted = (int) imagecolorallocate($canvas, 166, 166, 180);
        $descriptionTop = $titleTop + $titleBlockHeight + 30;

        foreach ($descriptionLines as $index => $line) {
            imagettftext(
                $canvas,
                $descriptionSize,
                0,
                $padding,
                $descriptionTop + $descriptionSize + ($index * $descriptionLineHeight),
                $muted,
                $bodyFont,
                $line
            );
        }
    }

    heyOgCardPaintFooter($canvas, $padding, $footerBaseline, $params['subtitle'], $contentRight);

    ob_start();
    imagepng($canvas, null, 6);
    $png = ob_get_clean();

    return is_string($png) && $png !== '' ? $png : null;
}

/**
 * Picture-first card for media that the 1.91:1 share frame would crop badly.
 *
 * @param array{title:string, description:string, kicker:string, subtitle:string, image:string, media:string} $params
 */
function heyOgCardDrawMedia(array $params): ?string
{
    $source = heyOgCardLoadMedia((string) ($params['media'] ?? ''));

    if ($source === null) {
        return null;
    }

    $canvas = imagecreatetruecolor(OG_CARD_WIDTH, OG_CARD_HEIGHT);

    if ($canvas === false) {
        return null;
    }

    imagealphablending($canvas, true);
    heyOgCardPaintBackground($canvas, OG_CARD_WIDTH, OG_CARD_HEIGHT);
    heyOgCardPaintBlurredBackdrop($canvas, $source);
    heyOgCardPaintContainedMedia($canvas, $source);
    heyOgCardPaintAccentBar($canvas);

    ob_start();
    imagepng($canvas, null, 6);
    $png = ob_get_clean();

    return is_string($png) && $png !== '' ? $png : null;
}

function heyOgCardLoadMedia(string $url)
{
    $bytes = heyOgCardFetchImage($url);

    if ($bytes === null) {
        return null;
    }

    $image = @imagecreatefromstring($bytes);

    return $image === false ? null : $image;
}

/**
 * Blurred, darkened cover copy of the media so the letterboxed picture sits on
 * something that belongs to it instead of flat bars.
 */
function heyOgCardPaintBlurredBackdrop($canvas, $source): void
{
    $sourceWidth = imagesx($source);
    $sourceHeight = imagesy($source);

    if ($sourceWidth <= 0 || $sourceHeight <= 0) {
        return;
    }

    $small = imagecreatetruecolor(OG_CARD_MEDIA_BLUR_WIDTH, OG_CARD_MEDIA_BLUR_HEIGHT);

    if ($small === false) {
        return;
    }

    $scale = max(
        OG_CARD_MEDIA_BLUR_WIDTH / $sourceWidth,
        OG_CARD_MEDIA_BLUR_HEIGHT / $sourceHeight
    );
    $scaledWidth = (int) ceil($sourceWidth * $scale);
    $scaledHeight = (int) ceil($sourceHeight * $scale);

    imagecopyresampled(
        $small,
        $source,
        (int) floor((OG_CARD_MEDIA_BLUR_WIDTH - $scaledWidth) / 2),
        (int) floor((OG_CARD_MEDIA_BLUR_HEIGHT - $scaledHeight) / 2),
        0,
        0,
        $scaledWidth,
        $scaledHeight,
        $sourceWidth,
        $sourceHeight
    );

    if (!function_exists('imagefilter')) {
        return;
    }

    // Blurring a 96px canvas and scaling it back up is far cheaper than
    // blurring 1200×630 pixels, and the upscale hides the remaining grain.
    for ($pass = 0; $pass < OG_CARD_MEDIA_BLUR_PASSES; $pass++) {
        imagefilter($small, IMG_FILTER_GAUSSIAN_BLUR);
    }

    imagecopyresampled(
        $canvas,
        $small,
        0,
        0,
        0,
        0,
        OG_CARD_WIDTH,
        OG_CARD_HEIGHT,
        OG_CARD_MEDIA_BLUR_WIDTH,
        OG_CARD_MEDIA_BLUR_HEIGHT
    );

    $scrim = imagecolorallocatealpha($canvas, 9, 9, 13, 82);
    imagefilledrectangle($canvas, 0, 0, OG_CARD_WIDTH, OG_CARD_HEIGHT, $scrim);
}

/** Draws the whole picture, never cropped, centred inside the card. */
function heyOgCardPaintContainedMedia($canvas, $source): void
{
    $sourceWidth = imagesx($source);
    $sourceHeight = imagesy($source);

    if ($sourceWidth <= 0 || $sourceHeight <= 0) {
        return;
    }

    $scale = min(
        OG_CARD_MEDIA_MAX_WIDTH / $sourceWidth,
        OG_CARD_MEDIA_MAX_HEIGHT / $sourceHeight,
        1.0
    );
    $width = (int) max(1, round($sourceWidth * $scale));
    $height = (int) max(1, round($sourceHeight * $scale));
    $x = (int) floor((OG_CARD_WIDTH - $width) / 2);
    $y = (int) floor((OG_CARD_HEIGHT - $height) / 2);

    imagecopyresampled(
        $canvas,
        $source,
        $x,
        $y,
        0,
        0,
        $width,
        $height,
        $sourceWidth,
        $sourceHeight
    );

    $border = imagecolorallocatealpha($canvas, 255, 255, 255, 104);
    imagerectangle($canvas, $x - 1, $y - 1, $x + $width, $y + $height, $border);
}

function heyOgCardTitleSize(string $title, int $contentWidth): int
{
    $length = mb_strlen($title, 'UTF-8');
    $size = $length <= 24 ? 78 : ($length <= 44 ? 66 : ($length <= 70 ? 56 : 48));

    if ($contentWidth < 700) {
        $size -= 4;
    }

    return $size;
}

function heyOgCardPaintBackground($canvas, int $width, int $height): void
{
    for ($y = 0; $y < $height; $y++) {
        $ratio = $y / $height;
        $color = (int) imagecolorallocate(
            $canvas,
            (int) round(10 + (16 * $ratio)),
            (int) round(10 + (7 * $ratio)),
            (int) round(13 + (13 * $ratio))
        );
        imageline($canvas, 0, $y, $width, $y, $color);
    }

    for ($step = 0; $step < 64; $step++) {
        $radius = 470 - ($step * 7);

        if ($radius <= 0) {
            break;
        }

        $alpha = max(88, 118 - ($step * 2));
        $glow = (int) imagecolorallocatealpha($canvas, 224, 35, 76, $alpha);
        imagefilledellipse($canvas, $width - 150, -60, $radius * 2, $radius * 2, $glow);
    }

    heyOgCardPaintAccentBar($canvas);
}

/** Brand line along the bottom edge; media cards repaint it above the backdrop. */
function heyOgCardPaintAccentBar($canvas): void
{
    $accent = (int) imagecolorallocate($canvas, 251, 58, 93);
    imagefilledrectangle(
        $canvas,
        0,
        OG_CARD_HEIGHT - 8,
        OG_CARD_WIDTH,
        OG_CARD_HEIGHT - 1,
        $accent
    );
}

function heyOgCardPaintEdgeScrim($canvas, int $panelX, int $height): void
{
    $steps = 70;

    for ($index = 0; $index < $steps; $index++) {
        $opacity = 96 * (1 - ($index / $steps));
        $shade = (int) imagecolorallocatealpha($canvas, 6, 6, 9, (int) round(127 - $opacity));
        imageline($canvas, $panelX + $index, 0, $panelX + $index, $height, $shade);
    }
}

function heyOgCardPaintKicker($canvas, string $kicker, int $x, int $y, string $font): int
{
    $letters = preg_split('//u', mb_strtoupper($kicker, 'UTF-8'), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    $spaced = implode(' ', $letters);
    $size = 19;
    $textWidth = heyOgCardTextWidth($spaced, $font, $size);
    $chipWidth = $textWidth + 44;
    $chipHeight = 46;
    $chip = (int) imagecolorallocatealpha($canvas, 251, 58, 93, 104);
    imagefilledrectangle($canvas, $x, $y, $x + $chipWidth, $y + $chipHeight, $chip);
    $bar = (int) imagecolorallocate($canvas, 251, 58, 93);
    imagefilledrectangle($canvas, $x, $y, $x + 4, $y + $chipHeight, $bar);
    imagettftext(
        $canvas,
        $size,
        0,
        $x + 22,
        $y + 30,
        (int) imagecolorallocate($canvas, 255, 190, 200),
        $font,
        $spaced
    );

    return $y + $chipHeight;
}

function heyOgCardPaintFooter($canvas, int $x, int $baseline, string $subtitle, int $contentRight): void
{
    $dot = (int) imagecolorallocate($canvas, 251, 58, 93);
    imagefilledellipse($canvas, $x + 6, $baseline - 9, 14, 14, $dot);
    imagettftext(
        $canvas,
        27,
        0,
        $x + 22,
        $baseline,
        (int) imagecolorallocate($canvas, 246, 246, 248),
        heyOgCardFontPath(600),
        'hey.xyz'
    );

    if ($subtitle === '') {
        return;
    }

    $size = 23;
    $maxWidth = $contentRight - ($x + 190);

    if ($maxWidth < 160) {
        return;
    }

    $text = heyOgCardTruncateToWidth($subtitle, heyOgCardFontPath(400), $size, $maxWidth);

    if ($text === '') {
        return;
    }

    $textWidth = heyOgCardTextWidth($text, heyOgCardFontPath(400), $size);
    imagettftext(
        $canvas,
        $size,
        0,
        $contentRight - $textWidth,
        $baseline - 1,
        (int) imagecolorallocate($canvas, 138, 138, 154),
        heyOgCardFontPath(400),
        $text
    );
}

function heyOgCardTextWidth(string $text, string $font, int $size): int
{
    $box = imagettfbbox($size, 0, $font, $text);

    if (!is_array($box)) {
        return 0;
    }

    return (int) abs($box[2] - $box[0]);
}

function heyOgCardTruncateToWidth(string $text, string $font, int $size, int $maxWidth): string
{
    if (heyOgCardTextWidth($text, $font, $size) <= $maxWidth) {
        return $text;
    }

    $trimmed = $text;

    while (mb_strlen($trimmed, 'UTF-8') > 4) {
        $trimmed = rtrim(mb_substr($trimmed, 0, -1, 'UTF-8'));

        if (heyOgCardTextWidth($trimmed . '…', $font, $size) <= $maxWidth) {
            return $trimmed . '…';
        }
    }

    return '';
}

/**
 * @return list<string>
 */
function heyOgCardWrap(string $text, string $font, int $size, int $maxWidth, int $maxLines): array
{
    $words = preg_split('/\s+/u', trim($text)) ?: [];
    $lines = [];
    $current = '';

    foreach ($words as $word) {
        if ($word === '') {
            continue;
        }

        $candidate = $current === '' ? $word : $current . ' ' . $word;

        if (heyOgCardTextWidth($candidate, $font, $size) <= $maxWidth) {
            $current = $candidate;
            continue;
        }

        if ($current !== '') {
            $lines[] = $current;
            $current = '';
        }

        if (heyOgCardTextWidth($word, $font, $size) <= $maxWidth) {
            $current = $word;
            continue;
        }

        $chunk = '';

        foreach (preg_split('//u', $word, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $character) {
            if (heyOgCardTextWidth($chunk . $character, $font, $size) > $maxWidth && $chunk !== '') {
                $lines[] = $chunk;
                $chunk = '';
            }

            $chunk .= $character;
        }

        $current = $chunk;
    }

    if ($current !== '') {
        $lines[] = $current;
    }

    if ($lines === []) {
        return [];
    }

    if (count($lines) <= $maxLines) {
        return $lines;
    }

    $kept = array_slice($lines, 0, $maxLines);
    $lastIndex = $maxLines - 1;

    foreach ($kept as $index => $line) {
        if ($index === $lastIndex) {
            $kept[$index] = heyOgCardTruncateToWidth($line . ' …', $font, $size, $maxWidth);
        }
    }

    return $kept;
}

function heyOgCardLoadThumbnail(string $url, int $width, int $height)
{
    $bytes = heyOgCardFetchImage($url);

    if ($bytes === null) {
        return null;
    }

    $source = @imagecreatefromstring($bytes);

    if ($source === false) {
        return null;
    }

    $sourceWidth = imagesx($source);
    $sourceHeight = imagesy($source);

    if ($sourceWidth <= 0 || $sourceHeight <= 0) {

        return null;
    }

    $scale = max($width / $sourceWidth, $height / $sourceHeight);
    $targetWidth = (int) ceil($sourceWidth * $scale);
    $targetHeight = (int) ceil($sourceHeight * $scale);
    $offsetX = (int) floor(($width - $targetWidth) / 2);
    $offsetY = (int) floor(($height - $targetHeight) / 2);

    $panel = imagecreatetruecolor($width, $height);

    if ($panel === false) {

        return null;
    }

    imagecopyresampled(
        $panel,
        $source,
        $offsetX,
        $offsetY,
        0,
        0,
        $targetWidth,
        $targetHeight,
        $sourceWidth,
        $sourceHeight
    );

    return $panel;
}

function heyOgCardFetchImage(string $url): ?string
{
    if (!heyOgCardImageAllowed($url) || !function_exists('curl_init')) {
        return null;
    }

    // Tests inject fixed bytes here so the drawing path stays offline.
    if (isset($GLOBALS['HEY_OG_CARD_FETCH_STUB'][$url])) {
        return (string) $GLOBALS['HEY_OG_CARD_FETCH_STUB'][$url];
    }

    $handle = curl_init($url);

    if ($handle === false) {
        return null;
    }

    curl_setopt_array($handle, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_TIMEOUT => 8,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_USERAGENT => HEY_OG_USER_AGENT,
        CURLOPT_HTTPHEADER => ['Accept: image/png,image/jpeg,image/webp,image/*;q=0.8']
    ]);

    if (defined('CURLPROTO_HTTPS')) {
        curl_setopt($handle, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS);
    }

    $body = curl_exec($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    $downloaded = (int) curl_getinfo($handle, CURLINFO_SIZE_DOWNLOAD);

    if (!is_string($body) || $status !== 200 || $downloaded > 6_000_000) {
        return null;
    }

    return $body;
}
