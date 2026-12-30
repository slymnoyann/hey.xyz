<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/postMetadataSelection.inc.php';

const HEY_APP_ADDRESS = '0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA';
const GROUP_FEED_POST_LIMIT = 15;
/** How many recent posts are read to find the week's most discussed. */
const GROUP_TOP_POSTS_WINDOW_SECONDS = 7 * 86400;
const GROUP_TOP_POSTS_LIMIT = 10;

$siteUrl = resolveSiteUrl();
$address = trim((string) ($_GET['address'] ?? ''));
$slugParam = trim((string) ($_GET['slug'] ?? ''));

// `/g/crypto`: a readable slug from group-slugs.json. Unknown slugs are 404.
if ($slugParam !== '') {
    $resolved = heyGroupAddressForSlug($slugParam);
    if ($resolved === null) {
        sendOgErrorResponse($siteUrl . '/g/' . rawurlencode($slugParam), $siteUrl, 404);
    }
    if ($slugParam !== strtolower($slugParam)) {
        header('Location: ' . $siteUrl . '/g/' . strtolower($slugParam), true, 301);
        exit;
    }
    $address = (string) $resolved;
}

if ($address === '' || preg_match('/^0x[a-fA-F0-9]{40}$/', $address) !== 1) {
    sendOgErrorResponse($siteUrl, $siteUrl, 400);
}

// A community with a slug lives at its slug: the address URL moves there for
// good, so links and search results that know the old URL keep working.
$groupSlug = heyGroupSlugForAddress($address);
if ($slugParam === '' && $groupSlug !== null) {
    $query = (string) ($_SERVER['QUERY_STRING'] ?? '');
    parse_str($query, $params);
    unset($params['address'], $params['slug']);
    $suffix = $params !== [] ? '?' . http_build_query($params) : '';
    $requestPath = (string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) ?? '');
    $markdownSuffix = preg_match('/(\.html)?\.md$/', $requestPath, $match) === 1 ? $match[0] : '';
    header('Location: ' . $siteUrl . '/g/' . $groupSlug . $markdownSuffix . $suffix, true, 301);
    exit;
}

$canonicalPath = heyGroupPath($address);
$canonicalUrl = $siteUrl . $canonicalPath;
$cacheKey = buildOgCacheKey('group:v17:' . strtolower($address));
$cachedHtml = readOgHtmlCache($cacheKey);

if ($cachedHtml !== null) {
    sendOgResponse($cachedHtml, 200, false, null, '1', 'hit');
}

heyOgClaimHtmlRender($cacheKey, 3600, $canonicalUrl, $siteUrl, null);

$metadataSelection = OG_POST_METADATA_SELECTION;
$rulesSelection = 'rules { required { type address } anyOf { type address } }';

$query = <<<'GQL'
query OgGroup($request: GroupRequest!) {
  group(request: $request) {
    address
    timestamp
    feed {
      address
    }
    metadata {
      name
      description
      coverPicture
      icon
    }
    rules {
      required { type }
      anyOf { type }
    }
  }
}
GQL;

$statsQuery = <<<'GQL'
query OgGroupStats($request: GroupStatsRequest!) {
  groupStats(request: $request) {
    totalMembers
  }
}
GQL;

$postsQuery = <<<GQL
query OgGroupFeed(\$request: PostsRequest!) {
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
        {$rulesSelection}
        stats { comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
      }
      ... on Repost {
        id
        timestamp
        repostOf {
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
          {$rulesSelection}
          stats { comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
        }
      }
    }
  }
}
GQL;

/**
 * @return string|null
 */
function toGroupIsoDate(?string $value): ?string
{
    $value = trim((string) $value);
    if ($value === '') {
        return null;
    }

    try {
        return (new DateTimeImmutable($value))->format(DateTimeInterface::ATOM);
    } catch (Throwable) {
        return null;
    }
}

/**
 * Lightweight ItemList entry for the group hub. Thread schema lives on /posts/…
 *
 * @param array<string, mixed>|null $post
 * @return array{listItem: array<string, mixed>, label: string}|null
 */
function buildGroupFeedListEntry(?array $post, string $siteUrl): ?array
{
    if (!is_array($post)) {
        return null;
    }

    $typename = (string) ($post['__typename'] ?? '');
    $source = $post;

    if ($typename === 'Repost') {
        $source = is_array($post['repostOf'] ?? null) ? $post['repostOf'] : null;
        if ($source === null) {
            return null;
        }
    } elseif ($typename !== 'Post') {
        return null;
    }

    if (postIsSeoExcluded($source)) {
        return null;
    }

    $slug = trim((string) ($source['slug'] ?? ''));
    if ($slug === '') {
        return null;
    }

    $url = $siteUrl . '/posts/' . $slug;
    $author = is_array($source['author'] ?? null) ? $source['author'] : null;
    $authorInfo = resolveAccountInfo($author);
    $postData = resolvePostData($source['metadata'] ?? null);
    $content = markdownToPlainText((string) ($postData['content'] ?? ''));
    $title = markdownToPlainText((string) ($postData['title'] ?? ''));
    $label = truncatePlainText($content !== '' ? $content : $title, 120);
    if ($label === '') {
        $label = 'Post by ' . $authorInfo['usernameLabel'];
    }
    $excerpt = truncatePlainText($content !== '' ? $content : $title, 240);

    $datePublished = toGroupIsoDate((string) ($source['timestamp'] ?? ''));
    if ($datePublished === null) {
        return null;
    }

    $authorHandle = trim((string) ($authorInfo['usernameLabel'] ?? ''));
    $authorName = trim((string) ($authorInfo['displayName'] ?? $authorHandle));
    $authorLocalName = trim((string) ($author['username']['localName'] ?? ''));
    $authorUrl = $authorLocalName !== ''
        ? $siteUrl . '/u/' . rawurlencode($authorLocalName)
        : '';

    return [
        'authorHandle' => $authorHandle,
        'authorName' => $authorName !== '' ? $authorName : 'Hey member',
        'authorUrl' => $authorUrl,
        'datePublished' => $datePublished,
        'excerpt' => $excerpt !== '' ? $excerpt : $label,
        'label' => $label,
        'listItem' => [
            '@type' => 'ListItem',
            'name' => $label,
            'url' => $url
        ]
    ];
}

/**
 * How a group lets people in, as sentences a reader (and a search engine) can
 * use: the Lens rules are contract types, not text.
 *
 * @param array<string, mixed>|null $rules
 * @return list<string>
 */
function describeGroupJoinRules(?array $rules): array
{
    $types = [];
    foreach (['required', 'anyOf'] as $bucket) {
        foreach (is_array($rules[$bucket] ?? null) ? $rules[$bucket] : [] as $rule) {
            $type = is_array($rule) ? (string) ($rule['type'] ?? '') : '';
            if ($type !== '') {
                $types[$type] = true;
            }
        }
    }

    $lines = [];
    if (isset($types['MEMBERSHIP_APPROVAL'])) {
        $lines[] = 'New members are approved by the moderators.';
    }
    if (isset($types['TOKEN_GATED'])) {
        $lines[] = 'Holding the community token is required to join.';
    }
    if (isset($types['SIMPLE_PAYMENT'])) {
        $lines[] = 'Joining requires a one-time payment.';
    }
    if ($lines === []) {
        $lines[] = 'Anyone on Hey can join and post.';
    }
    if (isset($types['BAN_ACCOUNT'])) {
        $lines[] = 'Moderators can remove and ban accounts that break the rules.';
    }

    return $lines;
}

/**
 * Ranks a post by conversation, not reach: a reply counts most because it is
 * the part of the page that is new text.
 *
 * @param array<string, mixed>|null $post
 */
function groupPostDiscussionScore(?array $post): int
{
    $source = is_array($post) && ($post['__typename'] ?? '') === 'Repost'
        ? ($post['repostOf'] ?? null)
        : $post;
    $stats = is_array($source['stats'] ?? null) ? $source['stats'] : [];
    $count = static fn(string $key): int => is_numeric($stats[$key] ?? null) ? max(0, (int) $stats[$key]) : 0;

    return $count('comments') * 3 + $count('quotes') * 2 + $count('reposts') + $count('upvotes');
}

heySvGroupStart((string) $address);

try {
    // group + groupStats depend only on $address, so fetch them in one parallel
    // round trip. Recent posts still wait for the group's feed address.
    [$data, $statsData] = graphqlFetchAllSettled([
        ['query' => $query, 'variables' => ['request' => ['group' => $address]]],
        ['query' => $statsQuery, 'variables' => ['request' => ['group' => $address]]]
    ]);

    if ($data === null) {
        // allSettled swallows transport errors; replay the primary request so a
        // transient failure still falls through to the stale-HTML response.
        $data = graphqlFetch($query, ['request' => ['group' => $address]]);
    }

    $group = is_array($data['group'] ?? null) ? $data['group'] : null;

    if ($group === null) {
        heyOgFinishHtmlFlight($cacheKey);
        sendOgErrorResponse($canonicalUrl, $siteUrl, 404);
    }

    $name = trim((string) ($group['metadata']['name'] ?? ''));
    if ($name === '') {
        $name = 'Group';
    }

    $title = $name . ' • Hey';
    $rawDescription = markdownToPlainText((string) ($group['metadata']['description'] ?? ''));
    $description = truncatePlainText($rawDescription, 160);
    if ($description === '') {
        $description = $name . ' on Hey';
    }

    $icon = sanitizeDStorageUrl((string) ($group['metadata']['icon'] ?? ''));
    $logo = ($icon !== '' && preg_match('/^https?:\/\//', $icon) === 1)
        ? imageKit($icon, 'tr:w-350,h-350,q-100')
        : null;
    $coverUrlRaw = sanitizeDStorageUrl((string) ($group['metadata']['coverPicture'] ?? ''));
    $hasCover = $coverUrlRaw !== '' && preg_match('/^https?:\/\//', $coverUrlRaw) === 1;
    $image = resolveGroupOgImage($group);
    // The icon as the app draws it (AVATAR_BIG); $logo is for share cards.
    $preloadImage = $logo === null ? null : contentImageUrl($icon, 'tr:w-350,h-350,f-webp,q-100');
    $preloadImageSrcSet = null;
    $preloadImageSizes = null;
    if ($hasCover) {
        // contentImageUrl, as in the app: imageKit() leaves a Grove address alone,
        // and the original (3 MB for some covers) was preloaded for nothing.
        $coverDesktop = contentImageUrl($coverUrlRaw, 'tr:w-1350,h-400,f-webp,q-80');
        $coverMobile = contentImageUrl($coverUrlRaw, 'tr:w-780,h-231,f-webp,q-80');
        $preloadImage = $coverDesktop;
        // Same candidates as the cover <img> (Cover.tsx), including 2016w.
        $coverRetina = contentImageUrl($coverUrlRaw, 'tr:w-2016,h-597,f-webp,q-80');
        $preloadImageSrcSet = $coverMobile . ' 780w, ' . $coverDesktop . ' 1350w';
        if ($coverRetina !== $coverDesktop) {
            $preloadImageSrcSet .= ', ' . $coverRetina . ' 2016w';
        }
        $preloadImageSizes = '(max-width: 640px) 100vw, 1350px';
    }

    $members = null;
    $listElements = [];
    $postListItems = '';
    $topListElements = [];
    $topPostListItems = '';
    $joinRules = describeGroupJoinRules(is_array($group['rules'] ?? null) ? $group['rules'] : null);

    // Stats came back with the group query above; enrich SEO when present.
    if (is_array($statsData) && is_numeric($statsData['groupStats']['totalMembers'] ?? null)) {
        $members = (int) $statsData['groupStats']['totalMembers'];
    }

    if ($members !== null) {
        $description = $members . ' members · ' . $description;
        $description = truncatePlainText($description, 160);
    }

    if (!$hasCover) {
        // No cover: a stretched icon or the generic cover made every share card
        // look identical, so paint a group card and use the icon as its artwork.
        $image = heyOgCardUrl([
            'title' => $name,
            'description' => $rawDescription !== '' ? $rawDescription : $description,
            'kicker' => 'Group',
            'subtitle' => $members !== null ? $members . ' members' : 'hey.xyz',
            'image' => is_string($logo) ? $logo : '',
            'fallbackTitle' => 'Group on Hey',
            'fallbackDescription' => $description
        ], $siteUrl);
    }
    // The client paints the bootstrap image as the cover, so it must stay the
    // real artwork rather than the share card.
    $bootstrapImage = $hasCover ? $image : (is_string($logo) ? $logo : DEFAULT_OG_IMAGE);

    $feedAddress = trim((string) ($group['feed']['address'] ?? ''));

    if (
        $feedAddress !== ''
        && preg_match('/^0x[a-fA-F0-9]{40}$/', $feedAddress) === 1
    ) {
        heySvGroupContinue($feedAddress);

        try {
            $postsData = graphqlFetch($postsQuery, [
                'request' => [
                    'filter' => [
                        'apps' => [HEY_APP_ADDRESS],
                        'feeds' => [['feed' => $feedAddress]],
                        'postTypes' => ['ROOT', 'REPOST', 'QUOTE']
                    ],
                    // Fifty: the first ten are the recent list, all of them
                    // are ranked for the week's most discussed.
                    'pageSize' => 'FIFTY'
                ]
            ]);
            $feedItems = is_array($postsData['posts']['items'] ?? null)
                ? $postsData['posts']['items']
                : [];

            $position = 1;
            foreach (array_slice($feedItems, 0, GROUP_FEED_POST_LIMIT) as $feedItem) {
                $entry = buildGroupFeedListEntry(
                    is_array($feedItem) ? $feedItem : null,
                    $siteUrl
                );
                if ($entry === null) {
                    continue;
                }

                $listElements[] = array_merge($entry['listItem'], [
                    'position' => $position
                ]);
                $authorHtml = $entry['authorUrl'] !== ''
                    ? '<a href="' . escapeHtml((string) $entry['authorUrl']) . '">' . escapeHtml((string) $entry['authorName']) . '</a>'
                    : escapeHtml((string) $entry['authorName']);
                $dateIso = (string) $entry['datePublished'];
                $dateShort = substr($dateIso, 0, 10);
                $postListItems .= '<li><article>'
                    . '<p><a href="' . escapeHtml((string) $entry['listItem']['url']) . '">'
                    . escapeHtml((string) $entry['excerpt'])
                    . '</a></p>'
                    . '<p>' . $authorHtml
                    . ' · <time datetime="' . escapeHtml($dateIso) . '">' . escapeHtml($dateShort) . '</time></p>'
                    . '</article></li>';
                $position++;
            }

            // The week's most discussed: what a reader landing from search for
            // this topic would want first, and pages Google can see are alive.
            $cutoff = time() - GROUP_TOP_POSTS_WINDOW_SECONDS;
            $ranked = [];
            foreach ($feedItems as $index => $feedItem) {
                if (!is_array($feedItem)) {
                    continue;
                }
                $source = ($feedItem['__typename'] ?? '') === 'Repost'
                    ? ($feedItem['repostOf'] ?? null)
                    : $feedItem;
                $at = strtotime((string) ($source['timestamp'] ?? ''));
                $score = groupPostDiscussionScore($feedItem);
                if ($at === false || $at < $cutoff || $score <= 0) {
                    continue;
                }
                $ranked[] = ['index' => $index, 'item' => $feedItem, 'score' => $score];
            }
            usort(
                $ranked,
                static fn(array $a, array $b): int => $b['score'] <=> $a['score'] ?: $a['index'] <=> $b['index']
            );
            $seenTop = [];
            $topPosition = 1;
            foreach ($ranked as $candidate) {
                if ($topPosition > GROUP_TOP_POSTS_LIMIT) {
                    break;
                }
                $entry = buildGroupFeedListEntry($candidate['item'], $siteUrl);
                $url = $entry !== null ? (string) $entry['listItem']['url'] : '';
                if ($entry === null || isset($seenTop[$url])) {
                    continue;
                }
                $seenTop[$url] = true;
                $topListElements[] = array_merge($entry['listItem'], ['position' => $topPosition]);
                $topPostListItems .= '<li><a href="'
                    . escapeHtml($url)
                    . '">'
                    . escapeHtml((string) $entry['label'])
                    . '</a></li>';
                $topPosition++;
            }
        } catch (Throwable) {
            // Recent posts enrich the hub; Organization schema still works without them.
        }
    }

    $createdAt = toGroupIsoDate((string) ($group['timestamp'] ?? ''));
    $groupId = $canonicalUrl . '#group';

    $organization = array_filter([
        '@id' => $groupId,
        '@type' => 'Organization',
        'description' => $rawDescription !== '' ? $rawDescription : null,
        'image' => $image !== DEFAULT_OG_IMAGE ? $image : null,
        'interactionStatistic' => $members !== null
            ? [
                '@type' => 'InteractionCounter',
                'interactionType' => 'https://schema.org/JoinAction',
                'name' => 'Members',
                'userInteractionCount' => $members
            ]
            : null,
        'logo' => $logo,
        'name' => $name,
        'url' => $canonicalUrl
    ], static fn($value) => $value !== null);

    $itemList = $listElements !== []
        ? [
            '@type' => 'ItemList',
            'itemListElement' => $listElements,
            'itemListOrder' => 'https://schema.org/ItemListOrderDescending',
            'name' => 'Recent posts',
            'numberOfItems' => count($listElements)
        ]
        : null;

    $topItemList = $topListElements !== []
        ? [
            '@type' => 'ItemList',
            'itemListElement' => $topListElements,
            'itemListOrder' => 'https://schema.org/ItemListOrderDescending',
            'name' => 'Most discussed this week',
            'numberOfItems' => count($topListElements)
        ]
        : null;

    $latestPostDate = null;
    if (is_array($feedItems ?? null) && isset($feedItems[0]['timestamp'])) {
        $latestPostDate = toGroupIsoDate((string) $feedItems[0]['timestamp']);
    }
    $groupDateModified = $latestPostDate ?? $createdAt ?? gmdate('Y-m-d\TH:i:s\Z');

    $collectionPage = array_filter([
        '@id' => $canonicalUrl . '#page',
        '@type' => 'CollectionPage',
        'about' => ['@id' => $groupId],
        'breadcrumb' => [
            '@id' => breadcrumbListId($canonicalUrl),
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                [
                    '@type' => 'ListItem',
                    'item' => $siteUrl,
                    'name' => 'Hey',
                    'position' => 1
                ],
                [
                    '@type' => 'ListItem',
                    'item' => $canonicalUrl,
                    'name' => $name,
                    'position' => 2
                ]
            ]
        ],
        'dateCreated' => $createdAt,
        'dateModified' => $groupDateModified,
        'hasPart' => $topItemList,
        'isPartOf' => ['@id' => $siteUrl . '/#website'],
        'mainEntity' => $itemList,
        'name' => $name,
        'url' => $canonicalUrl
    ], static fn($value) => $value !== null);

    $jsonLd = [
        '@context' => 'https://schema.org',
        '@graph' => array_values(array_filter([
            [
                '@id' => $siteUrl . '/#organization',
                '@type' => 'Organization',
                'name' => 'Hey',
                'url' => $siteUrl
            ],
            [
                '@id' => $siteUrl . '/#website',
                '@type' => 'WebSite',
                'name' => 'Hey',
                'publisher' => ['@id' => $siteUrl . '/#organization'],
                'url' => $siteUrl
            ],
            $organization,
            $collectionPage
        ]))
    ];

    $joinRulesText = implode(' ', $joinRules);
    $groupSummaryRows = '<dt>Community</dt><dd>' . escapeHtml($name) . '</dd>'
        . '<dt>Platform</dt><dd>Hey (Lens Protocol)</dd>'
        . (isset($members) && is_numeric($members) ? '<dt>Members</dt><dd>' . escapeHtml(number_format((int) $members)) . '</dd>' : '')
        . ($joinRulesText !== '' ? '<dt>Access</dt><dd>' . escapeHtml($joinRulesText) . '</dd>' : '')
        . '<dt>Last updated</dt><dd><time datetime="' . escapeHtml($groupDateModified) . '">' . escapeHtml(substr($groupDateModified, 0, 10)) . '</time></dd>';
    // Crawler-only: must stay inside the hidden prerender wrapper or it paints
    // as stray text beside the React shell before/after hydration.
    $groupSummaryHtml = wrapHeyPrerenderArticle(
        '<section aria-label="Community summary"><h2>Community summary</h2><dl>' . $groupSummaryRows . '</dl></section>',
        'hey-pr--group-summary'
    );

    $bodySnippet = buildVisibleBreadcrumbNav([
        ['href' => $siteUrl, 'name' => 'Hey'],
        [
            'current' => true,
            'href' => $canonicalUrl,
            'name' => $name
        ]
    ]) . $groupSummaryHtml . buildGroupCrawlerBodySnippet([
        'description' => $rawDescription,
        'groupName' => $name,
        'groupUrl' => $canonicalUrl,
        'homeUrl' => $siteUrl,
        'joinRules' => $joinRules,
        'members' => $members,
        'postListItemsHtml' => $postListItems,
        'topPostListItemsHtml' => $topPostListItems
    ]);

    $twitterCard = $hasCover || ($image !== DEFAULT_OG_IMAGE) ? 'summary_large_image' : 'summary';
    $extraMeta = array_merge(
        buildTwitterLabelMeta(array_values(array_filter([
            $members !== null ? ['label' => 'Members', 'value' => $members] : null
        ]))),
        heyOgCardImageMeta($image, $title)
    );
    $alternateLinks = [
        'application/json+oembed|' . buildOembedUrl($siteUrl, $canonicalUrl)
    ];

    $pageBootstrap = [
        'address' => $address,
        'slug' => $groupSlug,
        'coverPicture' => $coverUrlRaw !== '' ? $coverUrlRaw : null,
        'description' => $rawDescription,
        'image' => $bootstrapImage,
        'members' => $members,
        'name' => $name
    ];

    $html = buildOgHtml(
        $canonicalUrl,
        $title,
        $description,
        $image,
        'website',
        $jsonLd,
        false,
        $extraMeta,
        $preloadImage,
        $pageBootstrap,
        $preloadImageSrcSet,
        $preloadImageSizes,
        '__HEY_GROUP_BOOTSTRAP__',
        $bodySnippet,
        $twitterCard,
        [],
        $alternateLinks
    );

    writeOgHtmlCache($cacheKey, $html);
    heyOgFinishHtmlFlight($cacheKey);
    sendOgResponse($html, 200, false, null, '1', 'miss');
} catch (Throwable $error) {
    heyOgFinishHtmlFlight($cacheKey);
    sendOgGraphqlFailureResponse(
        $cacheKey,
        3600,
        $canonicalUrl,
        $siteUrl,
        $error,
        null,
        true
    );
}
