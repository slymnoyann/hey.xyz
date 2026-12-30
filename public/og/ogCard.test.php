<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$cacheDir = sys_get_temp_dir() . '/hey-og-card-' . getmypid();
putenv('HEY_OG_CACHE_DIR=' . $cacheDir);

$warnings = [];
set_error_handler(static function (int $severity, string $message) use (&$warnings): bool {
    if (($severity & (E_DEPRECATED | E_USER_DEPRECATED)) !== 0) {
        return true;
    }

    $warnings[] = $message;

    return true;
});

$assert(heyOgCardAvailable(), 'GD + bundled fonts are available');

$assert(
    heyOgCardText("  Hello\n\t  <b>Hey</b> &amp; Lens  ", 40) === 'Hello Hey & Lens',
    'text is stripped, decoded and collapsed'
);
$assert(heyOgCardText('gm 🚀🚀', 40) === 'gm', 'emoji is dropped instead of rendering as tofu');
$assert(heyOgCardText('こんにちは', 40) === '', 'scripts the font cannot draw are dropped');
$assert(
    mb_substr(heyOgCardText(str_repeat('Lorem ipsum ', 20), 20), -1, 1) === '…',
    'long copy is truncated with an ellipsis'
);
$assert(mb_strlen(heyOgCardText(str_repeat('Lorem ipsum ', 20), 20)) === 20, 'truncation honours maxChars');

$assert(!heyOgCardImageAllowed('http://ik.imagekit.io/lens/a.png'), 'http thumbnails are rejected');
$assert(!heyOgCardImageAllowed('https://evil.example.com/a.png'), 'unknown hosts are rejected');
$assert(!heyOgCardImageAllowed('https://user:pass@ik.imagekit.io/a.png'), 'credentials are rejected');
$assert(heyOgCardImageAllowed('https://ik.imagekit.io/lens/a.png'), 'imagekit thumbnails are allowed');
$assert(heyOgCardImageAllowed('https://media.orbapi.xyz/x.jpg'), 'grove thumbnails are allowed');

$assert(heyOgCardUrl(['title' => '']) === DEFAULT_OG_IMAGE, 'empty titles fall back to the cover image');
$cardUrl = heyOgCardUrl(
    [
        'title' => 'How Hey works',
        'description' => 'Learn how Hey works.',
        'kicker' => 'Guide',
        'subtitle' => 'hey.xyz/how-it-works',
        'image' => 'https://evil.example.com/a.png'
    ],
    'https://hey.xyz'
);
$assert(str_starts_with($cardUrl, 'https://hey.xyz/og-card?'), 'cards are served from /og-card');
$assert(str_contains($cardUrl, 't=How%20Hey%20works'), 'title is url-encoded');
$assert(str_contains($cardUrl, 'k=Guide'), 'kicker is carried');
$assert(str_contains($cardUrl, 's=hey.xyz%2Fhow-it-works'), 'subtitle is carried');
$assert(!str_contains($cardUrl, 'evil.example.com'), 'disallowed thumbnails are dropped');

$localizedCard = heyOgCardUrl(
    [
        'title' => '利用規約 • Hey',
        'description' => 'レンズプロトコルで構築された分散型SNS「Hey」。',
        'kicker' => 'Terms',
        'subtitle' => 'hey.xyz/ja/terms',
        'fallbackTitle' => 'Terms & Conditions',
        'fallbackDescription' => 'Terms of service for Hey.'
    ],
    'https://hey.xyz'
);
$assert(
    str_contains($localizedCard, 't=Terms%20%26%20Conditions'),
    'CJK titles use the English fallback instead of dropping to the cover'
);
$assert(
    str_contains($localizedCard, 'd=Terms%20of%20service%20for%20Hey.'),
    'CJK descriptions use the English fallback instead of a stray fragment'
);
$assert(!str_contains($localizedCard, 'v=1&amp;d=Lens'), 'fragmented localized copy is not drawn');

$turkishCard = heyOgCardUrl(
    ['title' => 'Telif Hakkı Politikası • Hey', 'fallbackTitle' => 'Copyright Policy'],
    'https://hey.xyz'
);
$assert(
    str_contains(urldecode($turkishCard), 'Telif Hakkı Politikası'),
    'localized Latin copy is kept when the font can draw it'
);

$wrapped = heyOgCardWrap(
    'Loophole listing keeps seafood qualifying as critically endangered on the menu',
    heyOgCardFontPath(600),
    56,
    640,
    3
);
$assert($wrapped !== [] && count($wrapped) <= 3, 'wrapping respects the line cap');
foreach ($wrapped as $line) {
    $assert(heyOgCardTextWidth($line, heyOgCardFontPath(600), 56) <= 640, 'wrapped line fits the column');
}

$assert(heyOgCardImageMeta(DEFAULT_OG_IMAGE) === [], 'cover image gets no card dimensions');
$imageMeta = heyOgCardImageMeta('https://hey.xyz/og-card?t=Hi&v=1', 'Hi');
$assert(
    array_column($imageMeta, 'content') === ['image/png', '1200', '630', 'Hi', 'Hi'],
    'card images report type, fixed dimensions and alt text'
);

$params = heyOgCardRequestParams();
$assert(
    $params === [
        'title' => '',
        'description' => '',
        'kicker' => '',
        'subtitle' => '',
        'image' => '',
        'media' => ''
    ],
    'empty query string yields empty card params'
);

$first = heyOgCardRender([
    'title' => 'How Hey works',
    'description' => 'Learn how Hey works with Lens, your wallet, and social payment fees.',
    'kicker' => 'Guide',
    'subtitle' => 'hey.xyz/how-it-works',
    'image' => ''
]);
$second = heyOgCardRender([
    'title' => 'How Hey works',
    'description' => 'Learn how Hey works with Lens, your wallet, and social payment fees.',
    'kicker' => 'Guide',
    'subtitle' => 'hey.xyz/how-it-works',
    'image' => ''
]);
$other = heyOgCardRender([
    'title' => 'Premium',
    'description' => 'Pro and Ultra plans paid in GHO.',
    'kicker' => 'Premium',
    'subtitle' => 'hey.xyz/premium',
    'image' => ''
]);

$assert(is_string($first) && is_string($other), 'cards render');
$assert($first === $second, 'identical inputs are cached to identical bytes');
$assert($first !== $other, 'different pages get different cards');

if (is_string($first)) {
    $size = getimagesizefromstring($first);
    $assert(is_array($size), 'rendered card is a readable image');
    $assert(($size[0] ?? 0) === OG_CARD_WIDTH && ($size[1] ?? 0) === OG_CARD_HEIGHT, 'card is 1200×630');
    $assert($size['mime'] === 'image/png', 'card is a PNG');

    $isCached = false;
    foreach (glob($cacheDir . '/cards/*.png') ?: [] as $file) {
        if (is_file($file)) {
            $isCached = true;
        }
    }
$assert($isCached, 'card bytes land in the disk cache');
}

$mediaUrl = 'https://ik.imagekit.io/lens/media-snapshot/test-tall.png';
$tallSource = imagecreatetruecolor(460, 600);
imagefill($tallSource, 0, 0, imagecolorallocate($tallSource, 40, 120, 200));
imagefilledrectangle($tallSource, 0, 0, 460, 80, imagecolorallocate($tallSource, 250, 250, 250));
ob_start();
imagepng($tallSource);
$tallBytes = (string) ob_get_clean();
$GLOBALS['HEY_OG_CARD_FETCH_STUB'] = [$mediaUrl => $tallBytes];

$mediaCard = heyOgCardUrl(
    ['title' => 'Hey', 'kicker' => 'Post on Hey', 'media' => $mediaUrl],
    'https://hey.xyz'
);
$assert(str_contains($mediaCard, 'm=https%3A%2F%2Fik.imagekit.io'), 'media is carried on the card url');

$mediaCardParams = [
    'title' => 'Hey',
    'description' => '',
    'kicker' => 'Post on Hey',
    'subtitle' => '',
    'image' => '',
    'media' => $mediaUrl
];
$mediaPng = heyOgCardRender($mediaCardParams);
$assert(is_string($mediaPng), 'contained media cards render');

if (is_string($mediaPng)) {
    $mediaSize = getimagesizefromstring($mediaPng);
    $assert(($mediaSize[0] ?? 0) === OG_CARD_WIDTH && ($mediaSize[1] ?? 0) === OG_CARD_HEIGHT, 'media card is 1200×630');

    $decoded = imagecreatefromstring($mediaPng);
    $assert($decoded !== false, 'media card decodes');

    if ($decoded !== false) {
        // The 460×600 source is contained at full height (550px) and centred,
        // so the card centre must carry the source blue and the outer columns
        // must stay on the blurred backdrop instead of being cropped away.
        $centre = imagecolorat($decoded, (int) (OG_CARD_WIDTH / 2), (int) (OG_CARD_HEIGHT / 2));
        $centreBlue = ($centre & 0xFF) > 120;
        $leftEdge = imagecolorat($decoded, 40, (int) (OG_CARD_HEIGHT / 2));
        $leftIsBackdrop = (($leftEdge >> 16) & 0xFF) < 150;
        $assert($centreBlue, 'the picture keeps its own pixels in the middle of the card');
        $assert($leftIsBackdrop, 'letterbox columns are painted with the backdrop, not the picture');
    }
}

unset($GLOBALS['HEY_OG_CARD_FETCH_STUB']);

$assert(
    heyOgCardRender([
        'title' => 'Unreachable media',
        'description' => '',
        'kicker' => '',
        'subtitle' => '',
        'image' => '',
        'media' => 'https://ik.imagekit.io/lens/media-snapshot/missing.png'
    ]) === null,
    'a failed media fetch is left uncached instead of freezing a text card'
);

$assert(
    heyOgCardRender([
        'title' => 'Post by someone',
        'description' => str_repeat('Long copy ', 40),
        'kicker' => 'A very long kicker that should be clipped by the chip',
        'subtitle' => '',
        'image' => ''
    ]) !== null,
    'oversized copy still renders instead of failing'
);

$assert($warnings === [], 'rendering emits no warnings: ' . implode(' | ', array_slice($warnings, 0, 3)));

restore_error_handler();

if ($failed > 0) {
    fwrite(STDERR, "ogCard.test.php: {$failed} assertion(s) failed\n");
    exit(1);
}

echo "ogCard.test.php: OK\n";
