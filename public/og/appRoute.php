<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/stableOgCards.inc.php';

/**
 * Guest-visible app routes that live entirely in React.
 *
 * They used to reach the browser through the SPA fallback, so every share card
 * and crawler read the shell defaults ("Hey - Decentralized Social Media" plus
 * the cover image). The shell is still what boots the app here; only the head
 * metadata and the hidden prerender body are server-rendered.
 */

$siteUrl = resolveSiteUrl();
$route = strtolower(trim((string) ($_GET['route'] ?? '')));

/**
 * @param array{
 *   title:string,
 *   description:string,
 *   canonicalPath:string,
 *   kicker:string,
 *   cardTitle:string,
 *   subtitle:string,
 *   noIndex?:bool,
 *   body?:list<string>
 * } $page
 */
function heyAppRouteResponse(string $siteUrl, array $page): void
{
    $canonicalUrl = $siteUrl . $page['canonicalPath'];
    $cardKey = $page['cardKey'] ?? null;
    $cardFile = $page['cardFile'] ?? null;
    $cardFallback = [
        'title' => $page['cardTitle'],
        'description' => $page['description'],
        'kicker' => $page['kicker'],
        'subtitle' => $page['subtitle']
    ];
    $cardImage = $page['cardImage'] ?? (is_string($cardKey) && $cardKey !== ''
        ? heyStableOgCardUrl($cardKey, $siteUrl)
        : heyBakedCardUrl(is_string($cardFile) ? $cardFile : '', $siteUrl, $cardFallback));

    $webPage = [
        '@type' => 'WebPage',
        'description' => $page['description'],
        'isPartOf' => ['@id' => $siteUrl . '/#website'],
        'name' => $page['title'],
        'url' => $canonicalUrl
    ];
    $extraJsonLd = $page['jsonLd'] ?? [];
    $jsonLd = $extraJsonLd === []
        ? ['@context' => 'https://schema.org'] + $webPage
        : [
            '@context' => 'https://schema.org',
            '@graph' => array_merge([['@id' => $canonicalUrl . '#webpage'] + $webPage], $extraJsonLd)
        ];

    $body = '<h1>' . escapeHtml($page['heading'] ?? $page['cardTitle']) . '</h1>'
        . '<p>' . escapeHtml($page['description']) . '</p>';

    foreach ($page['body'] ?? [] as $chunk) {
        $body .= $chunk;
    }

    $body .= '<nav aria-label="Hey"><a href="' . escapeHtml($siteUrl) . '">Hey</a>'
        . ' · <a href="' . escapeHtml($siteUrl . '/stock') . '">Stocks</a>'
        . ' · <a href="' . escapeHtml($siteUrl . '/bridge') . '">Bridge</a></nav>';

    $html = buildOgHtml(
        $canonicalUrl,
        $page['title'],
        $page['description'],
        $cardImage,
        'website',
        $jsonLd,
        (bool) ($page['noIndex'] ?? false),
        heyOgCardImageMeta($cardImage, $page['cardTitle']),
        null,
        $page['bootstrap'] ?? null,
        null,
        null,
        $page['bootstrapId'] ?? null,
        wrapHeyPrerenderArticle($body, 'hey-pr--simple')
    );

    if (is_string($page['bootSkeleton'] ?? null)) {
        $html = heyReplaceBootSplash($html, $page['bootSkeleton']);
    }

    sendOgResponse($html);
}

/**
 * Swaps the full-screen logo splash for a page-shaped skeleton. The stock
 * pages are lists and cards whose layout is known before any bundle loads, so
 * grey blocks in that layout read as "loading" sooner than a centred logo.
 * BootSplashRemover still fades `#_hey_boot` out exactly as before.
 */
function heyReplaceBootSplash(string $html, string $variant): string
{
    $rows = $variant === 'detail' ? 0 : 7;
    $block = static fn (string $style): string => '<span class="hey-bs-b" style="' . $style . '"></span>';
    $inner = '<div class="hey-bs">'
        . $block('height:28px;width:140px;margin:4px 0 20px')
        . ($variant === 'detail'
            ? $block('height:16px;width:180px')
                . $block('height:220px;width:100%;margin-top:16px;border-radius:16px')
                . $block('height:120px;width:100%;margin-top:16px;border-radius:16px')
            : $block('height:96px;width:100%;border-radius:16px;margin-bottom:20px')
                . $block('height:44px;width:100%;border-radius:999px;margin-bottom:12px'));
    for ($index = 0; $index < $rows; $index++) {
        $inner .= '<span class="hey-bs-r">' . $block('height:40px;width:40px;border-radius:10px;flex:none')
            . '<span style="flex:1;display:flex;flex-direction:column;gap:6px">'
            . $block('height:14px;width:55%') . $block('height:10px;width:25%') . '</span>'
            . $block('height:14px;width:64px;flex:none') . '</span>';
    }
    $inner .= '</div>';
    $style = '<style>'
        . '#_hey_boot{align-items:flex-start}'
        . '#_hey_boot .hey-bs{box-sizing:border-box;width:100%;max-width:600px;margin:0 auto;padding:72px 16px 0;display:flex;flex-direction:column}'
        . '#_hey_boot .hey-bs-b{display:block;border-radius:6px;background:rgba(127,127,140,.16)}'
        . '#_hey_boot .hey-bs-r{display:flex;align-items:center;gap:12px;padding:10px 0}'
        . '</style>';

    $next = preg_replace(
        '/(<div\s+id="_hey_boot"[^>]*>)\s*<img\b[^>]*>\s*(<\/div>)/i',
        '$1' . $style . $inner . '$2',
        $html,
        1
    );

    return is_string($next) ? $next : $html;
}

/**
 * Lens Wrapped share metadata. Every URL uses the one drawn card
 * (script/og/lens-wrapped-og.html): the stats are read in the browser, so a
 * crawler has none to draw. A shared /lens-wrapped/:username link names that
 * person in the title, which is what makes a friend's post worth a tap.
 *
 * @return array<string, mixed>
 */
function heyLensWrappedPage(string $siteUrl, string $rawUsername): array
{
    $year = date('Y');
    $username = strtolower(trim($rawUsername));
    $username = preg_match('/^[a-z0-9_-]{1,64}$/', $username) === 1 ? $username : '';
    $handle = '@' . $username;

    $title = $username === ''
        ? 'Lens Wrapped ' . $year . ': your year on Lens in one card • Hey'
        : $handle . '\'s ' . $year . ' on Lens, wrapped • Hey';
    $description = $username === ''
        ? 'Your ' . $year . ' on Lens in one card: posts, replies, likes, your longest streak, busiest day, top word, and the people who showed up for you most. Enter any Lens username, no sign-in needed.'
        : 'See ' . $handle . '\'s ' . $year . ' on Lens: posts, longest streak, busiest day, top word, best friend and top supporter. Then get yours on Hey in seconds.';

    return [
        'title' => $title,
        'description' => $description,
        'canonicalPath' => '/lens-wrapped' . ($username === '' ? '' : '/' . rawurlencode($username)),
        'kicker' => 'Lens Wrapped',
        'cardTitle' => 'Lens Wrapped ' . $year . ': your year on Lens in one card',
        'heading' => $username === '' ? 'Lens Wrapped ' . $year : $handle . '\'s Lens Wrapped ' . $year,
        'subtitle' => 'hey.xyz/lens-wrapped',
        'cardFile' => 'lens-wrapped.png',
        // One person's card is not a page search should rank on its own.
        'noIndex' => $username !== '',
        'body' => [
            '<p>Lens Wrapped reads every post, reply and like on Lens, from every app, and puts your year next to your all-time totals.</p>',
            '<p><a href="' . escapeHtml($siteUrl . '/lens-wrapped') . '">Get your Lens Wrapped</a></p>'
        ]
    ];
}

$section = strtolower(trim((string) ($_GET['section'] ?? '')));
$section = preg_replace('/[^a-z-]/', '', $section) ?? '';

$staticPages = [
    'connect' => [
        'title' => 'Connect • Hey',
        'description' => 'Find people and communities to follow on Hey, a decentralized social app on Lens.',
        'canonicalPath' => '/connect',
        'kicker' => 'Connect',
        'cardTitle' => 'Connect on Hey',
        'subtitle' => 'People to follow',
        'cardKey' => 'connect',
        'noIndex' => true
    ],
    'my-community' => [
        'title' => 'My communities • Hey',
        'description' => 'The groups and communities you belong to on Hey, your Lens social app.',
        'canonicalPath' => '/my-community',
        'kicker' => 'Communities',
        'cardTitle' => 'My communities',
        'subtitle' => 'Groups on Hey',
        'cardKey' => 'my-community',
        'noIndex' => true
    ],
    'bookmarks' => [
        'title' => 'Bookmarks • Hey',
        'description' => 'Posts you saved on Hey. Bookmarks stay private to your Lens account.',
        'canonicalPath' => '/bookmarks',
        'kicker' => 'Saved',
        'cardTitle' => 'Bookmarks',
        'subtitle' => 'Your saved posts',
        'cardKey' => 'bookmarks',
        'noIndex' => true
    ],
    'messages' => [
        'title' => 'Messages • Hey',
        'description' => 'Direct messages with people on Lens, in your Hey account.',
        'canonicalPath' => '/messages',
        'kicker' => 'Inbox',
        'cardTitle' => 'Messages',
        'subtitle' => 'Your direct messages',
        'noIndex' => true
    ],
    'notifications' => [
        'title' => 'Notifications • Hey',
        'description' => 'Replies, mentions, reposts, and reactions for your Hey account in one place.',
        'canonicalPath' => '/notifications',
        'kicker' => 'Inbox',
        'cardTitle' => 'Notifications',
        'subtitle' => 'Your activity on Hey',
        'cardKey' => 'notifications',
        'noIndex' => true
    ],
    'wallet' => [
        'title' => 'Wallet • Hey',
        'description' => 'Check your Lens account balance, Social Payment fees, and onchain activity on Hey.',
        'canonicalPath' => '/wallet',
        'kicker' => 'Wallet',
        'cardTitle' => 'Wallet',
        'subtitle' => 'Balance and activity',
        'cardKey' => 'wallet',
        'noIndex' => true
    ]
];

$settingsSections = [
    '' => ['title' => 'Settings', 'description' => 'Manage your Hey account, profile, notifications, and privacy.'],
    'personalize' => ['title' => 'Personalize', 'description' => 'Choose how Hey looks and feels: theme, font size, and feed preferences.'],
    'monetize' => ['title' => 'Monetize', 'description' => 'Set your Social Payment settings and see what your posts earn on Hey.'],
    'blocked' => ['title' => 'Blocked accounts', 'description' => 'Accounts you blocked on Hey and can unblock at any time.'],
    'muted-words' => ['title' => 'Muted words', 'description' => 'Words and phrases Hey hides from your feed and notifications.'],
    'developer' => ['title' => 'Developer settings', 'description' => 'Manage API access and developer tools for your Hey account.'],
    'language' => ['title' => 'Language', 'description' => 'Pick the language Hey uses across the app.'],
    'notifications' => ['title' => 'Notification settings', 'description' => 'Choose which activity on Hey sends you a notification.'],
    'referral' => ['title' => 'Referral settings', 'description' => 'Share your Hey referral link and track the points you earn.'],
    'manager' => ['title' => 'Managers', 'description' => 'Accounts that can post and act on your behalf on Hey.'],
    'sessions' => ['title' => 'Sessions', 'description' => 'Devices and wallets currently signed in to your Hey account.'],
    'username' => ['title' => 'Username', 'description' => 'Manage the Lens username people use to find you on Hey.']
];

if ($route === 'settings') {
    $section = isset($settingsSections[$section]) ? $section : '';
    $settings = $settingsSections[$section];
    heyAppRouteResponse($siteUrl, [
        'title' => $section === '' ? 'Settings • Hey' : $settings['title'] . ' • Settings • Hey',
        'description' => $settings['description'],
        'canonicalPath' => '/settings' . ($section !== '' ? '/' . $section : ''),
        'kicker' => 'Settings',
        'cardTitle' => $settings['title'],
        'subtitle' => 'hey.xyz/settings',
        'cardKey' => $section === '' ? 'settings' : 'settings-' . $section,
        'noIndex' => true
    ]);
    exit;
}

if (isset($staticPages[$route])) {
    heyAppRouteResponse($siteUrl, $staticPages[$route]);
    exit;
}

if ($route === 'lens-wrapped') {
    heyAppRouteResponse($siteUrl, heyLensWrappedPage($siteUrl, (string) ($_GET['username'] ?? '')));
    exit;
}

if ($route !== 'stock') {
    sendOgErrorResponse($siteUrl, $siteUrl, 404);
    exit;
}

$rawSymbol = trim((string) ($_GET['symbol'] ?? ''));
$symbol = ltrim($rawSymbol, '$');

require_once __DIR__ . '/stockPage.inc.php';
require_once __DIR__ . '/stockCard.inc.php';

if ($symbol === '') {
    $listTokens = [];
    try {
        require_once __DIR__ . '/tokenizedStocks.inc.php';
        $listTokens = stockListTokens(null, true);
    } catch (Throwable $error) {
        error_log('stock list SSR catalog unavailable: ' . $error->getMessage());
    }

    heyAppRouteResponse($siteUrl, [
        'title' => 'Tokenized Stocks on Base: Prices & Charts • Hey',
        'description' => 'Browse every tokenized stock on Base: live prices, 24h change, pool liquidity, charts, and what people post about each ticker on Hey.',
        'canonicalPath' => '/stock',
        'kicker' => 'Stocks',
        'cardTitle' => 'Tokenized stocks',
        'heading' => 'Tokenized stocks on Base',
        'subtitle' => 'Buy and follow on Base',
        'cardImage' => heyStockListCardUrl($listTokens, $siteUrl),
        'cardKey' => 'stock',
        'bootSkeleton' => 'list',
        'jsonLd' => heyStockListJsonLd($siteUrl, $listTokens),
        'body' => [
            '<p>Every tokenized stock on Hey has a live price chart, a trade panel, and the posts people share about it.</p>',
            heyStockListHtml($siteUrl, $listTokens),
            '<p>Read <a href="' . escapeHtml($siteUrl . '/how-it-works') . '">how Hey works</a>.</p>'
        ]
    ]);
    exit;
}

if (preg_match('/^[A-Za-z0-9.]{1,24}$/', $symbol) !== 1) {
    sendOgErrorResponse($siteUrl . '/stock/' . rawurlencode($rawSymbol), $siteUrl, 404);
    exit;
}

$catalogToken = null;
$catalogUnavailable = false;

try {
    require_once __DIR__ . '/tokenizedStocks.inc.php';
    $catalogToken = stockResolveCatalogToken(stockReadCatalog(), $symbol);
} catch (Throwable $error) {
    $catalogUnavailable = true;
    error_log('stock route catalog unavailable: ' . $error->getMessage());
}

if (!$catalogUnavailable && !is_array($catalogToken)) {
    sendOgErrorResponse($siteUrl . '/stock/' . rawurlencode($symbol), $siteUrl, 404);
    exit;
}

$tokenSymbol = is_array($catalogToken) ? trim((string) ($catalogToken['symbol'] ?? '')) : '';
$canonicalSymbol = ltrim($tokenSymbol, '$');

if ($canonicalSymbol !== '' && $canonicalSymbol !== $symbol) {
    header('Cache-Control: public, max-age=86400');
    header('Location: ' . $siteUrl . '/stock/' . rawurlencode($canonicalSymbol), true, 301);
    exit;
}
$cashtag = '$' . ($tokenSymbol !== '' ? ltrim($tokenSymbol, '$') : $symbol);
$plainSymbol = ltrim($cashtag, '$');
$companyName = is_array($catalogToken) ? trim((string) ($catalogToken['name'] ?? '')) : '';
$canonicalPath = '/stock/' . rawurlencode($symbol);
// People search for the company, not the wrapper's ticker: lead with the name.
$title = $companyName !== ''
    ? $companyName . ' (' . $plainSymbol . ') Tokenized Stock Price & Chart • Hey'
    : $plainSymbol . ' Tokenized Stock Price & Chart • Hey';
$description = $companyName !== ''
    ? $companyName . ' (' . $plainSymbol . ') is a tokenized stock on Base. See the live price, chart, key stats and pool liquidity, and read what people post about ' . $cashtag . ' on Hey.'
    : $cashtag . ' is a tokenized stock on Base. See the live price, chart, key stats and pool liquidity, and read what people post about it on Hey.';

$detail = null;
$listRow = null;
if (is_array($catalogToken)) {
    try {
        // Stored reads only: the HTML must not wait on an oracle walk.
        $detail = stockBuildPayload($plainSymbol, TOKENIZED_STOCKS_DEFAULT_RANGE, true);
        $listRow = stockListTokens([(string) $catalogToken['contractAddress']], true)[0] ?? null;
    } catch (Throwable $error) {
        error_log('stock route detail unavailable: ' . $error->getMessage());
    }
}

$bootstrap = null;
if (is_array($listRow)) {
    $bootstrap = [
        'range' => TOKENIZED_STOCKS_DEFAULT_RANGE,
        'stock' => $detail,
        'symbol' => $plainSymbol,
        'token' => $listRow
    ];
}

$pageDescription = is_array($catalogToken) ? stockReadDescription((string) $catalogToken['contractAddress']) : null;

heyAppRouteResponse($siteUrl, [
    'title' => $title,
    'description' => $description,
    'canonicalPath' => $canonicalPath,
    'kicker' => 'Tokenized stock',
    'cardTitle' => $cashtag,
    'heading' => $companyName !== '' ? $companyName . ' (' . $plainSymbol . ') tokenized stock' : $cashtag,
    // Its price and chart; the drawn-once card where no price is stored yet.
    'cardImage' => heyStockCardUrl($detail, $siteUrl),
    'cardFile' => heyBakedCardFile('stock', $tokenSymbol !== '' ? $tokenSymbol : $symbol) ?? '',
    'subtitle' => $companyName !== '' ? $companyName . ' · Base' : 'Base',
    'bootSkeleton' => 'detail',
    'bootstrap' => $bootstrap,
    'bootstrapId' => '__HEY_STOCK_BOOTSTRAP__',
    'jsonLd' => is_array($catalogToken)
        ? heyStockDetailJsonLd($siteUrl, $canonicalPath, $catalogToken, $detail, $companyName, $plainSymbol)
        : [],
    'body' => is_array($catalogToken)
        ? heyStockDetailHtml($siteUrl, $catalogToken, $detail, $listRow, $pageDescription, $companyName, $plainSymbol)
        : ['<p><a href="' . escapeHtml($siteUrl . '/stock') . '">All tokenized stocks</a></p>']
]);
