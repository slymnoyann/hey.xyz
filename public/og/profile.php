<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/hiddenProfilePages.inc.php';
require_once __DIR__ . '/postMetadataSelection.inc.php';

const HEY_LOGO_URL = 'https://hey.xyz/logo.png';
const HEY_APP_ADDRESS = '0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA';
const PROFILE_FEED_POST_LIMIT = 10;
const PROFILE_HTML_CACHE_CONTROL =
    'public, max-age=120, s-maxage=900, stale-while-revalidate=86400';

$siteUrl = resolveSiteUrl();
$username = trim((string) ($_GET['username'] ?? ''));
$address = trim((string) ($_GET['address'] ?? ''));

if ($username === '' && $address === '') {
    sendOgErrorResponse($siteUrl, $siteUrl, 400);
}

// A hidden profile answers 404 before the HTML cache and before the metadata
// query: the page must never be served, cached, indexed or described.
if ($username !== '' && isHeyHiddenProfileUsername($username)) {
    sendOgErrorResponse($siteUrl . '/u/' . rawurlencode($username), $siteUrl, 404);
}

$request = $username !== ''
    ? ['username' => ['localName' => $username]]
    : ['address' => $address];

$isAddressRequest = $username === '' && $address !== '';
$requestedTab = trim((string) ($_GET['tab'] ?? ''));
$contentTab = heyOgProfileContentTab($requestedTab);
$canonicalPath = $username !== ''
    ? '/u/' . rawurlencode($username)
    : '/account/' . $address;
$canonicalUrl = $siteUrl . $canonicalPath;
if (!$isAddressRequest && $requestedTab !== '' && $contentTab === null) {
    header('Cache-Control: public, max-age=86400');
    header('Location: ' . $canonicalUrl, true, 301);
    exit;
}
if ($contentTab !== null) {
    $canonicalUrl .= '?tab=' . rawurlencode($contentTab);
}
$cacheKey = buildOgCacheKey(
    'profile:v37:' . ($username !== '' ? 'u:' . strtolower($username) : 'a:' . strtolower($address))
        . ($contentTab !== null ? ':tab:' . $contentTab : '')
);

// Address requests may 301 to /u/... after GraphQL — skip stale HTML cache.
if (!$isAddressRequest) {
    $cachedHtml = readOgHtmlCache($cacheKey, HEY_OG_HTML_REVALIDATE_SECONDS);

    if ($cachedHtml !== null) {
        sendOgResponse($cachedHtml, 200, false, PROFILE_HTML_CACHE_CONTROL, '1', 'hit');
    }
}

$query = <<<'GQL'
query OgProfile($request: AccountRequest!) {
  account(request: $request) {
    address
    owner
    createdAt
    metadata {
      name
      bio
      picture
      coverPicture
      attributes { key value }
    }
    username(request: { autoResolve: true }) {
      localName
      namespace
      value
    }
  }
}
GQL;

$metadataSelection = OG_POST_METADATA_SELECTION;
$socialSelection = OG_POST_SOCIAL_SELECTION;
$rulesSelection = 'rules { required { type address } anyOf { type address } }';
$postsQuery = <<<GQL
query OgProfileFeed(\$request: PostsRequest!) {
  posts(request: \$request) {
    items {
      __typename
      ... on Post {
        id
        slug
        timestamp
        isDeleted
        metadata { {$metadataSelection} }
        {$socialSelection}
        {$rulesSelection}
        stats { bookmarks comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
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
          {$socialSelection}
          {$rulesSelection}
          stats { bookmarks comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
        }
      }
    }
  }
}
GQL;

/**
 * Communities the account manages; the client keeps the ones it owns. Sent in
 * the profile bootstrap so the "Communities founded" strip paints with the
 * header instead of appearing later and pushing the tabs and feed down (the
 * profile page's main layout shift). Same icon transform as FounderGroup.
 */
$founderGroupsQuery = <<<'GQL'
query OgFounderGroups($request: GroupsRequest!) {
  groups(request: $request) {
    items {
      address
      owner
      metadata { name icon(request: { preferTransform: { widthBased: { width: 100 } } }) }
    }
  }
}
GQL;

$statsQuery = <<<'GQL'
query OgProfileStats($request: AccountStatsRequest!) {
  accountStats(request: $request) {
    feedStats { posts comments reposts quotes reactions }
    graphFollowStats { followers following }
  }
}
GQL;

/**
 * @return string|null
 */
function toIsoDate(?string $value): ?string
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
 * @param array<string, mixed>|null $post
 * @param array{name: string, personId: string, username: string} $profileAuthor
 * @return array<string, mixed>|null
 */
function buildProfileFeedPostNode(?array $post, string $siteUrl, array $profileAuthor): ?array
{
    if (!is_array($post)) {
        return null;
    }

    $typename = (string) ($post['__typename'] ?? '');
    $source = $post;
    $isRepost = false;

    if ($typename === 'Repost') {
        $source = is_array($post['repostOf'] ?? null) ? $post['repostOf'] : null;
        $isRepost = true;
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
    $postData = resolvePostData($source['metadata'] ?? null);
    $content = markdownToPlainText((string) ($postData['content'] ?? ''));
    $title = markdownToPlainText((string) ($postData['title'] ?? ''));
    $stats = is_array($source['stats'] ?? null) ? $source['stats'] : [];
    $commentCount = isset($stats['comments']) && is_numeric($stats['comments'])
        ? (int) $stats['comments']
        : null;
    if ($commentCount !== null && $commentCount <= 0) {
        $commentCount = null;
    }
    $interactionStatistic = buildSocialPostInteractionStatistic($stats);

    if ($isRepost) {
        $originalDate = toIsoDate((string) ($source['timestamp'] ?? ''));
        $repostDate = toIsoDate((string) ($post['timestamp'] ?? ''));
        if ($originalDate === null || $repostDate === null) {
            return null;
        }

        $originalAuthorInfo = resolveAccountInfo(
            is_array($source['author'] ?? null) ? $source['author'] : null
        );
        $originalAuthorUrl = $siteUrl . $originalAuthorInfo['canonicalPath'];
        $label = truncatePlainText($content !== '' ? $content : $title, 80);
        if ($label === '') {
            $label = 'Post by ' . $originalAuthorInfo['usernameLabel'];
        }

        $originalPosting = withPostSeoEntities(array_filter([
            '@id' => $url . '#post',
            '@type' => 'SocialMediaPosting',
            'author' => [
                '@id' => $originalAuthorUrl . '#person',
                '@type' => 'Person',
                'alternateName' => $originalAuthorInfo['usernameLabel'],
                'name' => $originalAuthorInfo['displayName'],
                'url' => $originalAuthorUrl
            ],
            'commentCount' => $commentCount,
            'datePublished' => $originalDate,
            'identifier' => trim((string) ($source['id'] ?? '')) !== ''
                ? trim((string) $source['id'])
                : null,
            'interactionStatistic' => $interactionStatistic !== [] ? $interactionStatistic : null,
            'text' => $content !== '' ? $content : $label,
            'url' => $url
        ], static fn($value) => $value !== null && $value !== ''), $source, (string) ($postData['content'] ?? ''), $siteUrl);

        return array_filter([
            '@id' => $url . '#repost-' . trim((string) ($post['id'] ?? '')),
            '@type' => 'ShareAction',
            'name' => 'Repost',
            'agent' => [
                '@id' => $profileAuthor['personId'],
                '@type' => 'Person',
                'alternateName' => $profileAuthor['username'],
                'name' => $profileAuthor['name']
            ],
            'object' => $originalPosting,
            'startTime' => $repostDate
        ], static fn($value) => $value !== null && $value !== '');
    }

    $label = truncatePlainText($content !== '' ? $content : $title, 80);
    if ($label === '') {
        $label = 'Post by ' . $profileAuthor['username'];
    }

    $datePublished = toIsoDate((string) ($source['timestamp'] ?? ''));
    if ($datePublished === null) {
        return null;
    }

    return withPostSeoEntities(array_filter([
        '@id' => $url . '#post',
        '@type' => 'SocialMediaPosting',
        'author' => [
            '@id' => $profileAuthor['personId'],
            '@type' => 'Person',
            'alternateName' => $profileAuthor['username'],
            'name' => $profileAuthor['name']
        ],
        'commentCount' => $commentCount,
        'datePublished' => $datePublished,
        'interactionStatistic' => $interactionStatistic !== [] ? $interactionStatistic : null,
        'text' => $content !== '' ? $content : $label,
        'url' => $url
    ], static fn($value) => $value !== null && $value !== ''), $source, (string) ($postData['content'] ?? ''), $siteUrl);
}

/**
 * @param mixed $value
 */
function isUsableHttpUrl($value): bool
{
    return is_string($value)
        && $value !== ''
        && $value !== DEFAULT_AVATAR
        && $value !== DEFAULT_OG_IMAGE
        && preg_match('#^https?://#i', $value) === 1;
}

/**
 * @return array<string, mixed>|null
 */
function buildPersonImageObject(?string $imageUrl): array|null
{
    if (!isUsableHttpUrl($imageUrl)) {
        return null;
    }

    return [
        '@type' => 'ImageObject',
        'contentUrl' => $imageUrl,
        'url' => $imageUrl
    ];
}

function toAbsoluteHttpUrl(string $value): ?string
{
    $trimmed = trim($value);
    if ($trimmed === '') {
        return null;
    }

    if (str_starts_with($trimmed, '/') && !str_starts_with($trimmed, '//')) {
        return null;
    }

    if (
        preg_match('#^[a-z][a-z\d+.-]*:#i', $trimmed) === 1
        && preg_match('#^https?:#i', $trimmed) !== 1
    ) {
        return null;
    }

    $withProtocol = preg_match('#^https?://#i', $trimmed) === 1
        ? $trimmed
        : 'https://' . preg_replace('#^//#', '', $trimmed);

    $parts = parse_url($withProtocol);
    if (!is_array($parts)) {
        return null;
    }

    $scheme = strtolower((string) ($parts['scheme'] ?? ''));
    if ($scheme !== 'http' && $scheme !== 'https') {
        return null;
    }

    $hostname = strtolower((string) ($parts['host'] ?? ''));
    if (
        $hostname === ''
        || str_contains($hostname, '..')
        || str_starts_with($hostname, '.')
        || str_ends_with($hostname, '.')
        || !str_contains($hostname, '.')
    ) {
        return null;
    }

    if (($parts['user'] ?? '') !== '' || ($parts['pass'] ?? '') !== '') {
        return null;
    }

    $path = (string) ($parts['path'] ?? '');
    $query = isset($parts['query']) ? '?' . $parts['query'] : '';
    $fragment = isset($parts['fragment']) ? '#' . $parts['fragment'] : '';
    $port = isset($parts['port']) ? ':' . $parts['port'] : '';

    if ($path === '') {
        $path = '/';
    }

    return $scheme . '://' . $hostname . $port . $path . $query . $fragment;
}

function resolveXProfileUrl(string $raw): ?string
{
    $trimmed = ltrim(trim($raw), '@');
    if ($trimmed === '') {
        return null;
    }

    $looksLikeXUrl = preg_match('#^https?://#i', $trimmed) === 1
        || preg_match('#^(www\.)?(x|twitter)\.com(/|$)#i', $trimmed) === 1;

    if ($looksLikeXUrl) {
        $absolute = toAbsoluteHttpUrl($trimmed);
        if ($absolute === null) {
            return null;
        }

        $parts = parse_url($absolute);
        if (!is_array($parts)) {
            return null;
        }

        $host = preg_replace('#^www\.#', '', strtolower((string) ($parts['host'] ?? '')));
        if ($host !== 'x.com' && $host !== 'twitter.com') {
            return null;
        }

        $segments = array_values(array_filter(explode('/', (string) ($parts['path'] ?? ''))));
        $handle = ltrim((string) ($segments[0] ?? ''), '@');
        if ($handle === '' || preg_match('/^\w{1,15}$/', $handle) !== 1) {
            return null;
        }

        return 'https://x.com/' . $handle;
    }

    if (preg_match('/^\w{1,15}$/', $trimmed) !== 1) {
        return null;
    }

    return 'https://x.com/' . $trimmed;
}

/**
 * @param list<array<string, mixed>> $attributes
 * @return list<string>
 */
function resolveProfileSameAs(array $attributes): array
{
    $sameAs = [];

    foreach ($attributes as $attribute) {
        if (!is_array($attribute)) {
            continue;
        }

        $key = trim((string) ($attribute['key'] ?? ''));
        $value = trim((string) ($attribute['value'] ?? ''));
        if ($value === '') {
            continue;
        }

        if ($key === 'website') {
            $websiteUrl = toAbsoluteHttpUrl($value);
            if ($websiteUrl !== null) {
                $sameAs[] = $websiteUrl;
            }
        }

        if ($key === 'x') {
            $xUrl = resolveXProfileUrl($value);
            if ($xUrl !== null) {
                $sameAs[] = $xUrl;
            }
        }
    }

    return array_values(array_unique($sameAs));
}

/**
 * @return string|null
 */
function resolveProfileDateModified(?string $createdAt): ?string
{
    return toIsoDate($createdAt);
}

heyOgClaimHtmlRender($cacheKey, 7200, $canonicalUrl, $siteUrl, PROFILE_HTML_CACHE_CONTROL);


/**
 * A description for a profile with no bio. "Name (@handle) on Hey" again told
 * search engines nothing the title had not; who follows the account, how much
 * it posts and what about does.
 *
 * @param list<mixed> $feedItems The profile's recent posts, for their topics.
 */
function buildProfileFallbackDescription(string $title, ?int $followers, ?int $posts, array $feedItems): string
{
    $facts = [];
    if ($followers !== null && $followers > 0) {
        $facts[] = number_format($followers) . ($followers === 1 ? ' follower' : ' followers');
    }
    if ($posts !== null && $posts > 0) {
        $facts[] = number_format($posts) . ($posts === 1 ? ' post' : ' posts');
    }

    $topics = [];
    foreach ($feedItems as $item) {
        if (!is_array($item)) {
            continue;
        }
        $source = ($item['__typename'] ?? '') === 'Repost' && is_array($item['repostOf'] ?? null)
            ? $item['repostOf']
            : $item;
        foreach (readPostMetadataTags($source['metadata'] ?? null) as $tag) {
            $tag = strtolower(trim($tag));
            if ($tag !== '' && preg_match('/^[0-9a-z]\w{0,49}$/', $tag) === 1) {
                $topics[$tag] = ($topics[$tag] ?? 0) + 1;
            }
        }
    }
    arsort($topics);
    $topTopics = array_map(static fn(string $tag): string => '#' . $tag, array_slice(array_keys($topics), 0, 3));

    $description = $title;
    if ($facts !== []) {
        $description .= ': ' . implode(', ', $facts) . '.';
    }
    if ($topTopics !== []) {
        $description .= ($facts !== [] ? ' ' : ' · ') . 'Posts about ' . implode(', ', $topTopics) . '.';
    }

    return truncatePlainText($description, POST_OG_DESCRIPTION_MAX);
}

if ($username !== '') {
    heySvProfileStart(strtolower($username));
}

try {
    $data = graphqlFetch($query, ['request' => $request]);
    $account = is_array($data['account'] ?? null) ? $data['account'] : null;

    $isDeleted = $account !== null && isDeletedAccount($account);

    if ($account === null || $isDeleted) {
        heyOgFinishHtmlFlight($cacheKey);
        if ($isDeleted) {
            forgetOgHtmlCache($cacheKey);
        }
        sendOgErrorResponse($canonicalUrl, $siteUrl, 404, $isDeleted);
    }

    if (heySeoAccountIsGone($account)) {
        heyOgFinishHtmlFlight($cacheKey);
        forgetOgHtmlCache($cacheKey);
        sendOgErrorResponse($canonicalUrl, $siteUrl, 410, true);
    }

    $info = resolveAccountInfo($account);
    $canonicalUrl = $siteUrl . $info['canonicalPath'];
    if ($contentTab !== null) {
        $canonicalUrl .= '?tab=' . rawurlencode($contentTab);
    }

    // Crawlers hitting /account/0x… with a resolvable Lens username → permanent /u/…
    if ($isAddressRequest && str_starts_with($info['canonicalPath'], '/u/')) {
        heyOgFinishHtmlFlight($cacheKey);
        http_response_code(301);
        header('Location: ' . $canonicalUrl);
        header('Cache-Control: public, max-age=3600');
        exit;
    }

    $personId = $canonicalUrl . '#person';
    $title = buildPostShareTitle($account);

    $bio = markdownToPlainText((string) ($account['metadata']['bio'] ?? ''));

    $share = resolveProfileShareImage($account, $bio, $title, $username, $siteUrl);
    $image = $share['image'];
    $personImage = resolveAvatarUrl($account);
    if ($personImage === DEFAULT_AVATAR) {
        $personImage = null;
    }
    $coverUrl = resolveCoverUrl($account);
    $coverUrlMobile = resolveCoverUrlMobile($account);
    $preloadImage = $coverUrl !== ''
        ? $coverUrl
        : (str_contains($image, '/og-card?') ? null : $image);
    $preloadImageSrcSet = null;
    $preloadImageSizes = null;
    if ($coverUrl !== '' && $coverUrlMobile !== '') {
        // Same candidates as the cover <img> (Cover.tsx): without 2016w a 2x
        // screen preloaded 1350w and then downloaded 2016w for the image.
        $preloadImageSrcSet = $coverUrlMobile . ' 780w, ' . $coverUrl . ' 1350w';
        if (str_contains($coverUrl, 'tr:w-1350,h-400,f-webp,q-80')) {
            $preloadImageSrcSet .= ', '
                . str_replace('tr:w-1350,h-400,f-webp,q-80', 'tr:w-2016,h-597,f-webp,q-80', $coverUrl)
                . ' 2016w';
        }
        $preloadImageSizes = '(max-width: 640px) 100vw, 1350px';
    }

    $followers = null;
    $following = null;
    $posts = null;
    $comments = null;
    $quotesCount = null;
    $repostsCount = null;
    $reactions = null;
    $accountAddress = trim((string) ($account['address'] ?? ''));
    $ownedPostNodes = [];
    $founderGroups = null;
    $profileAuthor = [
        'name' => $info['displayName'],
        'personId' => $personId,
        'username' => $info['usernameLabel']
    ];

    if ($accountAddress !== '') {
        if ($username !== '') {
            heySvProfileContinue(strtolower($username));
        }

        // Read below; it travels beside the queries.
        heySvPinnedPostAhead($accountAddress);

        [$accountStatsData, $postsData, $founderGroupsData] = graphqlFetchAllSettled([
            [
                'query' => $statsQuery,
                'variables' => ['request' => ['account' => $accountAddress]]
            ],
            [
                'query' => $postsQuery,
                'variables' => [
                    'request' => [
                        'filter' => [
                            'apps' => [HEY_APP_ADDRESS],
                            'authors' => [$accountAddress],
                            'postTypes' => ['ROOT', 'REPOST', 'QUOTE']
                        ],
                        'pageSize' => 'TEN'
                    ]
                ]
            ],
            [
                'query' => $founderGroupsQuery,
                'variables' => [
                    'request' => [
                        'filter' => [
                            'managedBy' => [
                                'address' => $accountAddress,
                                'includeOwners' => true
                            ]
                        ],
                        'orderBy' => 'LATEST_FIRST',
                        'pageSize' => 'FIFTY'
                    ]
                ]
            ]
        ]);

        if (is_array($founderGroupsData) && is_array($founderGroupsData['groups']['items'] ?? null)) {
            $founderGroups = [];
            foreach ($founderGroupsData['groups']['items'] as $group) {
                $groupAddress = trim((string) ($group['address'] ?? ''));
                $groupOwner = trim((string) ($group['owner'] ?? ''));
                if ($groupAddress === '' || strcasecmp($groupOwner, $accountAddress) !== 0) {
                    continue;
                }

                $founderGroups[] = array_filter([
                    'address' => $groupAddress,
                    'icon' => trim((string) ($group['metadata']['icon'] ?? '')),
                    'name' => trim((string) ($group['metadata']['name'] ?? '')),
                    'owner' => $groupOwner
                ], static fn($value) => $value !== '');
            }
        }

        if (is_array($accountStatsData)) {
            $feedStats = is_array($accountStatsData['accountStats']['feedStats'] ?? null)
                ? $accountStatsData['accountStats']['feedStats']
                : [];
            $graphFollowStats = is_array(
                $accountStatsData['accountStats']['graphFollowStats'] ?? null
            )
                ? $accountStatsData['accountStats']['graphFollowStats']
                : [];
            if (is_numeric($feedStats['posts'] ?? null)) {
                $posts = (int) $feedStats['posts'];
            }
            if (is_numeric($feedStats['comments'] ?? null)) {
                $comments = (int) $feedStats['comments'];
            }
            if (is_numeric($feedStats['quotes'] ?? null)) {
                $quotesCount = (int) $feedStats['quotes'];
            }
            if (is_numeric($feedStats['reposts'] ?? null)) {
                $repostsCount = (int) $feedStats['reposts'];
            }
            if (is_numeric($feedStats['reactions'] ?? null)) {
                $reactions = (int) $feedStats['reactions'];
            }
            if (is_numeric($graphFollowStats['followers'] ?? null)) {
                $followers = (int) $graphFollowStats['followers'];
            }
            if (is_numeric($graphFollowStats['following'] ?? null)) {
                $following = (int) $graphFollowStats['following'];
            }
        }

        $feedItems = is_array($postsData) && is_array($postsData['posts']['items'] ?? null)
            ? $postsData['posts']['items']
            : [];

        foreach ($feedItems as $feedItem) {
            if (count($ownedPostNodes) >= PROFILE_FEED_POST_LIMIT) {
                break;
            }

            $node = buildProfileFeedPostNode(
                is_array($feedItem) ? $feedItem : null,
                $siteUrl,
                $profileAuthor
            );
            if ($node !== null) {
                $ownedPostNodes[] = $node;
            }
        }
    }

    $authoredPostRefs = [];
    foreach ($ownedPostNodes as $node) {
        if (($node['@type'] ?? '') !== 'SocialMediaPosting') {
            continue;
        }

        $nodeId = trim((string) ($node['@id'] ?? ''));
        if ($nodeId !== '') {
            $authoredPostRefs[] = ['@id' => $nodeId];
        }
    }

    $createdAt = toIsoDate((string) ($account['createdAt'] ?? ''));
    $dateModified = $createdAt ?? resolveProfileDateModified(
        (string) ($account['createdAt'] ?? '')
    );

    $location = '';
    $attributes = is_array($account['metadata']['attributes'] ?? null)
        ? $account['metadata']['attributes']
        : [];
    foreach ($attributes as $attribute) {
        if (!is_array($attribute)) {
            continue;
        }
        $key = trim((string) ($attribute['key'] ?? ''));
        $value = trim((string) ($attribute['value'] ?? ''));
        if ($key === 'location' && $value !== '') {
            $location = $value;
        }
    }
    $sameAs = resolveProfileSameAs($attributes);

    $agentInteractionStatistic = [];
    if (is_numeric($posts)) {
        $agentInteractionStatistic[] = [
            '@type' => 'InteractionCounter',
            'interactionType' => 'https://schema.org/WriteAction',
            'name' => 'Posts',
            'userInteractionCount' => (int) $posts
        ];
    }
    if (is_numeric($comments)) {
        $agentInteractionStatistic[] = [
            '@type' => 'InteractionCounter',
            'interactionType' => 'https://schema.org/WriteAction',
            'name' => 'Comments',
            'userInteractionCount' => (int) $comments
        ];
    }
    if (is_numeric($quotesCount)) {
        $agentInteractionStatistic[] = [
            '@type' => 'InteractionCounter',
            'interactionType' => 'https://schema.org/WriteAction',
            'name' => 'Quotes',
            'userInteractionCount' => (int) $quotesCount
        ];
    }
    if (is_numeric($repostsCount)) {
        $agentInteractionStatistic[] = [
            '@type' => 'InteractionCounter',
            'interactionType' => 'https://schema.org/ShareAction',
            'name' => 'Reposts',
            'userInteractionCount' => (int) $repostsCount
        ];
    }
    if (is_numeric($following)) {
        $agentInteractionStatistic[] = [
            '@type' => 'InteractionCounter',
            'interactionType' => 'https://schema.org/FollowAction',
            'name' => 'Following',
            'userInteractionCount' => (int) $following
        ];
    }

    $interactionStatistic = [];
    if (is_numeric($followers)) {
        $interactionStatistic[] = [
            '@type' => 'InteractionCounter',
            'interactionType' => 'https://schema.org/FollowAction',
            'name' => 'Followers',
            'userInteractionCount' => (int) $followers
        ];
    }
    if (is_numeric($reactions)) {
        $interactionStatistic[] = [
            '@type' => 'InteractionCounter',
            'interactionType' => 'https://schema.org/LikeAction',
            'name' => 'Likes',
            'userInteractionCount' => (int) $reactions
        ];
    }

    $collectionSize = is_numeric($posts)
        ? (int) $posts
        : ($authoredPostRefs !== [] ? count($authoredPostRefs) : null);
    $ownsCollection = null;
    if ($collectionSize !== null || $authoredPostRefs !== []) {
        $ownsCollection = array_filter([
            '@type' => 'Collection',
            'about' => $bio !== '' ? $bio : null,
            'collectionSize' => $collectionSize,
            'hasPart' => $authoredPostRefs !== [] ? $authoredPostRefs : null,
            'isPartOf' => [
                '@type' => 'WebPage',
                'url' => $canonicalUrl
            ],
            'name' => 'Posts'
        ], static fn($value) => $value !== null);
    }

    $mainEntity = array_filter([
        '@id' => $personId,
        '@type' => 'Person',
        'additionalName' => $info['usernameLabel'],
        'agentInteractionStatistic' => $agentInteractionStatistic !== []
            ? $agentInteractionStatistic
            : null,
        'alternateName' => $info['usernameLabel'],
        'description' => $bio !== '' ? $bio : null,
        'homeLocation' => $location !== ''
            ? [
                '@type' => 'Place',
                'name' => $location
            ]
            : null,
        'identifier' => $accountAddress !== '' ? $accountAddress : null,
        'image' => buildPersonImageObject($personImage),
        'interactionStatistic' => $interactionStatistic !== []
            ? $interactionStatistic
            : null,
        'name' => $info['displayName'],
        'owns' => $ownsCollection,
        'sameAs' => $sameAs !== [] ? $sameAs : null,
        'url' => $canonicalUrl
    ], static fn($value) => $value !== null);

    $jsonLd = [
        '@context' => 'https://schema.org',
        '@graph' => [
            [
                '@id' => $siteUrl . '/#organization',
                '@type' => 'Organization',
                'logo' => [
                    '@type' => 'ImageObject',
                    'url' => HEY_LOGO_URL
                ],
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
            array_filter([
                '@id' => $canonicalUrl . '#profilepage',
                '@type' => 'ProfilePage',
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
                            'name' => $info['displayName'],
                            'position' => 2
                        ]
                    ]
                ],
                'dateCreated' => $createdAt,
                'dateModified' => $dateModified,
                'hasPart' => $ownedPostNodes !== [] ? $ownedPostNodes : null,
                'isPartOf' => ['@id' => $siteUrl . '/#website'],
                'potentialAction' => [
                    '@type' => 'FollowAction',
                    'target' => $canonicalUrl
                ],
                'mainEntity' => $mainEntity,
                'publisher' => ['@id' => $siteUrl . '/#organization'],
                'url' => $canonicalUrl
            ], static fn($value) => $value !== null)
        ]
    ];

    $localName = trim((string) ($account['username']['localName'] ?? ''));
    $twitterCard = $share['twitterCard'];
    $extraMeta = $localName !== ''
        ? [['property' => 'profile:username', 'content' => $localName]]
        : [];
    foreach (buildProfileShareImageMeta($share, $title) as $cardMeta) {
        $extraMeta[] = $cardMeta;
    }
    foreach (buildTwitterLabelMeta(array_values(array_filter([
        is_numeric($followers)
            ? ['label' => 'Followers', 'value' => (int) $followers]
            : null,
        is_numeric($posts)
            ? ['label' => 'Posts', 'value' => (int) $posts]
            : null,
        is_numeric($following)
            ? ['label' => 'Following', 'value' => (int) $following]
            : null
    ]))) as $labelMeta) {
        $extraMeta[] = $labelMeta;
    }

    $rssPath = $localName !== ''
        ? '/u/' . rawurlencode($localName) . '/rss'
        : '/account/' . $accountAddress . '/rss';
    $alternateLinks = [
        'application/json+oembed|' . buildOembedUrl($siteUrl, $canonicalUrl),
        'application/rss+xml|' . $siteUrl . $rssPath
    ];

    $bootstrapAttributes = [];
    foreach (($account['metadata']['attributes'] ?? []) as $attribute) {
        if (!is_array($attribute)) {
            continue;
        }

        $attributeKey = trim((string) ($attribute['key'] ?? ''));
        $attributeValue = trim((string) ($attribute['value'] ?? ''));
        if ($attributeKey === '' || $attributeValue === '') {
            continue;
        }

        $bootstrapAttributes[] = [
            'key' => $attributeKey,
            'value' => $attributeValue
        ];
    }

    $pageBootstrap = array_filter([
        'address' => $accountAddress,
        'attributes' => $bootstrapAttributes,
        'bio' => trim((string) ($account['metadata']['bio'] ?? '')),
        'coverPicture' => trim((string) ($account['metadata']['coverPicture'] ?? '')),
        'createdAt' => trim((string) ($account['createdAt'] ?? '')),
        'followers' => is_numeric($followers) ? (int) $followers : null,
        'following' => is_numeric($following) ? (int) $following : null,
        'name' => $info['displayName'],
        'owner' => trim((string) ($account['owner'] ?? '')),
        'picture' => trim((string) ($account['metadata']['picture'] ?? '')),
        'posts' => is_numeric($posts) ? (int) $posts : null,
        'username' => $localName !== '' ? $localName : $info['usernameLabel']
    ], static fn($value) => $value !== null && $value !== '' && $value !== []);
    // Without it the app reads the id from the chain and only then asks for the
    // post, with the whole list waiting. A hint: the chain still decides.
    $pinnedPostId = heySvPinnedPostId($accountAddress);

    if ($pinnedPostId !== null) {
        $pageBootstrap['pinnedPostId'] = $pinnedPostId;
    }

    // Kept even when empty: "none" lets the client skip the strip without
    // waiting for its own query.
    if (is_array($founderGroups)) {
        $pageBootstrap['founderGroups'] = $founderGroups;
    }

    $description = truncatePlainText($bio, POST_OG_DESCRIPTION_MAX);
    if ($description === '') {
        $description = buildProfileFallbackDescription(
            $title,
            is_numeric($followers) ? (int) $followers : null,
            $posts !== null && $quotesCount !== null ? $posts + $quotesCount : null,
            $feedItems ?? []
        );
    }

    $postListItems = '';
    foreach ($ownedPostNodes as $node) {
        $source = ($node['@type'] ?? '') === 'ShareAction' && is_array($node['object'] ?? null)
            ? $node['object']
            : $node;
        $postUrl = trim((string) ($source['url'] ?? ''));
        if ($postUrl === '') {
            continue;
        }

        $label = truncatePlainText((string) ($source['text'] ?? ''), 80);
        if ($label === '') {
            $label = 'Post';
        }

        $postListItems .= '<li><a href="'
            . escapeHtml($postUrl)
            . '">'
            . escapeHtml($label)
            . '</a></li>';
    }

    $bodySnippet = buildVisibleBreadcrumbNav([
        ['href' => $siteUrl, 'name' => 'Hey'],
        [
            'current' => true,
            'href' => $canonicalUrl,
            'name' => $info['displayName']
        ]
    ]) . buildProfileCrawlerBodySnippet([
        'bio' => $bio,
        'displayName' => $info['displayName'],
        'followers' => is_numeric($followers) ? (int) $followers : null,
        'following' => is_numeric($following) ? (int) $following : null,
        'homeUrl' => $siteUrl,
        'postListItemsHtml' => $postListItems,
        'posts' => is_numeric($posts) ? (int) $posts : null,
        'profileUrl' => $canonicalUrl,
        'usernameLabel' => $info['usernameLabel']
    ]) . ($coverUrl !== ''
        ? buildVisibleCoverImageSnippet(
            $coverUrl,
            $preloadImageSrcSet,
            $preloadImageSizes
        )
        : '');

    // All profile pages stay indexable (never emit noindex on profiles).
    $seoNoIndex = false;

    $html = buildOgHtml(
        $canonicalUrl,
        $title,
        $description,
        $image,
        'profile',
        $jsonLd,
        $seoNoIndex,
        $extraMeta,
        $preloadImage,
        $pageBootstrap,
        $preloadImageSrcSet,
        $preloadImageSizes,
        null,
        $bodySnippet,
        $twitterCard,
        [],
        $alternateLinks
    );

    // Visible to everyone, before and without JS (serverView.inc.php). It
    // replaces the phone-only boot preview, which drew the same head inside
    // the splash.
    $html = heyServerViewAttach($html, heyServerViewProfile([
        'avatarUrl' => heyBootPreviewAvatarUrl($account, 'tr:w-240,h-240,f-webp,q-80'),
        'bio' => $bio,
        'coverSrcSet' => (string) $preloadImageSrcSet,
        'coverUrl' => $coverUrl,
        'followers' => is_numeric($followers) ? (int) $followers : null,
        'following' => is_numeric($following) ? (int) $following : null,
        'handle' => $localName !== '' ? $localName : $info['usernameLabel'],
        'name' => $info['displayName'],
        'posts' => is_array($feedItems ?? null) ? $feedItems : [],
        'siteUrl' => $siteUrl
    ]));

    if (!$isAddressRequest) {
        writeOgHtmlCache($cacheKey, $html);
    }

    heyOgFinishHtmlFlight($cacheKey);
    sendOgResponse($html, 200, false, PROFILE_HTML_CACHE_CONTROL, '1', 'miss');
} catch (Throwable $error) {
    heyOgFinishHtmlFlight($cacheKey);
    sendOgGraphqlFailureResponse(
        $cacheKey,
        7200,
        $canonicalUrl,
        $siteUrl,
        $error,
        PROFILE_HTML_CACHE_CONTROL
    );
}
