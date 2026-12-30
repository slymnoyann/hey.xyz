<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

const HEY_APP_ADDRESS = '0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA';
const HOME_FEATURED_POST_LIMIT = 10;
const HOME_HTML_CACHE_CONTROL =
    'public, max-age=60, s-maxage=300, stale-while-revalidate=3600';
// private keeps HTML out of shared caches; no-cache (not no-store) lets Chrome
// bfcache the document while still revalidating on reuse.
const HOME_AUTHED_HTML_CACHE_CONTROL = 'private, no-cache';

$siteUrl = resolveSiteUrl();
$canonicalUrl = $siteUrl . '/';
$isAuthedVisitor = heyOgHasAuthCookie();
$homeCacheControl = $isAuthedVisitor
    ? HOME_AUTHED_HTML_CACHE_CONTROL
    : HOME_HTML_CACHE_CONTROL;
if (trim((string) ($_GET['text'] ?? '')) !== '') {
    sendOgResponse(buildOgHtml(
        $canonicalUrl,
        DEFAULT_OG_TITLE,
        DEFAULT_DESCRIPTION,
        DEFAULT_OG_IMAGE,
        'website',
        null,
        true
    ), 200, false, 'private, no-store');
}
$title = DEFAULT_OG_TITLE;
$description = DEFAULT_DESCRIPTION;
$cacheKey = buildOgCacheKey('home:v8');
// Signed-in shells must not be served from the public guest HTML cache.
$cachedHtml = $isAuthedVisitor ? null : readOgHtmlCache($cacheKey, 600);

if ($cachedHtml !== null) {
    sendOgResponse($cachedHtml, 200, false, $homeCacheControl, '1', 'hit');
}

heyOgClaimHtmlRender($cacheKey, 600, $canonicalUrl, $siteUrl, $homeCacheControl);

$metadataSelection = <<<'GQL'
  __typename
  ... on TextOnlyMetadata { content }
  ... on StoryMetadata { content }
  ... on ImageMetadata { content }
  ... on VideoMetadata { content }
  ... on AudioMetadata { content }
  ... on LinkMetadata { content }
  ... on ArticleMetadata { title content }
  ... on EmbedMetadata { content }
  ... on EventMetadata { content }
  ... on MintMetadata { content }
  ... on LivestreamMetadata { content }
  ... on CheckingInMetadata { content }
  ... on SpaceMetadata { content }
  ... on ThreeDMetadata { content }
  ... on TransactionMetadata { content }
GQL;
$postsQuery = <<<GQL
query OgHomeFeatured(\$request: PostsRequest!) {
  posts(request: \$request) {
    items {
      __typename
      ... on Post {
        slug
        isDeleted
        author {
          username { localName }
          metadata { name }
        }
        metadata { {$metadataSelection} }
      }
    }
  }
}
GQL;

$featuredItems = [];

try {
        $postsData = graphqlFetch($postsQuery, [
            'request' => [
                'filter' => [
                    'apps' => [HEY_APP_ADDRESS],
                    'postTypes' => ['ROOT', 'QUOTE']
                ],
                'pageSize' => 'TEN'
            ]
        ]);
        $feedItems = is_array($postsData['posts']['items'] ?? null)
            ? $postsData['posts']['items']
            : [];

        foreach ($feedItems as $feedItem) {
            if (count($featuredItems) >= HOME_FEATURED_POST_LIMIT) {
                break;
            }

            if (!is_array($feedItem) || ($feedItem['__typename'] ?? '') !== 'Post') {
                continue;
            }

            if (!empty($feedItem['isDeleted'])) {
                continue;
            }

            $slug = trim((string) ($feedItem['slug'] ?? ''));
            if ($slug === '') {
                continue;
            }

            $postData = resolvePostData($feedItem['metadata'] ?? null);
            $plain = markdownToPlainText((string) ($postData['content'] ?? ''));
            $articleTitle = markdownToPlainText((string) ($postData['title'] ?? ''));
            $labelSource = $plain !== '' ? $plain : $articleTitle;

            if (isThinPostPlainText($labelSource)) {
                continue;
            }

            $label = truncatePlainText(
                $labelSource !== '' ? $labelSource : 'Post on Hey',
                110
            );
            $authorName = trim((string) ($feedItem['author']['metadata']['name'] ?? ''));
            $authorHandle = trim((string) ($feedItem['author']['username']['localName'] ?? ''));
            $authorLabel = $authorName !== ''
                ? $authorName
                : ($authorHandle !== '' ? '@' . $authorHandle : 'Hey');

            $featuredItems[] = [
                'author' => $authorLabel,
                'label' => $label,
                'url' => $siteUrl . '/posts/' . $slug
            ];
        }
} catch (Throwable $error) {
    if (
        isLensTransportFailure($error)
        || str_contains($error->getMessage(), 'Lens transport breaker:')
    ) {
        heyOgFinishHtmlFlight($cacheKey);
        sendOgGraphqlFailureResponse(
            $cacheKey,
            600,
            $canonicalUrl,
            $siteUrl,
            $error,
            HOME_HTML_CACHE_CONTROL
        );
    }
}

$listElements = [];
$postListHtml = '';
foreach ($featuredItems as $index => $item) {
    $listElements[] = [
        '@type' => 'ListItem',
        'position' => $index + 1,
        'name' => $item['label'],
        'url' => $item['url']
    ];
    $postListHtml .= '<li><a href="'
        . escapeHtml($item['url'])
        . '">'
        . escapeHtml($item['label'])
        . '</a> by '
        . escapeHtml($item['author'])
        . '</li>';
}

$jsonLdGraph = [
    [
        '@id' => $siteUrl . '/#organization',
        '@type' => 'Organization',
        'logo' => [
            '@type' => 'ImageObject',
            'url' => HEY_OG_LOGO_URL
        ],
        'name' => 'Hey',
        'url' => $siteUrl
    ],
    [
        '@id' => $siteUrl . '/#website',
        '@type' => 'WebSite',
        'description' => $description,
        'name' => 'Hey',
        'publisher' => ['@id' => $siteUrl . '/#organization'],
        'url' => $siteUrl
    ]
];

if ($listElements !== []) {
    $jsonLdGraph[] = [
        '@type' => 'ItemList',
        'itemListElement' => $listElements,
        'name' => 'Recent posts on Hey',
        'numberOfItems' => count($listElements)
    ];
}

$jsonLd = [
    '@context' => 'https://schema.org',
    '@graph' => $jsonLdGraph
];

$featuredNav = $postListHtml !== ''
    ? '<nav aria-label="Recent posts"><h2>Recent posts</h2><ul>'
        . $postListHtml
        . '</ul></nav>'
    : '';

$bodySnippet = wrapHeyPrerenderArticle(
    '<h1>Hey</h1>'
    . '<p>' . escapeHtml($description) . '</p>'
    . '<ul>'
    . '<li><a href="' . escapeHtml($siteUrl . '/how-it-works') . '">How Hey works</a></li>'
    . '<li><a href="' . escapeHtml($siteUrl . '/developer') . '">Developer</a></li>'
    . '<li><a href="' . escapeHtml($siteUrl . '/social-payment') . '">Social Payment</a></li>'
    . '<li><a href="' . escapeHtml($siteUrl . '/community') . '">Communities</a></li>'
    . '<li><a href="' . escapeHtml($siteUrl . '/premium') . '">Premium</a></li>'
    . '</ul>'
    . $featuredNav
    . '<nav aria-label="Hey"><a href="' . escapeHtml($canonicalUrl) . '">Home</a></nav>',
    'hey-pr--home'
);
// No visible featured figure/preload: that media is not Discover LCP and
// painted a full-bleed image on mobile before the feed.

$html = buildOgHtml(
    $canonicalUrl,
    $title,
    $description,
    DEFAULT_OG_IMAGE,
    'website',
    $jsonLd,
    false,
    [],
    null,
    null,
    null,
    null,
    null,
    $bodySnippet,
    'summary_large_image'
);

if (!$isAuthedVisitor) {
    writeOgHtmlCache($cacheKey, $html);
}
heyOgFinishHtmlFlight($cacheKey);
sendOgResponse($html, 200, false, $homeCacheControl, '1', 'miss');
