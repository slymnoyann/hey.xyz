<?php

declare(strict_types=1);

require_once __DIR__ . '/staticPages.inc.php';

/**
 * Share images for pages whose copy does not depend on a record.
 *
 * Each entry is drawn once into public/og/cards and then served as a file.
 * Posts, profiles, groups, tokenized stocks, and bridge networks stay on
 * /og-card because their title changes per record.
 *
 * Re-run `php script/renderStableOgCards.php` only when a card should be
 * replaced on purpose. A copy edit does not change the file by itself.
 * The bridge and its networks are drawn by `script/renderBridgeCards.mjs`, with
 * the code of the pictures that finished transfers are shared as.
 *
 * @return array<string, array{file:string, title:string, description:string, kicker:string, subtitle:string}>
 */
function heyStableOgCards(): array
{
    $cards = [];

    foreach (heyStaticMarketingPages() as $path => $page) {
        $cards[$path] = [
            'file' => str_replace('/', '-', $path) . '.png',
            'title' => heyStaticPageCardTitle((string) $page['title']),
            'description' => (string) $page['description'],
            'kicker' => heyStaticPageCardKicker($path),
            'subtitle' => 'hey.xyz/' . $path
        ];
    }

    $named = [
        'community' => [
            'title' => 'Communities on Hey',
            'description' => 'Browse Hey communities for crypto, science, art, food, travel, music, and more. Join topic rooms and follow creators on Lens.',
            'kicker' => 'Communities',
            'subtitle' => 'hey.xyz/community'
        ],
        'bridge' => [
            'title' => 'Bridge and swap on Hey',
            'description' => 'Bridge and swap on Hey moves Base ETH to a network gas token, including GHO on Lens, after a live route.',
            'kicker' => 'Bridge',
            'subtitle' => 'hey.xyz/bridge'
        ],
        'stock' => [
            'title' => 'Tokenized stocks',
            'description' => 'Browse tokenized stocks on Hey: live prices, charts, and what people post about each ticker.',
            'kicker' => 'Stocks',
            'subtitle' => 'Buy and follow on Base'
        ],
        'search' => [
            'title' => 'Search Hey',
            'description' => 'Search posts, profiles, communities, and tokenized stocks on Hey.',
            'kicker' => 'Search',
            'subtitle' => 'hey.xyz/search'
        ],
        'connect' => [
            'title' => 'Connect on Hey',
            'description' => 'Find people and communities to follow on Hey, a decentralized social app on Lens.',
            'kicker' => 'Connect',
            'subtitle' => 'People to follow'
        ],
        'my-community' => [
            'title' => 'My communities',
            'description' => 'The groups and communities you belong to on Hey, your Lens social app.',
            'kicker' => 'Communities',
            'subtitle' => 'Groups on Hey'
        ],
        'bookmarks' => [
            'title' => 'Bookmarks',
            'description' => 'Posts you saved on Hey. Bookmarks stay private to your Lens account.',
            'kicker' => 'Saved',
            'subtitle' => 'Your saved posts'
        ],
        'notifications' => [
            'title' => 'Notifications',
            'description' => 'Replies, mentions, reposts, and reactions for your Hey account in one place.',
            'kicker' => 'Inbox',
            'subtitle' => 'Your activity on Hey'
        ],
        'wallet' => [
            'title' => 'Wallet',
            'description' => 'Check your Lens account balance, Social Payment fees, and onchain activity on Hey.',
            'kicker' => 'Wallet',
            'subtitle' => 'Balance and activity'
        ],
        'settings' => [
            'title' => 'Settings',
            'description' => 'Manage your Hey account, profile, notifications, and privacy.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-personalize' => [
            'title' => 'Personalize',
            'description' => 'Choose how Hey looks and feels: theme, font size, and feed preferences.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-monetize' => [
            'title' => 'Monetize',
            'description' => 'Set your Social Payment settings and see what your posts earn on Hey.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-blocked' => [
            'title' => 'Blocked accounts',
            'description' => 'Accounts you blocked on Hey and can unblock at any time.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-muted-words' => [
            'title' => 'Muted words',
            'description' => 'Words and phrases Hey hides from your feed and notifications.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-developer' => [
            'title' => 'Developer settings',
            'description' => 'Manage API access and developer tools for your Hey account.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-language' => [
            'title' => 'Language',
            'description' => 'Pick the language Hey uses across the app.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-notifications' => [
            'title' => 'Notification settings',
            'description' => 'Choose which activity on Hey sends you a notification.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-referral' => [
            'title' => 'Referral settings',
            'description' => 'Share your Hey referral link and track the points you earn.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-manager' => [
            'title' => 'Managers',
            'description' => 'Accounts that can post and act on your behalf on Hey.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-sessions' => [
            'title' => 'Sessions',
            'description' => 'Devices and wallets currently signed in to your Hey account.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ],
        'settings-username' => [
            'title' => 'Username',
            'description' => 'Manage the Lens username people use to find you on Hey.',
            'kicker' => 'Settings',
            'subtitle' => 'hey.xyz/settings'
        ]
    ];

    foreach ($named as $key => $card) {
        $cards[$key] = [
            'file' => $key . '.png',
            'title' => $card['title'],
            'description' => $card['description'],
            'kicker' => $card['kicker'],
            'subtitle' => $card['subtitle']
        ];
    }

    return $cards;
}

/**
 * @param array{title:string, description:string, kicker:string, subtitle:string} $card
 * @return array{title:string, description:string, kicker:string, subtitle:string, image:string, media:string}
 */
function heyStableOgCardDrawParams(array $card): array
{
    return [
        'title' => heyOgCardText($card['title'], OG_CARD_TITLE_MAX),
        'description' => heyOgCardText($card['description'], OG_CARD_DESCRIPTION_MAX),
        'kicker' => heyOgCardText($card['kicker'], OG_CARD_KICKER_MAX),
        'subtitle' => heyOgCardText($card['subtitle'], OG_CARD_SUBTITLE_MAX),
        'image' => '',
        'media' => ''
    ];
}

function heyStableOgCardDiskPath(string $key): ?string
{
    $card = heyStableOgCards()[$key] ?? null;

    if ($card === null || preg_match('/^[a-z0-9-]+\.png$/', $card['file']) !== 1) {
        return null;
    }

    return __DIR__ . '/cards/' . $card['file'];
}

/**
 * Counted up when a set of cards is drawn anew: they keep their names and are
 * cached for a year, so a new drawing needs a new address to be seen.
 */
const HEY_BRIDGE_CARDS_VERSION = 2;

function heyBakedCardAddress(string $file, string $siteUrl): string
{
    $version = str_starts_with($file, 'bridge') ? '?v=' . HEY_BRIDGE_CARDS_VERSION : '';

    return rtrim($siteUrl, '/') . '/og/cards/' . $file . $version;
}

/**
 * Public URL of a baked card. Missing files fall back to the live renderer so
 * a checkout without the PNGs still has a share image.
 */
function heyStableOgCardUrl(string $key, string $siteUrl): string
{
    $card = heyStableOgCards()[$key] ?? null;

    if ($card === null) {
        return DEFAULT_OG_IMAGE;
    }

    $disk = heyStableOgCardDiskPath($key);

    if ($disk !== null && is_file($disk)) {
        return heyBakedCardAddress($card['file'], $siteUrl);
    }

    return heyOgCardUrl([
        'title' => $card['title'],
        'description' => $card['description'],
        'kicker' => $card['kicker'],
        'subtitle' => $card['subtitle']
    ], $siteUrl);
}

function heyBakedCardSlug(string $value): ?string
{
    $slug = strtolower(str_replace('.', '-', trim($value)));

    if ($slug === '' || preg_match('/^[a-z0-9-]+$/', $slug) !== 1) {
        return null;
    }

    return $slug;
}

function heyBakedCardFile(string $prefix, string $value): ?string
{
    if (!in_array($prefix, ['bridge', 'stock', 'search'], true)) {
        return null;
    }

    $slug = heyBakedCardSlug($value);

    if ($slug === null) {
        return null;
    }

    return $prefix . '-' . $slug . '.png';
}

/**
 * A catalog card that has already been drawn. Anything not on disk still uses
 * the live renderer, so a symbol added after the last render keeps a share image.
 *
 * @param array{title?:string, description?:string, kicker?:string, subtitle?:string} $fallback
 */
function heyBakedCardUrl(string $file, string $siteUrl, array $fallback): string
{
    if (preg_match('/^[a-z0-9-]+\.png$/', $file) === 1 && is_file(__DIR__ . '/cards/' . $file)) {
        return heyBakedCardAddress($file, $siteUrl);
    }

    return heyOgCardUrl($fallback, $siteUrl);
}

/**
 * One card per network in bridgeNetworks.json. The index page stays `bridge.png`.
 *
 * @return list<array{file:string, title:string, description:string, kicker:string, subtitle:string}>
 */
function heyBridgeNetworkOgCards(): array
{
    $path = __DIR__ . '/bridgeNetworks.json';
    $catalog = is_readable($path) ? json_decode((string) file_get_contents($path), true) : null;
    $networks = is_array($catalog) && is_array($catalog['networks'] ?? null) ? $catalog['networks'] : [];
    $cards = [];

    foreach ($networks as $network) {
        if (!is_array($network)) {
            continue;
        }

        $slug = trim((string) ($network['slug'] ?? ''));
        $file = heyBakedCardFile('bridge', $slug);

        if ($file === null) {
            continue;
        }

        $name = trim((string) ($network['name'] ?? ''));
        $cards[] = [
            'file' => $file,
            'title' => $name !== '' ? $name : 'Swap and bridge',
            'description' => trim((string) ($network['description'] ?? '')),
            'kicker' => 'Bridge',
            'subtitle' => 'hey.xyz/bridge/' . $slug
        ];
    }

    return $cards;
}

/**
 * The stock page and the cashtag search page use different sentences, so each
 * symbol gets two files.
 *
 * @param array<string, mixed> $catalog
 * @return list<array{file:string, title:string, description:string, kicker:string, subtitle:string}>
 */
function heyTokenizedStockOgCards(array $catalog): array
{
    $tokens = is_array($catalog['tokens'] ?? null) ? $catalog['tokens'] : [];
    $cards = [];
    $seen = [];

    foreach ($tokens as $token) {
        if (!is_array($token)) {
            continue;
        }

        $symbol = trim((string) ($token['symbol'] ?? ''));
        $slug = heyBakedCardSlug($symbol);

        if ($symbol === '' || $slug === null || isset($seen[$slug])) {
            continue;
        }

        $seen[$slug] = true;
        $name = trim((string) ($token['name'] ?? ''));
        $cashtag = '$' . ltrim($symbol, '$');
        $subtitle = $name !== '' ? $name . ' · Base' : 'Base';
        $stockFile = heyBakedCardFile('stock', $symbol);
        $searchFile = heyBakedCardFile('search', $symbol);

        if ($stockFile !== null) {
            $cards[] = [
                'file' => $stockFile,
                'title' => $cashtag,
                'description' => $name !== ''
                    ? $name . ' (' . $cashtag . ') is a tokenized stock on Base. Follow the live price chart and read what people post about it on Hey.'
                    : $cashtag . ' is a tokenized stock on Base. Follow the live price chart and read what people post about it on Hey.',
                'kicker' => 'Tokenized stock',
                'subtitle' => $subtitle
            ];
        }

        if ($searchFile !== null) {
            $cards[] = [
                'file' => $searchFile,
                'title' => $cashtag,
                'description' => $name !== ''
                    ? $name . ' — tokenized stock on Base. See posts and the live chart on Hey.'
                    : 'Read Hey posts about ' . $cashtag . ' (' . $cashtag . '), a tokenized stock on Base. Trade it and follow posts on Hey.',
                'kicker' => 'Tokenized stock',
                'subtitle' => $subtitle
            ];
        }
    }

    return $cards;
}
