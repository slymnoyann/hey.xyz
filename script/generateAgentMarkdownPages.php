<?php

declare(strict_types=1);

/**
 * Writes crawlable markdown files into public/ so /how-it-works.md exists
 * on Vite, preview, and Apache without depending on rewrite.
 *
 * Nested URLs like /social-payment/leaderboard.md are stored as
 * public/social-payment-leaderboard.md so public/social-payment/ does not
 * steal the HTML /social-payment route.
 */

require dirname(__DIR__) . '/public/og/bootstrap.php';
require_once dirname(__DIR__) . '/public/og/staticPages.inc.php';
require_once dirname(__DIR__) . '/public/og/communityDirectory.inc.php';

$publicDir = dirname(__DIR__) . '/public';
$siteUrl = 'https://hey.xyz';

$writeMarkdown = static function (string $relativePath, string $markdown) use ($publicDir): void {
    $absolute = $publicDir . '/' . $relativePath;
    $directory = dirname($absolute);
    if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
        fwrite(STDERR, "Failed to create {$directory}\n");
        exit(1);
    }

    if (file_put_contents($absolute, $markdown) === false) {
        fwrite(STDERR, "Failed to write {$absolute}\n");
        exit(1);
    }

    echo $relativePath . "\n";
};

$publicFileForMarkdownPath = static function (string $pagePath): string {
    if ($pagePath === '') {
        return 'index.md';
    }

    return str_replace('/', '-', $pagePath) . '.md';
};

foreach (array_keys(heyStaticMarketingPages()) as $path) {
    $html = buildStaticMarketingPageHtml($path, $siteUrl);
    if (!is_string($html)) {
        fwrite(STDERR, "Missing HTML for {$path}\n");
        exit(1);
    }

    $writeMarkdown($publicFileForMarkdownPath($path), buildAgentMarkdownFromOgHtml($html));
}

$homeHtml = buildOgHtml(
    $siteUrl . '/',
    DEFAULT_OG_TITLE,
    DEFAULT_DESCRIPTION,
    DEFAULT_OG_IMAGE,
    'website',
    [
        '@context' => 'https://schema.org',
        '@type' => 'WebSite',
        'name' => 'Hey',
        'description' => DEFAULT_DESCRIPTION,
        'url' => $siteUrl
    ],
    false,
    [],
    null,
    null,
    null,
    null,
    null,
    wrapHeyPrerenderArticle(
        '<h1>Hey</h1><p>'
        . escapeHtml(DEFAULT_DESCRIPTION)
        . '</p><nav><ul>'
        . '<li><a href="' . escapeHtml($siteUrl . '/how-it-works') . '">How Hey works</a></li>'
        . '<li><a href="' . escapeHtml($siteUrl . '/social-payment') . '">Social Payment</a></li>'
        . '<li><a href="' . escapeHtml($siteUrl . '/community') . '">Communities</a></li>'
        . '</ul></nav>',
        'hey-pr--home'
    )
);
$writeMarkdown('index.md', buildAgentMarkdownFromOgHtml($homeHtml));

$communityItems = '';
foreach (heyCommunityDirectory() as $community) {
    $url = $siteUrl . '/g/' . $community['address'];
    $communityItems .= '<li><a href="'
        . escapeHtml($url)
        . '"><strong>'
        . escapeHtml($community['name'])
        . '</strong></a> — '
        . escapeHtml($community['description'])
        . '</li>';
}

$communityTitle = 'Communities on Hey';
$communityDescription =
    'Browse Hey communities — crypto, science, art, food, travel, music, and more. Join topic rooms and follow creators on Lens.';
$communityHtml = buildOgHtml(
    $siteUrl . '/community',
    $communityTitle . ' • Hey',
    $communityDescription,
    DEFAULT_OG_IMAGE,
    'website',
    [
        '@context' => 'https://schema.org',
        '@type' => 'CollectionPage',
        'name' => $communityTitle,
        'url' => $siteUrl . '/community'
    ],
    false,
    [],
    null,
    null,
    null,
    null,
    null,
    wrapHeyPrerenderArticle(
        '<h1>' . escapeHtml($communityTitle) . '</h1>'
        . '<p>' . escapeHtml($communityDescription) . '</p>'
        . '<nav aria-label="Communities"><ul>'
        . $communityItems
        . '</ul></nav>',
        'hey-pr--community'
    )
);
$writeMarkdown('community.md', buildAgentMarkdownFromOgHtml($communityHtml));
