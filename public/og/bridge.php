<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/stableOgCards.inc.php';

$siteUrl = resolveSiteUrl();
$catalogPath = __DIR__ . '/bridgeNetworks.json';
$catalog = is_readable($catalogPath)
    ? json_decode((string) file_get_contents($catalogPath), true)
    : null;

if (!is_array($catalog) || !isset($catalog['index'], $catalog['networks']) || !is_array($catalog['networks'])) {
    // A missing or corrupt catalog artifact used to answer 500 on a public,
    // indexable page. Fail open to the browser shell like the other OG routes.
    error_log('bridge catalog unavailable: ' . $catalogPath);
    sendOgResponse(
        buildBrowserFailOpenOgHtml($siteUrl . '/bridge', $siteUrl),
        200,
        true,
        'no-cache, must-revalidate'
    );
}

$network = strtolower(trim((string) ($_GET['network'] ?? '')));
$meta = $catalog['index'];
$canonicalPath = '/bridge';
$heading = 'Swap and bridge';

if ($network !== '') {
    $match = null;

    foreach ($catalog['networks'] as $item) {
        if (is_array($item) && ($item['slug'] ?? '') === $network) {
            $match = $item;
            break;
        }
    }

    if ($match === null) {
        sendOgErrorResponse($siteUrl . '/bridge/' . rawurlencode($network), $siteUrl, 404, true);
    }

    $meta = $match;
    $canonicalPath = '/bridge/' . $network;
    $heading = (string) ($match['name'] ?? 'Swap and bridge');
}

$canonicalUrl = $siteUrl . $canonicalPath;
$title = (string) ($meta['title'] ?? DEFAULT_OG_TITLE);
$description = (string) ($meta['description'] ?? DEFAULT_DESCRIPTION);
$links = '';
$networkCount = 0;

foreach ($catalog['networks'] as $item) {
    if (!is_array($item)) {
        continue;
    }

    $networkCount++;
    $itemSlug = (string) ($item['slug'] ?? '');
    if ($network !== '' && $itemSlug === $network) {
        continue;
    }

    $href = $siteUrl . '/bridge/' . rawurlencode($itemSlug);
    $itemSymbol = trim((string) ($item['nativeSymbol'] ?? ''));
    $label = (string) ($item['name'] ?? $itemSlug) . ($itemSymbol !== '' ? ' (' . $itemSymbol . ')' : '');
    $links .= '<li><a href="' . escapeHtml($href) . '">' . escapeHtml($label) . '</a></li>';
}

$breadcrumbs = [
    ['href' => $siteUrl, 'name' => 'Hey'],
    $network === ''
        ? ['current' => true, 'href' => $siteUrl . '/bridge', 'name' => 'Bridge']
        : ['href' => $siteUrl . '/bridge', 'name' => 'Bridge']
];
if ($network !== '') {
    $breadcrumbs[] = ['current' => true, 'href' => $canonicalUrl, 'name' => $heading];
}

$detailsHtml = '';
if ($network !== '') {
    $chainId = isset($meta['chainId']) && is_numeric($meta['chainId']) ? (int) $meta['chainId'] : null;
    $nativeSymbol = trim((string) ($meta['nativeSymbol'] ?? ''));
    $isBase = $network === 'base';
    $rows = '<dt>Destination network</dt><dd>' . escapeHtml($heading) . '</dd>';
    if ($chainId !== null) {
        $rows .= '<dt>Chain ID</dt><dd>' . escapeHtml((string) $chainId) . '</dd>';
    }
    if ($nativeSymbol !== '') {
        $rows .= '<dt>Native gas token</dt><dd>' . escapeHtml($nativeSymbol) . '</dd>';
    }
    $rows .= '<dt>Source asset</dt><dd>' . escapeHtml($isBase ? 'ETH or USDC on Base (Chain ID 8453)' : 'ETH on Base (Chain ID 8453)') . '</dd>';
    $rows .= '<dt>Routing</dt><dd>Live quotes compared across supported bridge and swap aggregators on Hey.</dd>';
    $detailsHtml = '<section aria-label="Network details"><h2>' . escapeHtml($heading) . ' bridge details</h2><dl>' . $rows . '</dl></section>';
} else {
    $detailsHtml = '<section aria-label="Overview"><h2>Supported networks (' . $networkCount . ')</h2>'
        . '<p>Compare live bridge and swap routes from Base ETH to ' . $networkCount . ' EVM networks and Lens Chain without leaving Hey.</p></section>';
}

$relatedLinksHtml = '<nav aria-label="Related Hey pages"><ul>'
    . ($network !== '' ? '<li><a href="' . escapeHtml($siteUrl . '/bridge') . '">All bridge networks (' . $networkCount . ')</a></li>' : '')
    . '<li><a href="' . escapeHtml($siteUrl . '/stock') . '">Tokenized stocks &amp; ETFs on Base</a></li>'
    . '<li><a href="' . escapeHtml($siteUrl . '/community') . '">Hey communities</a></li>'
    . '</ul></nav>';

$body = buildVisibleBreadcrumbNav($breadcrumbs)
    . '<h1>' . escapeHtml($heading) . '</h1>'
    . '<p>' . escapeHtml($description) . '</p>'
    . $detailsHtml
    . $relatedLinksHtml
    . '<nav aria-label="' . ($network !== '' ? 'Other bridge networks' : 'Bridge networks') . '"><h2>'
    . ($network !== '' ? 'Other supported networks' : 'Choose a destination network')
    . '</h2><ul>' . $links . '</ul></nav>';

$breadcrumbItems = [
    ['@type' => 'ListItem', 'item' => $siteUrl, 'name' => 'Hey', 'position' => 1],
    ['@type' => 'ListItem', 'item' => $siteUrl . '/bridge', 'name' => 'Bridge', 'position' => 2]
];
if ($network !== '') {
    $breadcrumbItems[] = ['@type' => 'ListItem', 'item' => $canonicalUrl, 'name' => $heading, 'position' => 3];
}

$jsonLd = [
    '@context' => 'https://schema.org',
    '@graph' => [
        [
            '@type' => 'WebPage',
            'description' => $description,
            'isPartOf' => ['@id' => $siteUrl . '/#website'],
            'name' => $title,
            'url' => $canonicalUrl
        ],
        [
            '@type' => 'BreadcrumbList',
            'itemListElement' => $breadcrumbItems
        ]
    ]
];

$cardFallback = [
    'title' => (string) ($meta['name'] ?? $heading),
    'description' => $description,
    'kicker' => 'Bridge',
    'subtitle' => 'hey.xyz' . $canonicalPath
];
$cardFile = $network === '' ? null : heyBakedCardFile('bridge', $network);
$cardImage = $network === ''
    ? heyStableOgCardUrl('bridge', $siteUrl)
    : heyBakedCardUrl($cardFile ?? '', $siteUrl, $cardFallback);

sendOgResponse(buildOgHtml(
    $canonicalUrl,
    $title,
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
    wrapHeyPrerenderArticle($body, 'hey-pr--simple')
));
