<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/postMetadataSelection.inc.php';
require_once __DIR__ . '/blockedPostApps.inc.php';

/** The languages a post's stored translations are looked up in for hreflang. */
const POST_HREFLANG_PROBE_LOCALES = ['tr', 'es', 'de', 'fr', 'ja', 'zh', 'id', 'ru', 'vi'];

$siteUrl = resolveSiteUrl();
$slug = trim((string) ($_GET['slug'] ?? ''));
$viewParam = (string) ($_GET['view'] ?? '');
$view = $viewParam === 'quotes' ? 'quotes' : ($viewParam === 'embed' ? 'embed' : 'post');
// Quotes and the embed player keep their own URLs. Both canonicalize to the
// post and are noindex, so the embed URL is not a second copy of the article.
$canonicalPath = "/posts/{$slug}";
$canonicalUrl = $siteUrl . $canonicalPath;

if ($slug === '') {
    sendOgErrorResponse($siteUrl, $siteUrl, 400);
}

$tl = heyOgRequestedTlLocale();
$cacheKey = buildOgCacheKey('post:v33:' . strtolower($slug) . ':' . $view . ($tl !== null ? ':' . $tl : ''));
$cachedHtml = readOgHtmlCache($cacheKey, HEY_OG_HTML_REVALIDATE_SECONDS);

$postCacheControl = 'public, max-age=120, s-maxage=900, stale-while-revalidate=86400';

if ($cachedHtml !== null) {
    sendOgResponse($cachedHtml, 200, false, $postCacheControl, '1', 'hit');
}

heyOgClaimHtmlRender($cacheKey, 7200, $canonicalUrl, $siteUrl, $postCacheControl);

// PHP constants cannot be interpolated inside heredocs, so bind to a variable.
$metadataSelection = OG_POST_METADATA_SELECTION;
$socialSelection = OG_POST_SOCIAL_SELECTION;
$rulesSelection = 'rules { required { type address } anyOf { type address } }';
$commentOnSelection = heyOgCommentOnSelection(10);
$warningSelection = OG_POST_CONTENT_WARNING_SELECTION;

$query = <<<GQL
query OgPost(\$request: PostRequest!) {
  post(request: \$request) {
    __typename
    ... on Post {
      id
      slug
      timestamp
      isDeleted
      app { address }
      author {
        address
        owner
        createdAt
        username { localName value }
        metadata { name picture }
      }
      feed {
        group {
          address
          metadata { name }
        }
      }
      metadata { {$metadataSelection} }
      {$socialSelection}
      stats { bookmarks comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
      {$rulesSelection}
      commentOn { {$commentOnSelection} }
      quoteOf {
        slug
        isDeleted
        metadata { {$warningSelection} }
        {$rulesSelection}
      }
      root { slug }
    }
    ... on Repost {
      id
      slug
      timestamp
      app { address }
      author {
        address
        owner
        createdAt
        username { localName value }
        metadata { name picture }
      }
      repostOf {
        id
        slug
        timestamp
        isDeleted
        app { address }
        author {
          address
          owner
          createdAt
          username { localName value }
          metadata { name picture }
        }
        feed {
          group {
            address
            metadata { name }
          }
        }
        metadata { {$metadataSelection} }
        {$socialSelection}
        stats { bookmarks comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
        {$rulesSelection}
        commentOn { {$commentOnSelection} }
        quoteOf {
          slug
          isDeleted
          metadata { {$warningSelection} }
          {$rulesSelection}
        }
        root { slug }
      }
    }
  }
}
GQL;

$authorStatsQuery = <<<'GQL'
query OgPostAuthorStats($request: AccountStatsRequest!) {
  accountStats(request: $request) {
    feedStats { posts comments reposts quotes }
    graphFollowStats { followers }
  }
}
GQL;

$commentsQuery = <<<GQL
query OgPostComments(\$request: PostReferencesRequest!) {
  postReferences(request: \$request) {
    items {
      __typename
      ... on Post {
        slug
        timestamp
        isDeleted
        author {
          address
          username { localName value }
          metadata { name }
        }
        metadata { {$metadataSelection} }
        {$rulesSelection}
        stats { bookmarks comments quotes reposts upvotes: reactions(request: { type: UPVOTE }) }
      }
    }
  }
}
GQL;

if ($view === 'post') {
    heySvPostStart($slug);
}

try {
    $data = graphqlFetch($query, ['request' => ['post' => $slug]]);
    $requestPost = is_array($data['post'] ?? null) ? $data['post'] : null;
    $isRepostDocument = ($requestPost['__typename'] ?? '') === 'Repost';
    $targetPost = resolveTargetPost($requestPost);

    if ($targetPost === null || !empty($targetPost['isDeleted'])) {
        heyOgFinishHtmlFlight($cacheKey);
        if (is_array($targetPost) && !empty($targetPost['isDeleted'])) {
            forgetOgHtmlCache($cacheKey);
        }
        sendOgErrorResponse(
            $canonicalUrl,
            $siteUrl,
            404,
            is_array($targetPost) && !empty($targetPost['isDeleted'])
        );
    }

    // A blocked Lens app (Gallery Publisher): a plain noindex 404 with no
    // image, title or JSON-LD, never cached, so a crawler gets nothing.
    if (heyPostIsFromBlockedApp($requestPost)) {
        heyOgFinishHtmlFlight($cacheKey);
        forgetOgHtmlCache($cacheKey);
        sendOgErrorResponse($canonicalUrl, $siteUrl, 404, true);
    }

    $author = is_array($targetPost['author'] ?? null) ? $targetPost['author'] : null;

    if (heySeoPostIsGone($targetPost, $author)) {
        heyOgFinishHtmlFlight($cacheKey);
        forgetOgHtmlCache($cacheKey);
        sendOgErrorResponse($canonicalUrl, $siteUrl, 410, true);
    }
    $username = resolveAccountUsername($author);
    $postData = resolvePostData($targetPost['metadata'] ?? null);
    $plainArticleTitle = markdownToPlainText((string) ($postData['title'] ?? ''));
    $plainContent = markdownToPlainText((string) ($postData['content'] ?? ''));

    $groupInfo = is_array($targetPost['feed']['group'] ?? null)
        ? $targetPost['feed']['group']
        : null;
    $groupAddress = trim((string) ($groupInfo['address'] ?? ''));
    $groupName = trim((string) ($groupInfo['metadata']['name'] ?? ''));
    $groupUrl = null;
    if (
        $groupAddress !== ''
        && preg_match('/^0x[a-fA-F0-9]{40}$/', $groupAddress) === 1
    ) {
        $groupUrl = $siteUrl . heyGroupPath((string) $groupAddress);
        if ($groupName === '') {
            $groupName = 'Group';
        }
    } else {
        $groupName = '';
    }

    $media = resolvePostOgMedia($targetPost, $author);
    $image = $media['image'];
    $mediaKind = $media['kind'];
    $videoUrl = $media['video'];
    $contentImage = $media['contentImage'];
    $visibleContentImage = is_string($media['visibleContentImage'] ?? null)
        && $media['visibleContentImage'] !== ''
        ? $media['visibleContentImage']
        : null;
    $schemaImage = is_string($contentImage) && $contentImage !== '' ? $contentImage : null;
    $hidesFromLoggedOut = postHidesFromLoggedOut($targetPost);
    if ($hidesFromLoggedOut) {
        $plainContent = '';
        $plainArticleTitle = '';
        $description = 'Post by ' . $username;
        $headline = $description;
        $text = null;
        $schemaImage = null;
        $contentImage = null;
        $hasImage = false;
        $hasVideo = false;
        $videoUrl = null;
        $mediaKind = 'text';
        $image = resolveAvatarUrl($author);
        $media['hasContentMedia'] = false;
        $media['imageTags'] = [];
        $media['contentImage'] = null;
        $media['video'] = null;
    }

    $authorInfo = resolveAccountInfo($author);
    $authorUrl = $siteUrl . $authorInfo['canonicalPath'];
    $timestamp = (string) ($targetPost['timestamp'] ?? '');
    $datePublished = null;
    if ($timestamp !== '') {
        try {
            $datePublished = (new DateTimeImmutable($timestamp))->format(DateTimeInterface::ATOM);
        } catch (Throwable) {
            $datePublished = $timestamp;
        }
    }
    $stats = is_array($targetPost['stats'] ?? null) ? $targetPost['stats'] : [];
    $commentCount = isset($stats['comments']) && is_numeric($stats['comments'])
        ? (int) $stats['comments']
        : null;
    if ($commentCount !== null && $commentCount <= 0) {
        $commentCount = null;
    }

    // The rest needs only the post itself, so it is all asked at once and
    // collected below, where each answer is used.
    $postId = trim((string) ($targetPost['id'] ?? ''));
    $authorAddress = trim((string) ($author['address'] ?? ''));
    $commentsVariables = [
        'request' => [
            'pageSize' => 'FIFTY',
            'referencedPost' => $postId,
            'referenceTypes' => ['COMMENT_ON'],
            'relevancyFilter' => 'RELEVANT',
            'visibilityFilter' => 'VISIBLE'
        ]
    ];
    $authorStatsVariables = ['request' => ['account' => $authorAddress]];
    $hreflangProbe = static fn (string $content): array => array_map(
        static fn (string $loc): array => ['content' => $content, 'id' => $loc, 'targetLocale' => $loc],
        POST_HREFLANG_PROBE_LOCALES
    );

    if ($view === 'post') {
        heySvPostContinue($slug);

        if (!$hidesFromLoggedOut && $postId !== '' && $commentCount !== null) {
            graphqlAhead($commentsQuery, $commentsVariables);
        }

        if (
            !$hidesFromLoggedOut && ($tl === null || $tl === 'en') && mb_strlen($plainContent) >= 20
            && heyCopyTextLocales($plainContent, POST_HREFLANG_PROBE_LOCALES) === null
        ) {
            heyOgFetchCachedTranslations($hreflangProbe($plainContent), null, true);
        }
    }

    if ($view !== 'embed' && $authorAddress !== '') {
        graphqlAhead($authorStatsQuery, $authorStatsVariables);
    }

    $description = truncatePlainText(
        $plainContent !== '' ? $plainContent : $plainArticleTitle,
        POST_OG_DESCRIPTION_MAX
    );
    if ($description === '') {
        $description = 'Post by ' . resolveAccountDisplayName($author);
    }

    if ($view === 'quotes') {
        $title = 'Quotes of ' . $username;
    } else {
        $metadataForTitle = is_array($targetPost['metadata'] ?? null) ? $targetPost['metadata'] : null;
        $titleText = $hidesFromLoggedOut || hasSensitiveContentWarning($metadataForTitle)
            ? ''
            : ($plainContent !== '' ? $plainContent : $plainArticleTitle);
        $titleGroupName = trim((string) ($targetPost['feed']['group']['metadata']['name'] ?? ''));
        $title = buildPostContentTitle($author, $titleText, $titleGroupName) ?? buildPostShareTitle($author);
    }

    $headline = truncatePlainText($plainContent !== '' ? $plainContent : $title, 110);
    $hasText = $plainContent !== '';

    if ($image === DEFAULT_OG_IMAGE) {
        $metadataForWarning = is_array($targetPost['metadata'] ?? null) ? $targetPost['metadata'] : null;
        $cardSafeCopy = $hidesFromLoggedOut || hasSensitiveContentWarning($metadataForWarning);
        $cardAuthor = resolveAccountDisplayName($author);
        $image = heyOgCardUrl([
            'title' => $cardSafeCopy ? 'Post by ' . $cardAuthor : $headline,
            'description' => $cardSafeCopy ? 'Open this post on Hey to read it.' : $description,
            'kicker' => $view === 'quotes' ? 'Quotes' : ($view === 'embed' ? 'Post' : 'Post on Hey'),
            'subtitle' => $username !== '' ? $cardAuthor . ' (@' . $username . ')' : $cardAuthor,
            'fallbackTitle' => $username !== '' ? 'Post by @' . $username : 'Post on Hey',
            'fallbackDescription' => $view === 'quotes'
                ? 'Quotes of this post on Hey.'
                : 'Read this post on Hey.',
            'fallbackSubtitle' => $username !== '' ? '@' . $username . ' · hey.xyz' : 'hey.xyz'
        ], $siteUrl);
    }
    $hasImage = is_string($schemaImage) && $schemaImage !== '';
    $hasVideo = $mediaKind === 'video' && is_string($videoUrl) && $videoUrl !== '';
    $text = ($hasText || (!$hasImage && !$hasVideo))
        ? ($plainContent !== '' ? $plainContent : $headline)
        : ($plainContent !== '' ? $plainContent : null);

    $authorImage = resolveAvatarUrl($author);
    if ($authorImage === DEFAULT_AVATAR) {
        $authorImage = null;
    }

    $postSlug = trim((string) ($targetPost['slug'] ?? $slug));
    $postUrl = $siteUrl . '/posts/' . ($postSlug !== '' ? $postSlug : $slug);
    if ($postSlug !== '') {
        $canonicalPath = '/posts/' . $postSlug;
        $canonicalUrl = $siteUrl . $canonicalPath;
    }
    $embedUrl = $hasVideo && is_string($videoUrl) && $videoUrl !== ''
        ? buildPostVideoEmbedUrl($siteUrl, $postSlug !== '' ? $postSlug : $slug)
        : '';
    $videoObject = null;
    if ($hasVideo && is_string($videoUrl) && $videoUrl !== '') {
        $durationSeconds = isset($media['durationSeconds']) && is_numeric($media['durationSeconds'])
            ? (float) $media['durationSeconds']
            : null;
        $videoObject = buildVideoObject(
            $videoUrl,
            $headline,
            is_string($text) ? $text : null,
            is_string($schemaImage) && $schemaImage !== '' ? $schemaImage : $image,
            $datePublished,
            $durationSeconds,
            $embedUrl !== '' ? $embedUrl : null,
            $postUrl . '#video',
            isset($media['videoWidth']) && is_int($media['videoWidth']) ? $media['videoWidth'] : null,
            isset($media['videoHeight']) && is_int($media['videoHeight']) ? $media['videoHeight'] : null
        );
    }

    $quoteRecord = is_array($targetPost['quoteOf'] ?? null) ? $targetPost['quoteOf'] : null;
    $quoteHidden = is_array($quoteRecord) && postIsSeoExcluded($quoteRecord);
    $quoteSlug = $quoteHidden ? '' : trim((string) ($quoteRecord['slug'] ?? ''));
    $commentSlug = trim((string) ($targetPost['commentOn']['slug'] ?? ''));
    $rootSlug = trim((string) ($targetPost['root']['slug'] ?? ''));
    $isQuote = $quoteSlug !== '';
    $isComment = !$isQuote && $commentSlug !== '';
    $parentSlug = $isQuote ? $quoteSlug : ($isComment ? $commentSlug : '');
    $parentUrl = $parentSlug !== '' ? $siteUrl . '/posts/' . $parentSlug : null;
    // Use WebPage, not SocialMediaPosting: Google requires author +
    // datePublished on every SocialMediaPosting entity in the graph.
    $parentNode = $parentUrl !== null
        ? [
            '@id' => $parentUrl . '#post',
            '@type' => 'WebPage',
            'url' => $parentUrl
        ]
        : null;
    $parentItem = $isComment
        ? buildCommentParentItemChain(
            is_array($targetPost['commentOn'] ?? null) ? $targetPost['commentOn'] : null,
            $siteUrl
        )
        : null;
    $sharingLink = trim((string) ($targetPost['metadata']['sharingLink'] ?? ''));
    $linkShare = !$isQuote && preg_match('#^https?://#i', $sharingLink) === 1
        ? ['@type' => 'WebPage', 'url' => $sharingLink]
        : null;

    $rootUrl = $rootSlug !== '' && $rootSlug !== $postSlug
        ? $siteUrl . '/posts/' . $rootSlug
        : ($isComment && $parentUrl !== null ? $parentUrl : null);
    $authorDisplayName = resolveAccountDisplayName($author);
    $primaryTagForSchema = is_array($media['imageTags'][0] ?? null) ? $media['imageTags'][0] : null;
    $contentImageObject = is_string($schemaImage) && $schemaImage !== ''
        ? buildAttributedImageObject($schemaImage, [
            'caption' => trim((string) ($primaryTagForSchema['alt'] ?? '')) !== ''
                ? trim((string) $primaryTagForSchema['alt'])
                : $headline,
            'height' => isset($primaryTagForSchema['height']) && is_int($primaryTagForSchema['height'])
                ? $primaryTagForSchema['height']
                : null,
            'name' => $authorDisplayName,
            'personId' => $authorUrl . '#person',
            'url' => $authorUrl,
            'username' => $username,
            'width' => isset($primaryTagForSchema['width']) && is_int($primaryTagForSchema['width'])
                ? $primaryTagForSchema['width']
                : null
        ])
        : null;
    $imageCreditText = buildImageCreditText($authorDisplayName, $username);

    if ($view === 'embed') {
        $watchVideoSnippet = $hasVideo && is_string($videoUrl) && $videoUrl !== ''
            ? buildWatchPageVideoSnippet(
                $videoUrl,
                is_string($schemaImage)
                    ? contentImageUrl($schemaImage, TRANSFORM_VISIBLE_CONTENT_MOBILE)
                    : null,
                $headline,
                $imageCreditText
            )
            : '';
        // The hidden crawler copy uses the same thumbnail as the LCP preload
        // (cache hit). The raw blob URL downloaded the full original a second
        // time: an eager <img> inside display:none still fetches.
        $contentImageSnippet = $hasImage && !$hasVideo && is_string($schemaImage)
            ? buildVisibleContentImageSnippet($visibleContentImage ?? $schemaImage, $imageCreditText)
            : '';
        $html = buildOgHtml(
            $canonicalUrl,
            $title,
            $description !== '' ? $description : $headline,
            $image,
            'website',
            null,
            true,
            $hasVideo && is_string($videoUrl)
                ? [
                    ['property' => 'og:video', 'content' => $videoUrl],
                    ['property' => 'og:video:secure_url', 'content' => $videoUrl],
                    ['property' => 'og:video:type', 'content' => 'video/mp4']
                ]
                : [],
            null,
            null,
            null,
            null,
            '__HEY_POST_BOOTSTRAP__',
            $watchVideoSnippet . $contentImageSnippet,
            'summary'
        );
        writeOgHtmlCache($cacheKey, $html);
        heyOgFinishHtmlFlight($cacheKey);
        sendOgResponse($html, 200, false, $postCacheControl, '1', 'miss');
    }

    $effectiveModified = $datePublished;
    $activeTl = null;
    $hreflangLocales = [];
    $probePostHreflangLocales = static function (string $content) use ($hreflangProbe): array {
        $stored = heyCopyTextLocales($content, POST_HREFLANG_PROBE_LOCALES);

        if ($stored !== null) {
            return $stored;
        }

        $probeMap = heyOgFetchCachedTranslations($hreflangProbe($content));
        $found = [];
        foreach (POST_HREFLANG_PROBE_LOCALES as $loc) {
            $trVal = trim((string) ($probeMap[$loc] ?? ''));
            if ($trVal !== '' && strcasecmp($trVal, trim($content)) !== 0) {
                $found[] = $loc;
            }
        }
        return $found;
    };

    if ($view === 'quotes') {
        if (!$hidesFromLoggedOut && mb_strlen($plainContent) >= 20) {
            $hreflangLocales = $probePostHreflangLocales($plainContent);
        }
        $collectionName = 'Quotes of ' . $username;
        $jsonLd = [
            '@context' => 'https://schema.org',
            '@graph' => [
                array_filter([
                    '@id' => $postUrl . '#post',
                    '@type' => 'SocialMediaPosting',
                    'author' => array_filter([
                        '@id' => $authorUrl . '#person',
                        '@type' => 'Person',
                        'alternateName' => $username,
                        'name' => $authorDisplayName,
                        'url' => $authorUrl
                    ], static fn($value) => $value !== null && $value !== ''),
                    'commentCount' => $commentCount,
                    'dateModified' => $effectiveModified,
                    'datePublished' => $datePublished,
                    'headline' => $headline,
                    'image' => $contentImageObject,
                    'text' => $text,
                    'url' => $postUrl
                ], static fn($value) => $value !== null),
                array_filter([
                    '@id' => $canonicalUrl,
                    '@type' => 'CollectionPage',
                    'about' => ['@id' => $postUrl . '#post'],
                    'isPartOf' => ['@id' => $siteUrl . '/#website'],
                    'mainEntity' => array_filter([
                        '@type' => 'ItemList',
                        'itemListOrder' => 'https://schema.org/ItemListOrderDescending',
                        'name' => $collectionName,
                        'numberOfItems' => isset($stats['quotes']) ? (int) $stats['quotes'] : null
                    ], static fn($value) => $value !== null),
                    'name' => $collectionName,
                    'url' => $canonicalUrl
                ], static fn($value) => $value !== null),
                [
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
                            'item' => $authorUrl,
                            'name' => resolveAccountDisplayName($author),
                            'position' => 2
                        ],
                        [
                            '@type' => 'ListItem',
                            'item' => $postUrl,
                            'name' => truncatePlainText($plainContent !== '' ? $plainContent : $title, 60),
                            'position' => 3
                        ],
                        [
                            '@type' => 'ListItem',
                            'item' => $canonicalUrl,
                            'name' => 'Quotes',
                            'position' => 4
                        ]
                    ]
                ]
            ]
        ];
    } else {
        $groupNode = null;
        $isPartOfParts = [['@id' => $siteUrl . '/#website']];
        if ($groupUrl !== null && $groupName !== '') {
            $groupNode = [
                '@id' => $groupUrl . '#group',
                '@type' => 'Organization',
                'name' => $groupName,
                'url' => $groupUrl
            ];
            $isPartOfParts[] = ['@id' => $groupUrl . '#page'];
        }
        if ($rootUrl !== null) {
            $isPartOfParts[] = $rootUrl;
        }
        $isPartOf = count($isPartOfParts) === 1 ? $isPartOfParts[0] : $isPartOfParts;

        $commentNodes = [];
        $latestCommentDate = null;
        $noteCommentDate = static function (?string $iso) use (&$latestCommentDate): void {
            if ($iso === null || $iso === '') {
                return;
            }
            $ts = strtotime($iso);
            if ($ts === false) {
                return;
            }
            if ($latestCommentDate === null || $ts > (int) strtotime($latestCommentDate)) {
                $latestCommentDate = $iso;
            }
        };
        // The same comments, as readable HTML for the crawler copy: structured
        // data Google cannot also find on the page is ignored, and the replies
        // are the part of a social page no other site has.
        $crawlerComments = [];
        if (
            !$hidesFromLoggedOut
            && $postId !== ''
            && $commentCount !== null
            && $commentCount > 0
        ) {
            try {
                $commentsData = graphqlFetch($commentsQuery, $commentsVariables);
                $commentItems = is_array($commentsData['postReferences']['items'] ?? null)
                    ? $commentsData['postReferences']['items']
                    : [];
                // Sort comments by engagement (upvotes + replies) so the best
                // answers surface first in JSON-LD and crawler HTML (Reddit style).
                usort(
                    $commentItems,
                    static function (mixed $a, mixed $b): int {
                        $sa = is_array($a) && is_array($a['stats'] ?? null) ? $a['stats'] : [];
                        $sb = is_array($b) && is_array($b['stats'] ?? null) ? $b['stats'] : [];
                        $scoreA = ((int) ($sa['upvotes'] ?? 0)) * 2 + ((int) ($sa['comments'] ?? 0)) * 3;
                        $scoreB = ((int) ($sb['upvotes'] ?? 0)) * 2 + ((int) ($sb['comments'] ?? 0)) * 3;
                        return $scoreB <=> $scoreA;
                    }
                );
                $nestedReplyTargets = [];
                foreach ($commentItems as $commentItem) {
                    if (count($commentNodes) >= MAX_JSONLD_COMMENTS) {
                        break;
                    }
                    if (!is_array($commentItem) || postIsSeoExcluded($commentItem)) {
                        continue;
                    }
                    $commentSlug = trim((string) ($commentItem['slug'] ?? ''));
                    $commentAuthor = is_array($commentItem['author'] ?? null)
                        ? $commentItem['author']
                        : null;
                    $commentData = resolvePostData($commentItem['metadata'] ?? null);
                    $commentText = markdownToPlainText((string) (
                        ($commentData['content'] ?? '') !== ''
                            ? $commentData['content']
                            : ($commentData['title'] ?? '')
                    ));
                    $commentPublished = null;
                    $commentTimestamp = trim((string) ($commentItem['timestamp'] ?? ''));
                    if ($commentTimestamp !== '') {
                        try {
                            $commentPublished = (new DateTimeImmutable($commentTimestamp))
                                ->format(DateTimeInterface::ATOM);
                        } catch (Throwable) {
                            $commentPublished = $commentTimestamp;
                        }
                    }
                    if ($commentSlug === '' || $commentPublished === null || $commentText === '') {
                        continue;
                    }
                    $commentUrl = $siteUrl . '/posts/' . $commentSlug;
                    $commentAuthorInfo = resolveAccountInfo($commentAuthor);
                    $commentAuthorUrl = $siteUrl . $commentAuthorInfo['canonicalPath'];
                    $commentStats = is_array($commentItem['stats'] ?? null)
                        ? $commentItem['stats']
                        : [];
                    $commentInteractionStatistic = buildSocialPostInteractionStatistic($commentStats);
                    $commentReplyCount = isset($commentStats['comments']) && is_numeric($commentStats['comments'])
                        ? (int) $commentStats['comments']
                        : null;
                    if ($commentReplyCount !== null && $commentReplyCount <= 0) {
                        $commentReplyCount = null;
                    }
                    $crawlerComments[] = [
                        'authorLabel' => $commentAuthorInfo['usernameLabel'],
                        'authorName' => $commentAuthorInfo['displayName'],
                        'authorUrl' => $commentAuthorUrl,
                        'datePublished' => $commentPublished,
                        'text' => $commentText,
                        'url' => $commentUrl
                    ];
                    $noteCommentDate($commentPublished);
                    $nodeIndex = count($commentNodes);
                    $commentNodes[] = array_filter([
                        '@id' => $commentUrl . '#post',
                        '@type' => 'Comment',
                        'author' => array_filter([
                            '@id' => $commentAuthorUrl . '#person',
                            '@type' => 'Person',
                            'alternateName' => $commentAuthorInfo['usernameLabel'],
                            'name' => $commentAuthorInfo['displayName'],
                            'url' => $commentAuthorUrl
                        ], static fn($value) => $value !== null && $value !== ''),
                        'commentCount' => $commentReplyCount,
                        'dateCreated' => $commentPublished,
                        'dateModified' => $commentPublished,
                        'datePublished' => $commentPublished,
                        'interactionStatistic' => $commentInteractionStatistic !== []
                            ? $commentInteractionStatistic
                            : null,
                        'text' => $commentText,
                        'url' => $commentUrl
                    ], static fn($value) => $value !== null && $value !== '');
                    $commentId = trim((string) ($commentItem['id'] ?? ''));
                    if ($commentReplyCount !== null && $commentId !== '' && count($nestedReplyTargets) < 3) {
                        $nestedReplyTargets[] = ['id' => $commentId, 'index' => $nodeIndex];
                    }
                }
                // Fetch 1-level nested replies for the top 3 active comments in parallel.
                if ($nestedReplyTargets !== []) {
                    $nestedReqs = array_map(
                        static fn (array $target): array => [
                            'query' => $commentsQuery,
                            'variables' => [
                                'request' => [
                                    'pageSize' => 'TEN',
                                    'referencedPost' => $target['id'],
                                    'referenceTypes' => ['COMMENT_ON'],
                                    'relevancyFilter' => 'RELEVANT',
                                    'visibilityFilter' => 'VISIBLE'
                                ]
                            ]
                        ],
                        $nestedReplyTargets
                    );
                    $nestedResults = graphqlFetchAllSettled($nestedReqs);
                    foreach ($nestedReplyTargets as $reqIdx => $target) {
                        $subItems = is_array($nestedResults[$reqIdx]['postReferences']['items'] ?? null)
                            ? $nestedResults[$reqIdx]['postReferences']['items']
                            : [];
                        $subNodes = [];
                        foreach (array_slice($subItems, 0, 3) as $subItem) {
                            if (!is_array($subItem) || postIsSeoExcluded($subItem)) {
                                continue;
                            }
                            $subSlug = trim((string) ($subItem['slug'] ?? ''));
                            $subData = resolvePostData($subItem['metadata'] ?? null);
                            $subText = markdownToPlainText((string) (
                                ($subData['content'] ?? '') !== '' ? $subData['content'] : ($subData['title'] ?? '')
                            ));
                            $subTs = trim((string) ($subItem['timestamp'] ?? ''));
                            if ($subSlug === '' || $subText === '' || $subTs === '') {
                                continue;
                            }
                            try {
                                $subPublished = (new DateTimeImmutable($subTs))->format(DateTimeInterface::ATOM);
                            } catch (Throwable) {
                                $subPublished = $subTs;
                            }
                            $subAuthorInfo = resolveAccountInfo(is_array($subItem['author'] ?? null) ? $subItem['author'] : null);
                            $subAuthorUrl = $siteUrl . $subAuthorInfo['canonicalPath'];
                            $subUrl = $siteUrl . '/posts/' . $subSlug;
                            $noteCommentDate($subPublished);
                            $subStats = is_array($subItem['stats'] ?? null) ? $subItem['stats'] : [];
                            $subInteractions = buildSocialPostInteractionStatistic($subStats);
                            $subNodes[] = array_filter([
                                '@id' => $subUrl . '#post',
                                '@type' => 'Comment',
                                'author' => array_filter([
                                    '@id' => $subAuthorUrl . '#person',
                                    '@type' => 'Person',
                                    'alternateName' => $subAuthorInfo['usernameLabel'],
                                    'name' => $subAuthorInfo['displayName'],
                                    'url' => $subAuthorUrl
                                ], static fn($value) => $value !== null && $value !== ''),
                                'datePublished' => $subPublished,
                                'interactionStatistic' => $subInteractions !== [] ? $subInteractions : null,
                                'text' => $subText,
                                'url' => $subUrl
                            ], static fn($value) => $value !== null && $value !== '');
                        }
                        if ($subNodes !== []) {
                            $commentNodes[$target['index']]['comment'] = $subNodes;
                        }
                    }
                }
            } catch (Throwable) {
                $commentNodes = [];
        $latestCommentDate = null;
        $noteCommentDate = static function (?string $iso) use (&$latestCommentDate): void {
            if ($iso === null || $iso === '') {
                return;
            }
            $ts = strtotime($iso);
            if ($ts === false) {
                return;
            }
            if ($latestCommentDate === null || $ts > (int) strtotime($latestCommentDate)) {
                $latestCommentDate = $iso;
            }
        };
            }
        }

        $isSubstantiveDiscussion = !$isComment
            && (
                $groupNode !== null
                || ($commentCount !== null && $commentCount > 0)
                || mb_strlen($plainContent) >= SEO_MIN_SUBSTANTIVE_CHARS
            );
        $postTypes = $isComment
            ? ['Comment', 'SocialMediaPosting']
            : ($isSubstantiveDiscussion
                ? ['DiscussionForumPosting', 'SocialMediaPosting']
                : 'SocialMediaPosting');

        $interactionStatistic = buildSocialPostInteractionStatistic($stats);

        // Reddit-style freshness signal: active discussions carry the latest
        // comment's timestamp as dateModified so Google sees living threads.
        if (
            $latestCommentDate !== null
            && ($effectiveModified === null || (int) strtotime($latestCommentDate) > (int) strtotime($effectiveModified))
        ) {
            $effectiveModified = $latestCommentDate;
        }

        // The stored translations asked for above take the longest to answer; the
        // visible page is drawn in the meantime.
        if ($view === 'post') {
            heySvPostDraw($slug);
        }

        // Reddit-style ?tl={locale} + hreflang using strictly cached translations
        // (cacheOnly: true — zero extra translation cost, never indexes untranslated copies).
        if ($view === 'post' && !$hidesFromLoggedOut && mb_strlen($plainContent) >= 20) {
            if ($tl !== null && $tl !== 'en') {
                $trItems = [['content' => $plainContent, 'id' => 'body', 'targetLocale' => $tl]];
                foreach (array_slice($commentNodes, 0, 10) as $cIdx => $cNode) {
                    $cText = trim((string) ($cNode['text'] ?? ''));
                    if ($cText !== '') {
                        $trItems[] = ['content' => $cText, 'id' => 'c' . $cIdx, 'targetLocale' => $tl];
                    }
                }
                $trMap = heyOgFetchCachedTranslations($trItems);
                $translatedBody = trim((string) ($trMap['body'] ?? ''));
                if ($translatedBody !== '' && strcasecmp($translatedBody, trim($plainContent)) !== 0) {
                    $activeTl = $tl;
                    $canonicalUrl = $postUrl . '?tl=' . $tl;
                    $plainContent = $translatedBody;
                    $description = truncatePlainText($translatedBody, POST_OG_DESCRIPTION_MAX);
                    $title = buildPostContentTitle($author, $translatedBody, $groupName) ?? $title;
                    $headline = truncatePlainText($translatedBody, 110);
                    $text = $translatedBody;
                    foreach ($commentNodes as $cIdx => $cNode) {
                        $trComment = trim((string) ($trMap['c' . $cIdx] ?? ''));
                        if ($trComment !== '') {
                            $commentNodes[$cIdx]['text'] = $trComment;
                            if (isset($crawlerComments[$cIdx])) {
                                $crawlerComments[$cIdx]['text'] = $trComment;
                            }
                        }
                    }
                    $hreflangLocales = [$tl];
                }
            } elseif ($tl === null || $tl === 'en') {
                $hreflangLocales = $probePostHreflangLocales($plainContent);
            }
        }

        $primaryEntity = withPostSeoEntities(array_filter([
            '@id' => $postUrl . '#post',
            '@type' => $postTypes,
            'author' => array_filter([
                '@id' => $authorUrl . '#person',
                '@type' => 'Person',
                'alternateName' => $username,
                'identifier' => trim((string) ($author['address'] ?? '')),
                'image' => $authorImage,
                'name' => $authorDisplayName,
                'url' => $authorUrl
            ], static fn($value) => $value !== null && $value !== ''),
            'comment' => $commentNodes !== [] ? $commentNodes : null,
            'commentCount' => $commentCount,
            'dateCreated' => $datePublished,
            'dateModified' => $effectiveModified,
            'datePublished' => $datePublished,
            'headline' => $headline,
            'image' => $contentImageObject,
            'inLanguage' => $activeTl,
            'interactionStatistic' => $interactionStatistic !== [] ? $interactionStatistic : null,
            'isBasedOn' => $isQuote ? ($parentNode['url'] ?? null) : null,
            'isPartOf' => $isPartOf,
            'parentItem' => $parentItem,
            'potentialAction' => buildSocialPostPotentialActions(
                $postUrl,
                postHasPollAction($targetPost)
            ),
            'sharedContent' => $isQuote ? $parentNode : $linkShare,
            'text' => $text,
            'url' => $postUrl,
            'video' => $videoObject
        ], static fn($value) => $value !== null), $targetPost, (string) ($postData['content'] ?? ''), $siteUrl);

        $repostShareAction = null;
        if ($isRepostDocument && is_array($requestPost)) {
            $repostId = trim((string) ($requestPost['id'] ?? ''));
            $repostTimestamp = trim((string) ($requestPost['timestamp'] ?? ''));
            $repostStartTime = null;
            if ($repostTimestamp !== '') {
                try {
                    $repostStartTime = (new DateTimeImmutable($repostTimestamp))
                        ->format(DateTimeInterface::ATOM);
                } catch (Throwable) {
                    $repostStartTime = $repostTimestamp;
                }
            }
            $reposter = is_array($requestPost['author'] ?? null)
                ? $requestPost['author']
                : null;
            $reposterInfo = resolveAccountInfo($reposter);
            $reposterUrl = $siteUrl . $reposterInfo['canonicalPath'];
            if ($repostId !== '' && $repostStartTime !== null) {
                $repostShareAction = array_filter([
                    '@id' => $postUrl . '#repost-' . $repostId,
                    '@type' => 'ShareAction',
                    'agent' => array_filter([
                        '@id' => $reposterUrl . '#person',
                        '@type' => 'Person',
                        'alternateName' => $reposterInfo['usernameLabel'],
                        'identifier' => trim((string) (is_array($reposter) ? ($reposter['address'] ?? '') : '')),
                        'name' => $reposterInfo['displayName'],
                        'url' => $reposterUrl
                    ], static fn($value) => $value !== null && $value !== ''),
                    'name' => 'Repost',
                    'object' => ['@id' => $postUrl . '#post'],
                    'startTime' => $repostStartTime
                ], static fn($value) => $value !== null && $value !== '');
            }
        }

        $breadcrumbItems = [
            [
                '@type' => 'ListItem',
                'item' => $siteUrl,
                'name' => 'Hey',
                'position' => 1
            ]
        ];
        $position = 2;
        if ($groupNode !== null) {
            $breadcrumbItems[] = [
                '@type' => 'ListItem',
                'item' => $groupUrl,
                'name' => $groupName,
                'position' => $position
            ];
            $position++;
        } else {
            $breadcrumbItems[] = [
                '@type' => 'ListItem',
                'item' => $authorUrl,
                'name' => resolveAccountDisplayName($author),
                'position' => $position
            ];
            $position++;
        }
        $breadcrumbItems[] = [
            '@type' => 'ListItem',
            'item' => $postUrl,
            'name' => truncatePlainText($plainContent !== '' ? $plainContent : $title, 60),
            'position' => $position
        ];

        $graph = [$primaryEntity];
        if ($repostShareAction !== null) {
            $graph[] = $repostShareAction;
        }
        if ($groupNode !== null) {
            $graph[] = $groupNode;
            $graph[] = [
                '@id' => $groupUrl . '#page',
                '@type' => 'CollectionPage',
                'about' => ['@id' => $groupUrl . '#group'],
                'name' => $groupName,
                'url' => $groupUrl
            ];
        }
        $breadcrumbId = breadcrumbListId($canonicalUrl);
        $graph[] = [
            '@id' => $breadcrumbId,
            '@type' => 'BreadcrumbList',
            'itemListElement' => $breadcrumbItems
        ];
        $webPage = array_filter([
            '@id' => $canonicalUrl,
            '@type' => 'WebPage',
            'breadcrumb' => ['@id' => $breadcrumbId],
            'dateModified' => $effectiveModified,
            'inLanguage' => $activeTl,
            'mainEntity' => ['@id' => $postUrl . '#post'],
            'url' => $canonicalUrl,
            'video' => $videoObject !== null
                ? ['@id' => $postUrl . '#video']
                : null
        ], static fn($value) => $value !== null);
        $graph[] = $webPage;

        $jsonLd = [
            '@context' => 'https://schema.org',
            '@graph' => $graph
        ];
    }

    if ($hidesFromLoggedOut) {
        $jsonLd = null;
    }

    $extraMeta = [
        ['property' => 'article:author', 'content' => $authorUrl],
        ['property' => 'article:published_time', 'content' => $datePublished ?? $timestamp]
    ];
    if ($effectiveModified !== null || $timestamp !== '') {
        $extraMeta[] = [
            'property' => 'article:modified_time',
            'content' => $effectiveModified ?? $timestamp
        ];
    }
    if ($username !== '') {
        $extraMeta[] = ['property' => 'profile:username', 'content' => $username];
    }
    if ($groupName !== '') {
        $extraMeta[] = ['property' => 'article:section', 'content' => $groupName];
    }
    foreach (resolvePostSeoKeywords($targetPost['metadata'] ?? null, (string) ($postData['content'] ?? '')) as $tag) {
        $extraMeta[] = ['property' => 'article:tag', 'content' => $tag];
    }
    if ($hidesFromLoggedOut) {
        $extraMeta = $username !== ''
            ? [['property' => 'profile:username', 'content' => $username]]
            : [];
    }

    $twitterLabels = buildTwitterLabelMeta(array_values(array_filter([
        $datePublished !== null
            ? ['label' => 'Posted At', 'value' => $datePublished]
            : null,
        isset($stats['upvotes'])
            ? ['label' => 'Likes', 'value' => (int) $stats['upvotes']]
            : null,
        isset($stats['comments'])
            ? ['label' => 'Replies', 'value' => (int) $stats['comments']]
            : null,
        isset($stats['reposts'])
            ? ['label' => 'Reposts', 'value' => (int) $stats['reposts']]
            : null
    ])));
    foreach ($twitterLabels as $labelMeta) {
        $extraMeta[] = $labelMeta;
    }

    if (is_string($videoUrl) && $videoUrl !== '') {
        $extraMeta[] = ['property' => 'og:video', 'content' => $videoUrl];
        $extraMeta[] = ['property' => 'og:video:secure_url', 'content' => $videoUrl];
        $extraMeta[] = ['property' => 'og:video:type', 'content' => 'video/mp4'];
        if ($embedUrl !== '') {
            $extraMeta[] = ['name' => 'twitter:player', 'content' => $embedUrl];
        }

        $videoWidth = $media['videoWidth'] ?? null;
        $videoHeight = $media['videoHeight'] ?? null;
        if (is_int($videoWidth) && is_int($videoHeight) && $videoWidth > 0 && $videoHeight > 0) {
            $extraMeta[] = ['property' => 'og:video:width', 'content' => (string) $videoWidth];
            $extraMeta[] = ['property' => 'og:video:height', 'content' => (string) $videoHeight];
            if ($embedUrl !== '') {
                $playerSize = heyOgFitPlayerDimensions($videoWidth, $videoHeight);
                $extraMeta[] = ['name' => 'twitter:player:width', 'content' => (string) $playerSize['width']];
                $extraMeta[] = ['name' => 'twitter:player:height', 'content' => (string) $playerSize['height']];
            }
        }
    }

    $twitterCard = resolveTwitterCard(
        $image,
        (bool) ($media['hasContentMedia'] ?? false)
    );
    foreach (heyOgCardImageMeta($image, $title) as $cardMeta) {
        $extraMeta[] = $cardMeta;
    }
    $imageTags = is_array($media['imageTags'] ?? null) ? $media['imageTags'] : [];
    $primaryImageTag = is_array($imageTags[0] ?? null) ? $imageTags[0] : null;
    // A contained share card already declared its own 1200×630 dimensions above;
    // repeating the raw media size here would describe the wrong file.
    if (
        is_array($primaryImageTag)
        && is_string($media['contentImage'] ?? null)
        && !($media['shareCard'] ?? false)
    ) {
        $primaryAlt = trim((string) ($primaryImageTag['alt'] ?? ''));
        if ($primaryAlt !== '') {
            $extraMeta[] = ['property' => 'og:image:alt', 'content' => $primaryAlt];
            $extraMeta[] = ['name' => 'twitter:image:alt', 'content' => heyOgTruncateAlt($primaryAlt)];
        }

        $primaryWidth = $primaryImageTag['width'] ?? null;
        $primaryHeight = $primaryImageTag['height'] ?? null;
        if (is_int($primaryWidth) && is_int($primaryHeight) && $primaryWidth > 0 && $primaryHeight > 0) {
            $extraMeta[] = ['property' => 'og:image:width', 'content' => (string) $primaryWidth];
            $extraMeta[] = ['property' => 'og:image:height', 'content' => (string) $primaryHeight];
        }
        $primaryMime = heyOgInferImageMime((string) ($primaryImageTag['url'] ?? $image));
        if ($primaryMime !== null) {
            $extraMeta[] = ['property' => 'og:image:type', 'content' => $primaryMime];
        }
    }
    $extraOgImages = [];
    foreach (array_slice($imageTags, 1) as $imageTag) {
        if (!is_array($imageTag)) {
            continue;
        }

        $extraUrl = trim((string) ($imageTag['url'] ?? ''));
        if ($extraUrl === '' || $extraUrl === $image) {
            continue;
        }

        $extraOgImages[] = $imageTag;
    }
    $alternateLinks = [
        'application/json+oembed|' . buildOembedUrl($siteUrl, $canonicalUrl)
    ];
    if ($hreflangLocales !== []) {
        $alternateLinks = array_merge($alternateLinks, heyOgHreflangLinks($postUrl, $hreflangLocales));
    }

    $preloadImage = $image !== DEFAULT_OG_IMAGE && !str_contains($image, '/og-card?') ? $image : null;
    $preloadImageSrcSet = null;
    $preloadImageSizes = null;
    $lcpRaw = null;
    $postDataForLcp = $hidesFromLoggedOut
        ? null
        : resolvePostData($targetPost['metadata'] ?? null);
    if (is_array($postDataForLcp)) {
        foreach ([$postDataForLcp['assetUri'] ?? null, $postDataForLcp['attachmentUri'] ?? null] as $candidate) {
            if (is_string($candidate) && $candidate !== '' && preg_match('/^https?:\/\//', $candidate) === 1) {
                $lcpRaw = $candidate;
                break;
            }
        }
    }
    if (is_string($lcpRaw) && $lcpRaw !== '') {
        // Match client resolvePostLcpImage / Attachments feed transforms.
        $lcpDesktop = isGifAttachmentUri($lcpRaw)
            ? heyGifDisplayUrl($lcpRaw)
            : contentImageUrl($lcpRaw, TRANSFORM_VISIBLE_CONTENT);
        $lcpMobile = isGifAttachmentUri($lcpRaw)
            ? heyGifDisplayUrl($lcpRaw)
            : contentImageUrl($lcpRaw, TRANSFORM_VISIBLE_CONTENT_MOBILE);
        $preloadImage = $lcpDesktop;
        $preloadImageSrcSet = $lcpMobile . ' 780w, ' . $lcpDesktop . ' 1000w';
        // Same slots as buildFeedLcpImageSizes: phones stay on the 780w file.
        $preloadImageSizes = '(max-width: 640px) 195px, 577px';
    } else {
        // Text-only: preload author avatar (matches Shimmer AVATAR_SMALL).
        $pictureRaw = trim((string) ($author['metadata']['picture'] ?? ''));
        $pictureSanitized = sanitizeDStorageUrl($pictureRaw);
        if (
            $pictureSanitized !== ''
            && $pictureSanitized !== DEFAULT_AVATAR
        ) {
            // contentImageUrl, not imageKit: Grove avatars paint from the
            // orbapi thumbnail, so preloading the raw blob downloaded twice.
            // Transform = TRANSFORMS.AVATAR_SMALL in src/data/constants.ts.
            $preloadImage = contentImageUrl(
                $pictureSanitized,
                'tr:w-100,h-100,f-webp,q-100'
            );
            $preloadImageSrcSet = null;
            $preloadImageSizes = null;
        }
    }

    // Longer bootstrap body so cold Shimmer can be the LCP text candidate.
    $pageBootstrap = array_filter([
        'authorName' => resolveAccountDisplayName($author),
        'authorPicture' => trim((string) ($author['metadata']['picture'] ?? '')),
        'authorUsername' => $username,
        'content' => $hidesFromLoggedOut ? null : truncatePlainText($plainContent, 360),
        'id' => is_string($targetPost['id'] ?? null) ? $targetPost['id'] : null,
        'image' => $hidesFromLoggedOut || !is_string($lcpRaw) ? null : $lcpRaw,
        'slug' => $postSlug,
        'kind' => $mediaKind
    ], static fn($value) => $value !== null && $value !== '');

    $crumbPageName = truncatePlainText($plainContent !== '' ? $plainContent : $title, 60);
    $visibleBreadcrumbItems = [
        ['href' => $siteUrl, 'name' => 'Hey']
    ];
    if ($groupUrl !== null && $groupName !== '') {
        $visibleBreadcrumbItems[] = ['href' => $groupUrl, 'name' => $groupName];
    } else {
        $visibleBreadcrumbItems[] = [
            'href' => $authorUrl,
            'name' => resolveAccountDisplayName($author)
        ];
    }
    $visibleBreadcrumbItems[] = [
        'current' => true,
        'href' => $canonicalUrl,
        'name' => $crumbPageName
    ];
    $breadcrumbSnippet = buildVisibleBreadcrumbNav($visibleBreadcrumbItems);

    if ($hidesFromLoggedOut) {
        $bodySnippet = '<p>' . escapeHtml($title) . '</p>';
    } elseif ($view === 'quotes') {
        $bodySnippet = $breadcrumbSnippet . buildQuotesCrawlerBodySnippet(
            $username,
            $postUrl,
            $authorUrl,
            $siteUrl
        );
    } else {
        $watchVideoSnippet = $hasVideo && is_string($videoUrl) && $videoUrl !== ''
            ? buildWatchPageVideoSnippet(
                $videoUrl,
                is_string($schemaImage)
                    ? contentImageUrl($schemaImage, TRANSFORM_VISIBLE_CONTENT_MOBILE)
                    : null,
                $headline,
                $imageCreditText
            )
            : '';
        // The hidden crawler copy uses the same thumbnail as the LCP preload
        // (cache hit). The raw blob URL downloaded the full original a second
        // time: an eager <img> inside display:none still fetches.
        $contentImageSnippet = $hasImage && !$hasVideo && is_string($schemaImage)
            ? buildVisibleContentImageSnippet($visibleContentImage ?? $schemaImage, $imageCreditText)
            : '';
        $bodySnippet = $breadcrumbSnippet . $watchVideoSnippet . $contentImageSnippet . buildPostCrawlerBodySnippet([
            'authorName' => resolveAccountDisplayName($author),
            'authorUrl' => $authorUrl,
            'canonicalUrl' => $canonicalUrl,
            'commentCount' => $commentCount,
            'comments' => $crawlerComments ?? [],
            'topics' => readPostMetadataTags($targetPost['metadata'] ?? null),
            'contentImage' => is_string($schemaImage) ? $schemaImage : null,
            'datePublished' => $datePublished,
            'groupName' => $groupName !== '' ? $groupName : null,
            'groupUrl' => $groupUrl,
            'headline' => $headline,
            'homeUrl' => $siteUrl,
            'plainContent' => $plainContent,
            'username' => $username
        ]);
    }

    $seoFollowers = null;
    $seoFeedActions = null;
    if ($authorAddress !== '') {
        try {
            $authorStats = graphqlFetch($authorStatsQuery, $authorStatsVariables);
            $feedStats = is_array($authorStats['accountStats']['feedStats'] ?? null)
                ? $authorStats['accountStats']['feedStats']
                : null;
            $graphFollowStats = is_array($authorStats['accountStats']['graphFollowStats'] ?? null)
                ? $authorStats['accountStats']['graphFollowStats']
                : null;
            if (is_array($feedStats)) {
                $seoFeedActions = heySeoFeedActionCount(
                    is_numeric($feedStats['posts'] ?? null) ? (int) $feedStats['posts'] : null,
                    is_numeric($feedStats['comments'] ?? null) ? (int) $feedStats['comments'] : null,
                    is_numeric($feedStats['reposts'] ?? null) ? (int) $feedStats['reposts'] : null,
                    is_numeric($feedStats['quotes'] ?? null) ? (int) $feedStats['quotes'] : null
                );
            }
            if (is_numeric($graphFollowStats['followers'] ?? null)) {
                $seoFollowers = (int) $graphFollowStats['followers'];
            }
        } catch (Throwable) {
            $seoFollowers = null;
            $seoFeedActions = null;
        }
    }
    // The post's author has at least this post, so only the bulk-handle rule
    // can add to the age and engagement checks here (no bio: null skips it).
    $seoNoIndex = heySeoShouldNoindexAccount(
        is_string($author['createdAt'] ?? null) ? (string) $author['createdAt'] : null,
        $seoFollowers,
        $seoFeedActions,
        null,
        null,
        is_string($author['username']['localName'] ?? null) ? (string) $author['username']['localName'] : null
    );
    // Short standalone comments without their own replies consolidate SEO
    // authority onto the parent discussion rather than indexing thin pages.
    $isThinShortComment = $isComment
        && mb_strlen($plainContent) < 80
        && ($commentCount === null || $commentCount === 0);
    $suppressIndex = $view === 'quotes'
        || $view === 'embed'
        || $hidesFromLoggedOut
        || $seoNoIndex
        || $isThinShortComment;

    $html = buildOgHtml(
        $canonicalUrl,
        $title,
        $description,
        $image,
        $suppressIndex ? 'website' : 'article',
        $suppressIndex ? null : $jsonLd,
        $suppressIndex,
        $extraMeta,
        $preloadImage,
        $pageBootstrap,
        $preloadImageSrcSet,
        $preloadImageSizes,
        '__HEY_POST_BOOTSTRAP__',
        $bodySnippet,
        $twitterCard,
        $extraOgImages,
        $view === 'quotes' ? [] : $alternateLinks
    );
    // The post and its first comments, visible to everyone before and
    // without JS (serverView.inc.php). Not on /quotes or embeds.
    if ($view !== 'quotes' && $view !== 'embed' && !$hidesFromLoggedOut) {
        $html = heyServerViewAttach($html, heyServerViewPost([
            'comments' => is_array($commentItems ?? null) ? $commentItems : [],
            'post' => $targetPost,
            'siteUrl' => $siteUrl
        ]));
    }
    writeOgHtmlCache($cacheKey, $html);
    heyOgFinishHtmlFlight($cacheKey);
    sendOgResponse($html, 200, false, $postCacheControl, '1', 'miss');
} catch (Throwable $error) {
    heyOgFinishHtmlFlight($cacheKey);
    sendOgGraphqlFailureResponse(
        $cacheKey,
        7200,
        $canonicalUrl,
        $siteUrl,
        $error,
        $postCacheControl
    );
}
