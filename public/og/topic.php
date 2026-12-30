<?php

declare(strict_types=1);

/**
 * `/topic/{tag}`: the posts on Hey tagged with one topic.
 *
 * `#eth` and `$ETH` are stored as the same Lens metadata tag (`eth`), so one
 * page answers both. This is the page that gives a pile of short posts a
 * reason to be indexed together: each alone says little, a topic's latest
 * posts, who wrote them and how much they were discussed say a lot. A tag that
 * names a tokenized stock also links its price page.
 *
 * A topic with fewer than TOPIC_MIN_INDEXED_POSTS posts is served `noindex`:
 * a near-empty topic is exactly the thin page Google declines to index.
 */

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/postMetadataSelection.inc.php';
require_once __DIR__ . '/stableOgCards.inc.php';
require_once __DIR__ . '/tokenizedStocks.inc.php';
require_once __DIR__ . '/stockCard.inc.php';

const TOPIC_HEY_APP_ADDRESS = '0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA';
const TOPIC_LIST_LIMIT = 30;
const TOPIC_MIN_INDEXED_POSTS = 3;
const TOPIC_EXCERPT_CHARS = 280;

$siteUrl = resolveSiteUrl();
$rawTag = trim((string) ($_GET['tag'] ?? ''));
$tag = strtolower(ltrim($rawTag, '#$'));

// Same shape the app writes into metadata tags (extractHashtagsFromContent).
if ($tag === '' || preg_match('/^[0-9a-z]\w{0,49}$/', $tag) !== 1 || preg_match('/^0x[a-f0-9]{40}$/', $tag) === 1) {
    sendOgErrorResponse($siteUrl, $siteUrl, 404);
}

$canonicalPath = '/topic/' . $tag;
$canonicalUrl = $siteUrl . $canonicalPath;

if ($rawTag !== $tag) {
    header('Location: ' . $canonicalUrl, true, 301);
    exit;
}

$cacheKey = buildOgCacheKey('topic:v1:' . $tag);
$cachedHtml = readOgHtmlCache($cacheKey);

if ($cachedHtml !== null) {
    sendOgResponse($cachedHtml, 200, false, null, '1', 'hit');
}

$metadataSelection = OG_POST_METADATA_SELECTION;
$postsQuery = <<<GQL
query OgTopicPosts(\$request: PostsRequest!) {
  posts(request: \$request) {
    items {
      __typename
      ... on Post {
        id
        slug
        timestamp
        isDeleted
        author {
          address
          owner
          username { localName value }
          metadata { name picture }
        }
        metadata { {$metadataSelection} }
        stats { comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
      }
    }
  }
}
GQL;

heySvTopicStart($tag);

try {
    $postsData = graphqlFetch($postsQuery, [
        'request' => [
            'filter' => [
                'apps' => [TOPIC_HEY_APP_ADDRESS],
                'metadata' => ['tags' => ['oneOf' => [$tag]]],
                'postTypes' => ['ROOT', 'QUOTE']
            ],
            'pageSize' => 'FIFTY'
        ]
    ]);
    $items = is_array($postsData['posts']['items'] ?? null) ? $postsData['posts']['items'] : [];

    $listElements = [];
    $postItemsHtml = '';
    $position = 1;
    foreach ($items as $item) {
        if ($position > TOPIC_LIST_LIMIT) {
            break;
        }
        if (!is_array($item) || ($item['__typename'] ?? '') !== 'Post' || postIsSeoExcluded($item)) {
            continue;
        }
        $slug = trim((string) ($item['slug'] ?? ''));
        $postData = resolvePostData($item['metadata'] ?? null);
        $text = markdownToPlainText((string) (
            ($postData['content'] ?? '') !== '' ? $postData['content'] : ($postData['title'] ?? '')
        ));
        $timestamp = trim((string) ($item['timestamp'] ?? ''));
        if ($slug === '' || $text === '' || $timestamp === '') {
            continue;
        }

        $url = $siteUrl . '/posts/' . $slug;
        $authorInfo = resolveAccountInfo(is_array($item['author'] ?? null) ? $item['author'] : null);
        $authorUrl = $siteUrl . $authorInfo['canonicalPath'];
        $handle = '@' . ltrim((string) $authorInfo['usernameLabel'], '@');
        $comments = is_numeric($item['stats']['comments'] ?? null) ? (int) $item['stats']['comments'] : 0;
        $label = truncatePlainText($text, 110);

        $listElements[] = [
            '@type' => 'ListItem',
            'name' => $label,
            'position' => $position,
            'url' => $url
        ];
        $postItemsHtml .= '<li><article><p><a href="' . escapeHtml($authorUrl) . '">' . escapeHtml($handle) . '</a>'
            . ($authorInfo['displayName'] !== '' && $authorInfo['displayName'] !== $handle
                ? ' <span>(' . escapeHtml((string) $authorInfo['displayName']) . ')</span>'
                : '')
            . ' · <time datetime="' . escapeHtml($timestamp) . '">' . escapeHtml($timestamp) . '</time>'
            . ($comments > 0 ? ' · ' . $comments . ($comments === 1 ? ' comment' : ' comments') : '')
            . '</p><p>' . nl2br(escapeHtml(truncatePlainText($text, TOPIC_EXCERPT_CHARS)), false) . '</p>'
            . '<p><a href="' . escapeHtml($url) . '">Read the post</a></p></article></li>';
        $position++;
    }

    $postCount = count($listElements);
    $noIndex = $postCount < TOPIC_MIN_INDEXED_POSTS;

    // A tag that is a tokenized stock symbol also links its price page.
    $stock = null;
    $catalog = stockCacheRead('catalog', true);
    if (is_array($catalog) && isset($catalog['symbols'])) {
        $stock = stockResolveCatalogToken($catalog, $tag);
    }
    $stockSymbol = is_array($stock) ? trim((string) ($stock['symbol'] ?? '')) : '';
    $stockName = is_array($stock) ? trim((string) ($stock['name'] ?? '')) : '';

    $title = '#' . $tag . ' posts and discussion on Hey';
    $description = $postCount > 0
        ? 'Read the latest ' . $postCount . ' posts and conversations about #' . $tag . ' on Hey, and join in.'
        : 'Posts and conversations about #' . $tag . ' on Hey.';
    if ($stockSymbol !== '') {
        $description = 'Posts about $' . $stockSymbol . ($stockName !== '' ? ' (' . $stockName . ')' : '')
            . ', a tokenized stock on Base. ' . $description;
    }

    $stockBlock = $stockSymbol !== ''
        ? '<p><a href="' . escapeHtml($siteUrl . '/stock/' . rawurlencode($stockSymbol)) . '">$'
            . escapeHtml($stockSymbol) . ' price and chart</a></p>'
        : '';
    $postsBlock = $postItemsHtml !== ''
        ? '<section aria-label="Posts"><h2>Latest posts</h2><ol>' . $postItemsHtml . '</ol></section>'
        : '<p>No posts about #' . escapeHtml($tag) . ' yet.</p>';

    $bodySnippet = buildVisibleBreadcrumbNav([
        ['href' => $siteUrl, 'name' => 'Hey'],
        ['current' => true, 'href' => $canonicalUrl, 'name' => '#' . $tag]
    ]) . wrapHeyPrerenderArticle(
        '<h1>#' . escapeHtml($tag) . '</h1>'
        . '<p>' . escapeHtml($description) . '</p>'
        . $stockBlock
        . $postsBlock
        . '<nav aria-label="Hey"><a href="' . escapeHtml($siteUrl) . '">Hey</a></nav>',
        'hey-pr--topic'
    );

    $jsonLd = $noIndex ? null : [
        '@context' => 'https://schema.org',
        '@graph' => [
            [
                '@id' => $canonicalUrl . '#page',
                '@type' => 'CollectionPage',
                'about' => ['@type' => 'Thing', 'name' => '#' . $tag],
                'breadcrumb' => [
                    '@type' => 'BreadcrumbList',
                    'itemListElement' => [
                        ['@type' => 'ListItem', 'item' => $siteUrl, 'name' => 'Hey', 'position' => 1],
                        ['@type' => 'ListItem', 'item' => $canonicalUrl, 'name' => '#' . $tag, 'position' => 2]
                    ]
                ],
                'description' => $description,
                'isPartOf' => ['@id' => $siteUrl . '/#website'],
                'mainEntity' => [
                    '@type' => 'ItemList',
                    'itemListElement' => $listElements,
                    'itemListOrder' => 'https://schema.org/ItemListOrderDescending',
                    'name' => 'Latest posts about #' . $tag,
                    'numberOfItems' => $postCount
                ],
                'name' => $title,
                'url' => $canonicalUrl
            ]
        ]
    ];

    $cardImage = ($stockSymbol === '' ? null : heyStockCardUrlForSymbol($stockSymbol, $siteUrl))
        ?? heyStableOgCardUrl('search', $siteUrl);
    $html = buildOgHtml(
        $canonicalUrl,
        $title,
        $description,
        $cardImage,
        'website',
        $jsonLd,
        $noIndex,
        heyOgCardImageMeta($cardImage, '#' . $tag . ' on Hey'),
        null,
        null,
        null,
        null,
        null,
        $bodySnippet
    );

    writeOgHtmlCache($cacheKey, $html);
    sendOgResponse($html, 200, false, null, '1', 'miss');
} catch (Throwable $error) {
    sendOgGraphqlFailureResponse($cacheKey, 3600, $canonicalUrl, $siteUrl, $error);
}
