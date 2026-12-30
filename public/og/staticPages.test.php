<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/staticPages.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

if (loadStaticPageContent() === null) {
    echo "staticPages.test.php: skipped (run vite build + generateStaticPages first)\n";
    exit(0);
}

$staticPagesFlag = getenv('HEY_STATIC_PAGES');
putenv('HEY_STATIC_PAGES');
$assert(
    buildStandaloneStaticPageHtml('guidelines', 'https://hey.xyz', 'en') === null,
    'legal pages get the SPA shell unless the standalone document is opted into'
);
// The standalone document itself stays tested for when it is switched on.
putenv('HEY_STATIC_PAGES=true');

$siteUrl = 'https://hey.xyz';
$legalPaths = ['copyright', 'guidelines', 'privacy', 'terms'];
$spaPaths = [
    'bot',
    'developer',
    'embed',
    'how-it-works',
    'leaderboard',
    'premium',
    'referral',
    'social-payment',
    'social-payment/leaderboard',
    'support',
    'user-rewards'
];

foreach ($legalPaths as $path) {
    $html = buildStandaloneStaticPageHtml($path, $siteUrl, 'en');

    $assert(is_string($html), "standalone {$path} page renders");

    if (!is_string($html)) {
        continue;
    }

    $assert(
        preg_match('/<link\b[^>]*\brel=["\']stylesheet["\']/i', $html) !== 1,
        "{$path} does not link the SPA stylesheet"
    );
    $assert(
        preg_match('/<script\b[^>]*\btype=["\']module["\']/i', $html) !== 1,
        "{$path} does not boot the React app"
    );
    $assert(
        str_contains($html, '<main class="hey-static-page" id="_hey_">'),
        "{$path} keeps the static page container"
    );
    $assert(
        preg_match('/<h1>/', $html) === 1,
        "{$path} keeps a crawlable heading"
    );

    preg_match_all('/<p[^>]*>(.*?)<\/p>/is', $html, $paragraphs);
    foreach ($paragraphs[1] as $paragraph) {
        $text = html_entity_decode(strip_tags($paragraph), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $assert(
            preg_match('/^\s*[,.;:!?)]/u', $text) !== 1,
            "{$path} has no orphaned inline fragment ({$text} truncated)"
        );
    }
}

$terms = (string) buildStandaloneStaticPageHtml('terms', $siteUrl, 'en');
$assert(str_contains($terms, 'href="/privacy"'), 'terms links to the privacy policy');
$assert(str_contains($terms, 'href="/support"'), 'terms links to the support center');
$assert(str_contains($terms, '/og/cards/terms.png'), 'terms ships a baked share card');
$assert(
    preg_match('/<meta property="og:image" content="[^"]*\/og\/cards\/terms\.png"/', $terms) === 1,
    'terms og:image points at the baked card'
);
$assert(
    str_contains($terms, '<meta property="og:image:width" content="1200" />')
    && str_contains($terms, '<meta property="og:image:height" content="630" />'),
    'terms card declares its dimensions'
);
$assert(
    str_contains($terms, '<meta name="twitter:card" content="summary_large_image" />'),
    'terms asks X for a large card'
);

$privacy = (string) buildStandaloneStaticPageHtml('privacy', $siteUrl, 'en');
$assert(str_contains($privacy, 'href="/terms"'), 'privacy links to the terms');
$assert(
    str_contains($privacy, 'href="https://policies.google.com/privacy"'),
    'privacy keeps the Google privacy link'
);
$assert(
    str_contains($privacy, 'href="https://tools.google.com/dlpage/gaoptout"'),
    'privacy keeps the analytics opt-out link'
);

$copyright = (string) buildStandaloneStaticPageHtml('copyright', $siteUrl, 'en');
$assert(
    str_contains($copyright, 'href="http://www.copyright.gov/legislation/dmca.pdf"'),
    'copyright keeps the DMCA link'
);
$assert(
    str_contains($copyright, 'href="mailto:copyright@hey.xyz"'),
    'copyright keeps the agent email link'
);

$guidelines = (string) buildStandaloneStaticPageHtml('guidelines', $siteUrl, 'en');
$assert(
    str_contains($guidelines, 'href="mailto:support@hey.xyz"'),
    'guidelines keeps the contact link'
);

$localized = (string) buildStandaloneStaticPageHtml('privacy', $siteUrl, 'tr');
$assert(str_contains($localized, 'lang="tr"'), 'renders the requested locale');
$assert(str_contains($localized, 'Gizlilik Politikası'), 'renders Turkish copy');
$assert(str_contains($localized, 'Anasayfa'), 'renders localized navigation labels');
$assert(!str_contains($localized, 'Privacy Policy'), 'does not leak the English title');
$assert(str_contains($localized, '/og/cards/privacy.png'), 'localized privacy keeps the baked card');

foreach ($spaPaths as $path) {
    $assert(
        buildStandaloneStaticPageHtml($path, $siteUrl, 'en') === null,
        "{$path} skips the no-JS document"
    );
}

foreach (['bot', 'developer', 'embed', 'how-it-works', 'premium', 'social-payment'] as $path) {
    $shell = buildStaticMarketingPageHtml($path, $siteUrl);
    $assert(
        is_string($shell) && str_contains($shell, 'id="_hey_"'),
        "{$path} falls back to the SPA shell"
    );
    $assert(
        is_string($shell)
            && preg_match('/<script\b[^>]*\btype=["\']module["\']/i', $shell) === 1,
        "{$path} fallback boots the React app"
    );
    $assert(
        is_string($shell) && str_contains($shell, '/og/cards/' . $path . '.png'),
        "{$path} ships a baked share card"
    );
    $assert(
        is_string($shell) && !str_contains($shell, 'property="og:image" content="' . DEFAULT_OG_IMAGE . '"'),
        "{$path} does not fall back to the cover image"
    );
}

putenv('HEY_STATIC_PAGES=false');
$assert(
    buildStandaloneStaticPageHtml('terms', $siteUrl, 'en') === null,
    'honours the HEY_STATIC_PAGES=false kill switch'
);
putenv($staticPagesFlag === false ? 'HEY_STATIC_PAGES' : "HEY_STATIC_PAGES={$staticPagesFlag}");

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

echo "staticPages.test.php: OK\n";
