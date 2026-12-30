<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/communityDirectory.inc.php';
require_once __DIR__ . '/stableOgCards.inc.php';

$siteUrl = resolveSiteUrl();
$canonicalUrl = $siteUrl . '/community';
$title = 'Communities on Hey';
$description =
    'Browse Hey communities for crypto, science, art, food, travel, music, and more. Join topic rooms and follow creators on Lens.';

$listElements = [];
$listHtml = '';
foreach (heyCommunityDirectory() as $index => $community) {
    $url = $siteUrl . heyGroupPath((string) $community['address']);
    $listElements[] = [
        '@type' => 'ListItem',
        'position' => $index + 1,
        'name' => $community['name'],
        'url' => $url,
        'description' => $community['description']
    ];
    $listHtml .= '<li><a href="'
        . escapeHtml($url)
        . '"><strong>'
        . escapeHtml($community['name'])
        . '</strong></a>: '
        . escapeHtml($community['description'])
        . '</li>';
}

$jsonLd = [
    '@context' => 'https://schema.org',
    '@graph' => [
        [
            '@id' => $siteUrl . '/#organization',
            '@type' => 'Organization',
            'name' => 'Hey',
            'url' => $siteUrl
        ],
        [
            '@type' => 'CollectionPage',
            'description' => $description,
            'isPartOf' => ['@id' => $siteUrl . '/#website'],
            'mainEntity' => [
                '@type' => 'ItemList',
                'itemListElement' => $listElements,
                'name' => 'Hey communities',
                'numberOfItems' => count($listElements)
            ],
            'name' => $title,
            'url' => $canonicalUrl
        ]
    ]
];

$bodySnippet = wrapHeyPrerenderArticle(
    '<h1>' . escapeHtml($title) . '</h1>'
    . '<p>' . escapeHtml($description) . '</p>'
    . '<nav aria-label="Communities"><ul>'
    . $listHtml
    . '</ul></nav>'
    . '<nav aria-label="Hey"><a href="' . escapeHtml($siteUrl) . '">Hey</a></nav>',
    'hey-pr--community'
);

$cardImage = heyStableOgCardUrl('community', $siteUrl);

sendOgResponse(
    buildOgHtml(
        $canonicalUrl,
        $title . ' • Hey',
        $description,
        $cardImage,
        'website',
        $jsonLd,
        false,
        heyOgCardImageMeta($cardImage, $title),
        null,
        null,
        null,
        null,
        null,
        $bodySnippet,
        'summary_large_image'
    )
);
