<?php

declare(strict_types=1);

require_once __DIR__ . '/diskCache.inc.php';
require_once __DIR__ . '/serverViewFill.inc.php';
require_once __DIR__ . '/unfurl.inc.php';

const HEY_SV_LINK_PREVIEW_LIMIT = 24;

/**
 * The server view from captured React templates (server-view/{locale}/…json,
 * written at build time by script/captureServerViewTemplates.mjs).
 *
 * PHP asks Lens with the app's own queries, fills the template for the
 * reader's language and layout, and places it as a fixed layer above
 * `#_hey_root` with the CSS rules it uses. The runtime script then finishes
 * post bodies and times, and the handoff removes the layer once React has
 * painted the same page underneath.
 */

const HEY_SV_APP_ADDRESS = '0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA';
const HEY_SV_PIN_POST_CONTRACT = '0x96a66659ca64Fc146Ee0f804cd582AAdA1c93e35';
const HEY_SV_PREMIUM_CONTRACT = '0xca5bF1Bc5179936cAe9c60913496B54b77d1B17b';
const HEY_SV_LENS_RPC_URL = 'https://rpc.lens.xyz';
const HEY_SV_TIERS = ['mobile' => true, 'tablet' => true, 'desktop' => true];
const HEY_SV_EXTRAS_TTL = 600;
/** TRANSFORMS.COVER_MOBILE in src/data/constants.ts */
const HEY_SV_COMMUNITY_COVER = 'tr:w-780,h-231,f-webp,q-80';
const HEY_SV_PIN_TTL = 120;
const HEY_SV_PREMIUM_TTL = 300;
const HEY_SV_EARNINGS_TTL = 300;

function heySvDir(): string
{
    return __DIR__ . '/server-view';
}

/**
 * Layout the runtime saw on this browser last time (hey_vw cookie), else a
 * guess from the device. A wrong guess costs nothing visible: the runtime
 * drops a layer drawn for another width.
 */
function heySvTier(): string
{
    $tier = (string) ($_COOKIE['hey_vw'] ?? '');

    if (isset(HEY_SV_TIERS[$tier])) {
        return $tier;
    }

    $device = strtolower((string) ($_SERVER['HTTP_CF_DEVICE_TYPE'] ?? ''));

    if (isset(HEY_SV_TIERS[$device])) {
        return $device;
    }

    $agent = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');

    if (preg_match('/iPad|Tablet|Kindle|Silk|Android(?!.*Mobile)/i', $agent) === 1) {
        return 'tablet';
    }

    return preg_match('/Mobi|iPhone|iPod/i', $agent) === 1 || $agent === '' ? 'mobile' : 'desktop';
}

const HEY_SV_LOCALES = ['de', 'en', 'es', 'fr', 'id', 'ja', 'ms', 'ru', 'ta', 'tr', 'uk', 'vi', 'zh'];

/** The browser's first supported language, as `getInitialLocale` maps it. */
function heySvResolveBrowserLocale(): string
{
    $header = (string) ($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '');

    foreach (explode(',', $header) as $part) {
        $tag = strtolower(trim(explode(';', $part)[0]));

        if ($tag === '' || $tag === '*') {
            continue;
        }

        $base = str_starts_with($tag, 'zh') ? 'zh' : explode('-', $tag)[0];

        if (in_array($base, HEY_SV_LOCALES, true)) {
            return $base;
        }
    }

    return 'en';
}

/** The language React starts in: explicit ?tl=, else hey_locale cookie, else browser. */
function heySvLocale(): string
{
    if (function_exists('heyOgRequestedTlLocale')) {
        $tl = heyOgRequestedTlLocale();
        if ($tl !== null) {
            return $tl;
        }
    }

    return isset($_COOKIE['hey_locale']) ? heyOgBootLocale() : heySvResolveBrowserLocale();
}

function heySvReadText(string $path): ?string
{
    static $cache = [];

    if (!array_key_exists($path, $cache)) {
        $raw = is_file($path) ? file_get_contents($path) : false;
        $cache[$path] = is_string($raw) ? $raw : null;
    }

    return $cache[$path];
}

function heySvRowTemplate(array $template, string $shapeKey, string $locale, string $route, string $tier): ?string
{
    if (isset($template['rows'][$shapeKey]) && is_string($template['rows'][$shapeKey])) {
        return $template['rows'][$shapeKey];
    }

    $hash = $template['rowFiles'][$shapeKey] ?? null;

    if (!is_string($hash) || $hash === '') {
        return null;
    }

    return heySvReadText(heySvDir() . "/$locale/rows/$route-$tier/$hash.html");
}

function heySvCss(array $template): string
{
    if (isset($template['css']) && is_string($template['css'])) {
        return $template['css'];
    }

    $cssFile = $template['cssFile'] ?? null;

    if (is_string($cssFile) && $cssFile !== '') {
        return heySvReadText(heySvDir() . '/' . ltrim($cssFile, '/')) ?? '';
    }

    return '';
}

function heySvReadJson(string $path): ?array
{
    static $cache = [];

    if (!array_key_exists($path, $cache)) {
        $raw = is_file($path) ? file_get_contents($path) : false;
        $decoded = is_string($raw) ? json_decode($raw, true) : null;
        $cache[$path] = is_array($decoded) ? $decoded : null;
    }

    return $cache[$path];
}

/**
 * Signed-in readers get their own shell (menus, composer), which the
 * templates do not have: they keep the splash.
 */
/**
 * Preview gate: false serves the React-captured template view to all guest
 * visitors (with `?sv=0` still available to opt out while debugging).
 */
const HEY_SV_PREVIEW_ONLY = false;

function heySvPreviewAllowed(): bool
{
    if (($_GET['sv'] ?? null) === '0') {
        if (!headers_sent()) {
            setcookie('hey_sv', '', ['expires' => 1, 'path' => '/']);
        }

        return false;
    }

    if (!HEY_SV_PREVIEW_ONLY) {
        return true;
    }

    if (($_GET['sv'] ?? null) === '1') {
        if (!headers_sent()) {
            setcookie('hey_sv', '1', ['expires' => time() + 86400 * 7, 'path' => '/', 'samesite' => 'Lax', 'secure' => true]);
        }

        return true;
    }

    return ($_COOKIE['hey_sv'] ?? null) === '1';
}

function heySvEnabled(string $locale, string $route): bool
{
    return heySvPreviewAllowed()
        && ($_COOKIE['hey_auth'] ?? '') !== '1'
        && is_file(heySvDir() . "/$locale/$route-" . heySvTier() . '.json')
        && is_file(heySvDir() . '/queries.json')
        && is_file(heySvDir() . '/runtime.js');
}

function heySvQuery(string $operation): ?string
{
    $query = heySvReadJson(heySvDir() . '/queries.json')[$operation] ?? null;

    return is_string($query) ? $query : null;
}

/** @return array<string, string> lowercased address → slug */
function heySvGroupSlugs(): array
{
    $slugs = [];

    foreach (heySvReadJson(dirname(__DIR__) . '/group-slugs.json') ?? [] as $slug => $address) {
        $slugs[strtolower((string) $address)] ??= (string) $slug;
    }

    return $slugs;
}

function heySvContext(string $locale): array
{
    $dir = heySvDir() . "/$locale";

    return [
        'catalog' => heySvReadJson("$dir/groups.json") ?? [],
        'labels' => heySvReadJson("$dir/labels.json") ?? [],
        'locale' => $locale,
        'intl' => heySvReadJson("$dir/intl.json") ?? [],
        'now' => time(),
        'slots' => heySvSlotsFor($locale),
        'slugs' => heySvGroupSlugs(),
    ];
}

/** helpers/fetchConnectPinnedAccounts.ts: a guest's "who to follow" is these, in order. */
const HEY_SV_PINNED_USERNAMES = ['hey', 'heynews', 'namyleusa'];

/**
 * The captured rows of PopularCommunitiesCard, refilled. A captured row keeps its
 * localized name; a community that was not in the capture borrows a row and
 * shows its own name.
 *
 * @param list<array<string, mixed>> $communities most members first
 * @param array<string, string> $intl
 */
function heySvCommunityRows(string $rows, array $communities, array $intl): string
{
    if (preg_match_all('#<li .*?</li>#s', $rows, $matches) < 1) {
        return $rows;
    }

    $byPath = [];

    foreach ($matches[0] as $row) {
        if (preg_match('#href="([^"]+)"#', $row, $link) === 1) {
            $byPath[$link[1]] = $row;
        }
    }

    $out = '';

    foreach (array_slice($communities, 0, count($matches[0])) as $community) {
        if (!is_array($community) || !is_string($community['icon'] ?? null)) {
            continue;
        }

        $path = heyGroupPath((string) ($community['address'] ?? ''));
        $row = $byPath[$path] ?? null;

        if ($row === null) {
            $row = $matches[0][0];
            $name = heySvEscape((string) ($community['name'] ?? ''));
            $row = preg_replace('#href="[^"]*"#', 'href="' . heySvEscape($path) . '"', $row, 1) ?? $row;
            $row = preg_replace('#aria-label="[^"]*"#', 'aria-label="' . addcslashes($name, '\\$') . '"', $row, 1) ?? $row;
            $row = preg_replace('#(<span class="block truncate font-bold[^>]*>)[^<]*#', '${1}' . addcslashes($name, '\\$'), $row, 1) ?? $row;
        }

        // CommunityCoverListItem: the 28px icon through the 128px Grove thumbnail.
        $source = heySvSanitizeStorageUrl((string) $community['icon']);
        $icon = str_starts_with($source, HEY_SV_STORAGE_URL . '/')
            ? HEY_SV_THUMBNAIL_URL . '/thumbnailDimension128/' . $source
            : $source;
        $row = preg_replace('#(<img [^>]*?src=")[^"]*(")#', '${1}' . heySvEscape($icon) . '${2}', $row, 1) ?? $row;
        $cover = heySvImageKit(heySvSanitizeStorageUrl((string) ($community['cover'] ?? '')), HEY_SV_COMMUNITY_COVER);
        $row = $cover !== '' && preg_match('#^https://[^"\'\s()]+$#', $cover) === 1
            ? preg_replace('#url\((&quot;|\')[^)]*?\1\)#', 'url(${1}' . heySvEscape($cover) . '${1})', $row, 1) ?? $row
            : $row;

        if (is_int($community['members'] ?? null)) {
            $row = preg_replace(
                '#(<span class="block truncate text-white/80[^>]*>[^<\d]*)\d(?:[\d.,\x{00a0}\x{202f} ]*\d)?#u',
                '${1}' . heySvNumber($community['members'], $intl),
                $row,
                1
            ) ?? $row;
        } else {
            // No count: CommunityCoverListItem drops the label.
            $row = preg_replace('#<span class="block truncate text-white/80[^"]*">[^<]*</span>#', '', $row, 1) ?? $row;
        }

        $out .= $row;
    }

    return $out === '' ? $rows : $out;
}

/**
 * The desktop sidebar as a guest sees it once React is up, from the same data:
 * the public sidebar bootstrap (PlatformStatsCard totals; popular communities,
 * seeded without member counts) and the pinned Connect accounts.
 */
function heySvPatchSidebar(array $template, string $locale, array $intl): array
{
    $page = (string) ($template['page'] ?? '');

    if (!str_contains($page, 'href="/connect"') && !str_contains($page, 'href="/community"')) {
        return $template;
    }

    // Who to follow: one row per pinned account, all from the first row.
    if (preg_match('#(href="/connect"[^>]*>[^<]*</a></div><ul[^>]*>)(<li .*?</li>)(?:<li .*?</li>)*(</ul>)#s', $page, $match, PREG_OFFSET_CAPTURE)
        && str_contains($match[2][0], '?a1')) {
        $rows = '';
        foreach (HEY_SV_PINNED_USERNAMES as $index => $username) {
            $key = 'a' . ($index + 1);
            $rows .= str_replace('?a1', "?$key", $match[2][0]);
            $template['extras'][$key] = $username;
        }
        $page = substr_replace($page, $match[1][0] . $rows . $match[3][0], $match[0][1], strlen($match[0][0]));
    }

    $sidebar = function_exists('heyPublicSidebarState') ? (heyPublicSidebarState()['payload'] ?? null) : null;

    // PopularCommunitiesCard, in the order and with the numbers of the seed that
    // React reads from the same page.
    $communities = is_array($sidebar['popularCommunities'] ?? null) ? array_values($sidebar['popularCommunities']) : [];

    if ($communities !== [] && preg_match('#(href="/community"[^>]*>[^<]*</a></div>)(<ul[^>]*>)(.*?)(</ul>)#s', $page, $list, PREG_OFFSET_CAPTURE)) {
        $page = substr_replace(
            $page,
            heySvCommunityRows($list[3][0], $communities, $intl),
            $list[3][1],
            strlen($list[3][0])
        );
    } else {
        // The template's counts are placeholders of the capture, never real.
        $page = preg_replace('#<span class="block truncate text-white/80[^"]*">[^<]*</span>#', '', $page) ?? $page;
    }
    $stats = is_array($sidebar['platformStats'] ?? null) ? $sidebar['platformStats'] : null;
    $card = (string) @file_get_contents(__DIR__ . '/serverViewPlatformStats.html');
    $labels = (array) (heySvReadJson(heySvDir() . "/$locale/labels.json")['platformStats'] ?? []);
    // PlatformStatsCard: the last card of the rail, right above the footer
    // links. A captured one holds the numbers of the build and goes first.
    $filled = $stats === null || $card === '' || $labels === [] ? '' : strtr(trim($card), [
        '{{title}}' => heySvEscape((string) ($labels['title'] ?? '')),
        '{{views}}' => heySvEscape((string) ($labels['views'] ?? '')),
        '{{posts}}' => heySvEscape((string) ($labels['posts'] ?? '')),
        '{{viewCount}}' => heySvNumber((int) ($stats['totalCount'] ?? 0), $intl),
        '{{postCount}}' => heySvNumber((int) ($stats['postCount'] ?? 0), $intl),
    ]);
    $page = preg_replace(
        '#<div class="[^"]*"><div class="[^"]*"><h2 [^>]*>[^<]*</h2><dl class="grid grid-cols-2 gap-x-3 gap-y-2">.*?</dl></div></div>#s',
        '',
        $page,
        1
    ) ?? $page;
    $footer = strpos($page, '<footer class="px-4 pb-6 text-text-tertiary text-xs">');

    if ($filled !== '' && $footer !== false) {
        $page = substr_replace($page, $filled, $footer, 0);
    }

    // SidebarUserRewardsCard names this month (getLocalizedMonthName): the
    // template holds the month it was captured in.
    $months = (array) (heySvReadJson(heySvDir() . "/$locale/labels.json")['months'] ?? []);
    $rewards = strpos($page, 'href="/user-rewards"');

    if (count($months) === 12 && $rewards !== false) {
        $start = max(0, $rewards - 2000);
        $current = (string) $months[(int) gmdate('n') - 1];
        $before = substr($page, $start, $rewards - $start);
        $card = preg_replace_callback(
            '#>([^<]*)<#u',
            static fn (array $text): string => '>' . str_replace(array_map('strval', $months), $current, $text[1]) . '<',
            $before
        ) ?? $before;
        $page = substr_replace($page, $card, $start, $rewards - $start);
    }

    $template['page'] = $page;

    return $template;
}

/**
 * Accounts every page shows beside its own data (who to follow), by handle.
 * Cached in SQLite (`sv_account` bucket) via diskCache.inc.php.
 *
 * @param array<string, string> $extras marker key → handle
 * @return array<string, array|null>
 */
function heySvExtraAccounts(array $extras): array
{
    $query = heySvQuery('Account');
    $out = [];
    $keyByMarker = [];
    $handleByMarker = [];

    foreach ($extras as $marker => $rawHandle) {
        $handle = strtolower(trim((string) $rawHandle));

        if ($handle === '') {
            continue;
        }

        $keyByMarker[$marker] = $handle;
        $handleByMarker[$marker] = $handle;
    }

    if ($keyByMarker === []) {
        return $out;
    }

    $now = heyOgDiskCacheNow();
    $cachedRows = heyOgCacheGetMany('sv_account', array_values($keyByMarker));
    $missing = [];
    $stale = [];

    foreach ($keyByMarker as $marker => $cacheKey) {
        $row = $cachedRows[$cacheKey] ?? null;

        if (is_array($row)) {
            $env = heyOgCacheDecodeEnvelope($row['body']);

            if ($env !== null) {
                if ($row['expires_at'] >= $now) {
                    if ($env['status'] === 'found' && is_array($env['value'])) {
                        $out[$marker] = $env['value'];
                    }
                    continue;
                }

                if ($env['status'] === 'found' && is_array($env['value'])) {
                    $stale[$marker] = $env['value'];
                }
            }
        }

        $missing[$marker] = $handleByMarker[$marker];
    }

    if ($missing === [] || $query === null) {
        return $out;
    }

    heyOgSqliteReleaseAll();

    try {
        $results = graphqlFetchAllSettled(array_map(
            static fn (string $handle): array => [
                'query' => $query,
                'variables' => ['request' => ['username' => ['localName' => $handle]]],
            ],
            array_values($missing)
        ));
    } catch (Throwable) {
        foreach ($missing as $marker => $_) {
            if (isset($stale[$marker])) {
                $out[$marker] = $stale[$marker];
            }
        }

        return $out;
    }

    $writeNow = heyOgDiskCacheNow();
    $ttl = heyOgCacheBucketTtl('sv_account');
    $writes = [];

    foreach (array_keys($missing) as $index => $marker) {
        $entry = $results[$index] ?? null;
        $cacheKey = $keyByMarker[$marker];

        if (!is_array($entry) || !array_key_exists('account', $entry)) {
            if (isset($stale[$marker])) {
                $out[$marker] = $stale[$marker];
            }
            continue;
        }

        $account = $entry['account'];

        if (is_array($account)) {
            $out[$marker] = $account;
            $encoded = heyOgCacheEncodeFound($account);
            if ($encoded !== null) {
                $writes[] = [
                    'body' => $encoded,
                    'expires_at' => $writeNow + $ttl,
                    'key' => $cacheKey,
                    'stored_at' => $writeNow
                ];
            }
        } else {
            $writes[] = [
                'body' => heyOgCacheEncodeEmpty(),
                'expires_at' => $writeNow + HEY_OG_CACHE_EMPTY_TTL_SECONDS,
                'key' => $cacheKey,
                'stored_at' => $writeNow
            ];
        }
    }

    if ($writes !== []) {
        heyOgCachePutMany('sv_account', $writes);
    }

    return $out;
}

/** @return array{body: string, headers: list<string>, timeout: int, url: string} */
function heySvRpcRequest(string $payload): array
{
    return [
        'body' => $payload,
        'headers' => ['Content-Type: application/json'],
        'timeout' => 3,
        'url' => HEY_SV_LENS_RPC_URL,
    ];
}

/** @return array{headers: list<string>, timeout: int, url: string}|null null without a Supabase config */
function heySvSupabaseRequest(string $path): ?array
{
    if (!function_exists('heyPublicEnv')) {
        return null;
    }

    $url = rtrim((string) heyPublicEnv('VITE_SUPABASE_URL'), '/');
    $key = (string) heyPublicEnv('VITE_SUPABASE_ANON_KEY');

    return $url === '' || $key === ''
        ? null
        : [
            'headers' => ["apikey: $key", "Authorization: Bearer $key", 'Accept: application/json'],
            'timeout' => 2,
            'url' => $url . $path,
        ];
}

/** @return array{body: string, headers: list<string>, timeout: int, url: string} */
function heySvPinnedPostRequest(string $address): array
{
    return heySvRpcRequest((string) json_encode([
        'id' => 1,
        'jsonrpc' => '2.0',
        'method' => 'eth_call',
        'params' => [[
            'data' => '0x9f30c1d0' . str_pad(substr($address, 2), 64, '0', STR_PAD_LEFT),
            'to' => HEY_SV_PIN_POST_CONTRACT,
        ], 'latest'],
    ]));
}

/** Asks early what heySvPinnedPostId() will need, unless it is stored already. */
function heySvPinnedPostAhead(string $address): void
{
    $clean = heyOgCacheNormalizeAddress($address);
    $row = $clean === null ? null : heyOgCacheGet('sv_pin', $clean);

    if ($clean !== null && (!is_array($row) || $row['expires_at'] < heyOgDiskCacheNow())) {
        heyOgSideStart(heySvPinnedPostRequest($clean));
    }
}

/**
 * Read a profile's pinned post id via `pinnedPosts(address)` on Lens RPC
 * (twin of src/helpers/readPinnedPostIdFast.ts). Cached per address in SQLite.
 */
function heySvPinnedPostId(string $address): ?string
{
    $clean = heyOgCacheNormalizeAddress($address);

    if ($clean === null) {
        return null;
    }

    $value = heyOgCacheRemember(
        'sv_pin',
        $clean,
        heyOgCacheBucketTtl('sv_pin'),
        static function () use ($clean): array {
            $raw = heyOgSideRead(heySvPinnedPostRequest($clean));

            if ($raw === null) {
                return ['status' => 'error'];
            }

            $decoded = json_decode($raw, true);
            $result = is_array($decoded) ? ($decoded['result'] ?? null) : null;

            if (!is_string($result) || preg_match('/^0x[0-9a-f]{64}$/i', $result) !== 1) {
                return ['status' => 'error'];
            }

            $dec = heySvHexToDec($result);

            if ($dec === '0') {
                return ['status' => 'empty'];
            }

            return ['status' => 'found', 'value' => $dec];
        }
    );

    return is_string($value) && $value !== '' ? $value : null;
}

/**
 * Collect every Account address present in a page/items tree.
 *
 * @return list<string> lowercased 0x…40 addresses
 */
function heySvCollectAccountAddresses(mixed ...$roots): array
{
    $seen = [];
    $walk = static function (mixed $node) use (&$walk, &$seen): void {
        if (!is_array($node)) {
            return;
        }

        if (($node['__typename'] ?? null) === 'Account' && isset($node['address'])) {
            $addr = heyOgCacheNormalizeAddress((string) $node['address']);
            if ($addr !== null) {
                $seen[$addr] = true;
            }
        }

        foreach ($node as $value) {
            if (is_array($value)) {
                $walk($value);
            }
        }
    };

    foreach ($roots as $root) {
        $walk($root);
    }

    return array_keys($seen);
}

/**
 * Batch-read active premium tiers (1=basic, 2=pro, 3=ultra, 0=none) from
 * Lens RPC (`tierOf` + `expiryOf`) in one JSON-RPC batch call. Cached in SQLite.
 *
 * @param list<string> $addresses
 * @return array<string, int> lowercased address → active tier
 */
function heySvPremiumTiers(array $addresses, int $now): array
{
    $out = [];
    $valid = [];

    foreach ($addresses as $raw) {
        $addr = heyOgCacheNormalizeAddress((string) $raw);

        if ($addr !== null) {
            $valid[$addr] = true;
        }
    }

    if ($valid === []) {
        return $out;
    }

    $cacheNow = heyOgDiskCacheNow();
    $cachedRows = heyOgCacheGetMany('sv_tier', array_keys($valid));
    $missingList = [];
    $stale = [];

    foreach (array_keys($valid) as $addr) {
        $row = $cachedRows[$addr] ?? null;

        if (is_array($row)) {
            $env = heyOgCacheDecodeEnvelope($row['body']);

            if ($env !== null) {
                if ($row['expires_at'] >= $cacheNow) {
                    $out[$addr] = $env['status'] === 'found' ? (int) $env['value'] : 0;
                    continue;
                }

                $stale[$addr] = $env['status'] === 'found' ? (int) $env['value'] : 0;
            }
        }

        $missingList[] = $addr;
    }

    if ($missingList === []) {
        return $out;
    }

    $batch = [];
    $id = 1;

    foreach ($missingList as $addr) {
        $padded = str_pad(substr($addr, 2), 64, '0', STR_PAD_LEFT);
        $batch[] = [
            'id' => $id++,
            'jsonrpc' => '2.0',
            'method' => 'eth_call',
            'params' => [['data' => '0xc8f74bb8' . $padded, 'to' => HEY_SV_PREMIUM_CONTRACT], 'latest'],
        ];
        $batch[] = [
            'id' => $id++,
            'jsonrpc' => '2.0',
            'method' => 'eth_call',
            'params' => [['data' => '0x8497fab9' . $padded, 'to' => HEY_SV_PREMIUM_CONTRACT], 'latest'],
        ];
    }

    $payload = json_encode($batch);

    if (!is_string($payload)) {
        return $out;
    }

    $raw = heyOgSideRead(heySvRpcRequest($payload));
    $decoded = $raw === null ? null : json_decode($raw, true);

    if (!is_array($decoded)) {
        foreach ($missingList as $addr) {
            if (isset($stale[$addr])) {
                $out[$addr] = $stale[$addr];
            }
        }

        return $out;
    }

    $byId = [];

    foreach ($decoded as $entry) {
        if (is_array($entry) && isset($entry['id'])) {
            $byId[(int) $entry['id']] = $entry['result'] ?? null;
        }
    }

    $writeNow = heyOgDiskCacheNow();
    $ttl = heyOgCacheBucketTtl('sv_tier');
    $writes = [];

    foreach ($missingList as $index => $addr) {
        $tierHex = $byId[$index * 2 + 1] ?? null;
        $expiryHex = $byId[$index * 2 + 2] ?? null;

        if (
            !is_string($tierHex) || preg_match('/^0x[0-9a-f]{64}$/i', $tierHex) !== 1
            || !is_string($expiryHex) || preg_match('/^0x[0-9a-f]{64}$/i', $expiryHex) !== 1
        ) {
            if (isset($stale[$addr])) {
                $out[$addr] = $stale[$addr];
            }
            continue;
        }

        $tier = 0;
        $rawTier = (int) heySvHexToDec($tierHex);
        $expiry = (int) heySvHexToDec($expiryHex);

        if ($rawTier >= 1 && $rawTier <= 3 && $expiry > $now) {
            $tier = $rawTier;
        }

        $out[$addr] = $tier;

        if ($tier === 0) {
            $writes[] = [
                'body' => heyOgCacheEncodeEmpty(),
                'expires_at' => $writeNow + HEY_OG_CACHE_EMPTY_TTL_SECONDS,
                'key' => $addr,
                'stored_at' => $writeNow
            ];
        } else {
            $encoded = heyOgCacheEncodeFound($tier);
            if ($encoded !== null) {
                $writes[] = [
                    'body' => $encoded,
                    'expires_at' => $writeNow + $ttl,
                    'key' => $addr,
                    'stored_at' => $writeNow
                ];
            }
        }
    }

    if ($writes !== []) {
        heyOgCachePutMany('sv_tier', $writes);
    }

    return $out;
}

/** @return array{headers: list<string>, timeout: int, url: string}|null */
function heySvAuthorPayoutRequest(string $address): ?array
{
    return heySvSupabaseRequest(
        '/rest/v1/author_payout_totals?payout_author_address=eq.' . rawurlencode($address)
            . '&select=payout_author_address,total_author_wei&limit=1'
    );
}

/** Asks early what heySvAuthorPayoutTotalWei() will need, unless it is stored already. */
function heySvAuthorPayoutAhead(string $address): void
{
    $clean = heyOgCacheNormalizeAddress($address);
    $request = $clean === null || heyCopyIsReady('earnings') ? null : heySvAuthorPayoutRequest($clean);
    $row = $request === null ? null : heyOgCacheGet('sv_earnings', $clean);

    if ($request !== null && (!is_array($row) || $row['expires_at'] < heyOgDiskCacheNow())) {
        heyOgSideStart($request);
    }
}

/**
 * A profile's total author social payment earnings (wei), from the copy of
 * `author_payout_totals` (twin of fetchAuthorPayoutTotalByAddress). Until there
 * is one, the page asks Supabase and keeps the answer in SQLite.
 */
function heySvAuthorPayoutTotalWei(string $address, int $now): ?string
{
    $clean = heyOgCacheNormalizeAddress($address);
    $copied = $clean === null ? [] : heyCopyRead('earnings', [$clean]);

    if ($copied !== null) {
        $wei = (string) ($copied[$clean] ?? '');

        return ctype_digit($wei) && ltrim($wei, '0') !== '' ? $wei : null;
    }

    $request = heySvAuthorPayoutRequest((string) $clean);

    if ($request === null) {
        return null;
    }

    $value = heyOgCacheRemember(
        'sv_earnings',
        $clean,
        heyOgCacheBucketTtl('sv_earnings'),
        static function () use ($request): array {
            $raw = heyOgSideRead($request);

            if ($raw === null) {
                return ['status' => 'error'];
            }

            $rows = json_decode($raw, true);

            if (!is_array($rows)) {
                return ['status' => 'error'];
            }

            if (is_array($rows[0] ?? null)) {
                $candidate = trim((string) ($rows[0]['total_author_wei'] ?? ''));

                if ($candidate !== '' && ctype_digit($candidate) && ltrim($candidate, '0') !== '') {
                    return ['status' => 'found', 'value' => $candidate];
                }
            }

            return ['status' => 'empty'];
        }
    );

    return is_string($value) && $value !== '' ? $value : null;
}

/**
 * The posts whose view counts a page shows: its rows, then its own post.
 *
 * @return list<string>
 */
function heySvShownPostIds(array $page, array $items): array
{
    return array_merge(
        array_map('heySvRowPostId', $items),
        [(string) ($page['post']['id'] ?? '')]
    );
}

/**
 * @param list<string> $ids
 * @return array{headers: list<string>, timeout: int, url: string}|null null when there is nothing to ask
 */
function heySvPostViewCountsRequest(array $ids): ?array
{
    $ids = array_values(array_unique(array_filter($ids, static fn (mixed $id): bool => is_string($id) && preg_match('/^[0-9A-Za-z]{1,100}$/', $id) === 1)));

    return $ids === []
        ? null
        : heySvSupabaseRequest(
            '/rest/v1/post_view_counts?select=post_id,view_count&post_id=in.('
                . rawurlencode(implode(',', array_slice($ids, 0, 100))) . ')'
        );
}

/**
 * The view counts heySvRender() reads travel while the member badges are read.
 *
 * @return array<string, int> heySvPremiumTiers() for every account on the page
 */
function heySvTiersAndViews(array $page, array $items, int $now): array
{
    $views = heyCopyIsReady('views') ? null : heySvPostViewCountsRequest(heySvShownPostIds($page, $items));

    if ($views !== null) {
        heyOgSideStart($views);
    }

    return heySvPremiumTiers(heySvCollectAccountAddresses($page, $items), $now);
}

/**
 * helpers/supabase/postViewCounts.ts: post_view_counts for these posts, as the
 * Views chip shows them. From the copy a post with no row has 0, so the browser
 * does not ask for it either.
 *
 * @param list<string> $ids
 * @return array<string, int>
 */
function heySvPostViewCounts(array $ids): array
{
    $ids = array_values(array_unique(array_filter($ids, static fn (string $id): bool => $id !== '')));
    $copied = heyCopyRead('views', $ids);

    if ($copied !== null) {
        return array_map(intval(...), $copied) + array_fill_keys($ids, 0);
    }

    $request = heySvPostViewCountsRequest($ids);
    $raw = $request === null ? null : heyOgSideRead($request);
    $rows = $raw === null ? null : json_decode($raw, true);
    $out = [];

    foreach (is_array($rows) ? $rows : [] as $row) {
        if (is_array($row) && is_string($row['post_id'] ?? null)) {
            $out[$row['post_id']] = max(0, (int) ($row['view_count'] ?? 0));
        }
    }

    return $out;
}

/** Views.tsx: the chip's count (DigitPopIn, like the other actions) when above zero. */
function heySvApplyViewCount(string $html, int $count): string
{
    if ($count <= 0) {
        return $html;
    }

    $label = heySvEscape(heySvActionCount($count));

    return preg_replace(
        '#(<button aria-haspopup="dialog"(?:(?!</button>).)*?<span class="t-digit-group[^"]*")></span>#s',
        '${1} title="' . $label . '">' . str_replace('$', '\\$', heySvDigits(heySvActionCount($count))) . '</span>',
        $html,
        1
    ) ?? $html;
}

/** Descriptive image alt text for Google Images SEO in the visible server view. */
function heySvApplyAttachmentAlt(string $html, array $post): string
{
    $target = ($post['__typename'] ?? '') === 'Repost' && is_array($post['repostOf'] ?? null) ? $post['repostOf'] : $post;
    $meta = is_array($target['metadata'] ?? null) ? $target['metadata'] : [];
    $explicit = trim((string) ($meta['image']['altTag'] ?? ($meta['attachments'][0]['altTag'] ?? '')));
    $content = trim(preg_replace('/\s+/u', ' ', function_exists('markdownToPlainText')
        ? markdownToPlainText((string) ($meta['content'] ?? ''))
        : strip_tags((string) ($meta['content'] ?? ''))) ?? '');
    $author = heySvAccount(is_array($target['author'] ?? null) ? $target['author'] : null)['name'] ?? '';

    $alt = $explicit !== '' ? $explicit : $content;
    if ($alt === '' && $author !== '') {
        $alt = $author;
    } elseif ($alt !== '' && $author !== '' && !str_contains(mb_strtolower($alt), mb_strtolower($author))) {
        $alt = $author . ' — ' . $alt;
    }
    if ($alt === '') {
        return $html;
    }
    if (mb_strlen($alt) > 120) {
        $alt = rtrim(mb_substr($alt, 0, 119)) . '…';
    }
    $escapedAlt = heySvEscape($alt);

    return preg_replace(
        '#(<img\b[^>]*?\balt=")[^"]*("[^>]*?(?:data-hey-attachment|object-contain|object-cover))#',
        '${1}' . str_replace(['\\', '$'], ['\\\\', '\\$'], $escapedAlt) . '${2}',
        $html
    ) ?? $html;
}

    /** The post a row's actions belong to (a repost acts on the original). */
function heySvRowPostId(array $item): string
{
    $target = ($item['__typename'] ?? '') === 'Repost' && is_array($item['repostOf'] ?? null) ? $item['repostOf'] : $item;

    return (string) ($target['id'] ?? '');
}

/**
 * Tokenized stocks a post's cashtags resolve to (resolveStockCashtag.ts
 * findStockCashtags), from the stored catalog only: the layer never waits on
 * the market. Null when no catalog is stored.
 */
function heySvPostStockCount(string $content): ?int
{
    if ($content === '' || !str_contains($content, '$')) {
        return 0;
    }

    static $catalog = false;

    if ($catalog === false) {
        $catalog = null;
        $file = __DIR__ . '/tokenizedStocks.inc.php';

        if (is_file($file)) {
            require_once $file;
        }

        if (function_exists('stockCacheRead')) {
            foreach (['catalog', 'catalog_picker'] as $key) {
                $stored = stockCacheRead($key, true);

                if (is_array($stored) && isset($stored['symbols'])) {
                    $catalog = $stored;
                    break;
                }
            }
        }
    }

    if (!is_array($catalog) || !function_exists('stockResolveCatalogToken')) {
        return null;
    }

    preg_match_all('/(?<=^|\s)\$([A-Za-z][A-Za-z0-9]{0,49})/u', $content, $matches);
    $seen = [];

    foreach ($matches[1] as $token) {
        $resolved = stockResolveCatalogToken($catalog, $token);
        $address = is_array($resolved) ? strtolower((string) ($resolved['contractAddress'] ?? $resolved['symbol'] ?? '')) : '';

        if ($address !== '') {
            $seen[$address] = true;
        }
    }

    return count($seen);
}

/**
 * TokenizedStockCardSkeleton's markup (also the capture's CSS probe). React
 * writes both files: src/components/Shared/TokenizedStock/serverOutline.test.tsx
 */
function heySvStockSkeleton(int $stocks): string
{
    static $skeletons = [];
    $file = $stocks > 1 ? 'serverViewStockTabsSkeleton.html' : 'serverViewStockSkeleton.html';

    return $skeletons[$file] ??= trim((string) @file_get_contents(__DIR__ . '/' . $file));
}

/**
 * TokenizedStockPostEmbed for a feed row with stock cashtags: the card is live
 * market data, so the layer holds TokenizedStockCardSkeleton in its place (what
 * React shows until the card loads), and the handoff waits for the card. A post
 * about several stocks has a row to pick from on top, so its own outline.
 */
function heySvMountStockSkeleton(string $html, array $item): string
{
    $target = ($item['__typename'] ?? '') === 'Repost' && is_array($item['repostOf'] ?? null) ? $item['repostOf'] : $item;

    $stocks = heySvPostStockCount((string) ($target['metadata']['content'] ?? ''));

    if ($stocks === null || $stocks < 1) {
        return $html;
    }

    $bar = strpos($html, '<span class="@container mt-0 block w-full');

    if ($bar === false) {
        return $html;
    }

    $skeleton = heySvStockSkeleton($stocks);

    if ($skeleton === '') {
        return $html;
    }

    // PostBody ends with the embed; the action bar follows it.
    $close = strrpos(substr($html, 0, $bar), '</div>');

    return $close === false ? $html : substr_replace($html, $skeleton, $close, 0);
}

/**
 * Row templates are stored by shape, with the loading hints of the place they
 * were captured in: the first picture on screen came out `lazy` while pictures
 * far below it asked for high priority and took its bandwidth. Hints belong to
 * the order of this page, so they are set here: the first post picture loads
 * first, the rest wait until they are near the screen.
 */
function heySvPrioritizeRowImages(string $rows, bool $firstIsHero): string
{
    $hero = $firstIsHero;

    return preg_replace_callback(
        '#<img\b[^>]*>#',
        static function (array $match) use (&$hero): string {
            $tag = $match[0];

            // Attachments and link covers only: avatars and icons keep theirs.
            $isAttachment = str_contains($tag, 'cursor-pointer') && str_contains($tag, 'max-h-none');
            $isCover = str_contains($tag, 'referrerpolicy="no-referrer"') && !str_contains($tag, 'aria-hidden');

            if (!$isAttachment && !$isCover) {
                return $tag;
            }

            // Captured as the first picture: it has one fixed URL instead of
            // the candidates every other row offers.
            if (
                $isAttachment
                && !str_contains($tag, ' srcset=')
                && preg_match('# src="([^"]*/)tr:w-(?:780|1000),f-auto,q-85(/[^"]*)"#', $tag, $src) === 1
            ) {
                $tag = str_replace(
                    '<img',
                    '<img sizes="(max-width: 640px) 195px, 577px" srcset="'
                        . $src[1] . 'tr:w-780,f-auto,q-85' . $src[2] . ' 780w, '
                        . $src[1] . 'tr:w-1000,f-auto,q-85' . $src[2] . ' 1000w"',
                    $tag
                );
            }

            $tag = preg_replace('# (?:loading|fetchpriority|decoding)="[^"]*"#', '', $tag) ?? $tag;
            $hints = $hero
                ? ' decoding="sync" fetchpriority="high" loading="eager"'
                : ' decoding="async" loading="lazy"';
            $hero = false;

            return str_replace('<img', '<img' . $hints, $tag);
        },
        $rows
    ) ?? $rows;
}

/**
 * The answers this page was drawn from, for the browser's Apollo cache
 * (src/helpers/serverResponses.ts): the queries are the app's own
 * (queries.json), so React starts with the data instead of asking again.
 *
 * @param list<array{0:string,1:array,2:mixed}> $answers operation, request, data
 */
function heySvSeedResponses(array $context, array $answers): void
{
    $kept = [];

    foreach ($answers as [$operation, $request, $data]) {
        if (is_array($data) && $data !== []) {
            $kept[] = ['d' => $data, 'o' => $operation, 'r' => $request];
        }
    }

    if ($kept !== []) {
        $context['slots']->seed['r'] = ['at' => (int) $context['now'] * 1000, 'q' => $kept];
    }
}

/** src/helpers/linkPreviewSeed.ts builds the same key. */
function heySvLinkPreviewKey(string $url): string
{
    $parts = parse_url($url);
    $host = strtolower((string) ($parts['host'] ?? ''));
    $query = (string) ($parts['query'] ?? '');

    return $host . rtrim((string) ($parts['path'] ?? ''), '/') . ($query === '' ? '' : '?' . $query);
}

/**
 * Link cards of the posts in the document, from the unfurl store only: this
 * must never fetch. The browser asked /unfurl once per link before; a link
 * nobody has opened yet still goes that way and is stored for the next reader.
 *
 * @param list<mixed> $rows posts, or feed rows holding them
 * @return array<string, array<string, string>|null> null = known to have no card
 */
function heySvLinkPreviews(array $rows): array
{
    $links = [];
    $collect = static function (mixed $node, int $depth) use (&$collect, &$links): void {
        if (!is_array($node) || $depth > 6) {
            return;
        }

        if (is_array($node['metadata'] ?? null)) {
            $link = $node['metadata']['sharingLink'] ?? null;
            $text = (is_string($link) ? $link . ' ' : '')
                . (is_string($node['metadata']['content'] ?? null) ? $node['metadata']['content'] : '');

            if (preg_match('~https?://[^\s<>"\')\]]+~i', $text, $match) === 1) {
                $links[rtrim($match[0], '.,;:!?')] = true;
            }
        }

        foreach (['primary', 'post', 'repostOf', 'quoteOf', 'commentOn', 'root'] as $key) {
            $collect($node[$key] ?? null, $depth + 1);
        }
    };

    foreach ($rows as $row) {
        $collect($row, 0);
    }

    $previews = [];

    foreach (array_slice(array_keys($links), 0, HEY_SV_LINK_PREVIEW_LIMIT) as $link) {
        $url = normalizeUnfurlTargetUrl((string) $link);
        $cached = $url === null ? null : readUnfurlCache($url);

        if ($cached === null || !unfurlCachedPayloadIsUsable($cached)) {
            continue;
        }

        $payload = is_array($cached['payload'] ?? null) ? $cached['payload'] : null;

        if ($payload === null) {
            if (($cached['kind'] ?? '') === 'missing') {
                $previews[heySvLinkPreviewKey((string) $link)] = null;
            }

            continue;
        }

        $card = [];

        foreach (['title', 'description', 'thumbnail_url', 'provider_name'] as $field) {
            if (is_string($payload[$field] ?? null) && $payload[$field] !== '') {
                $card[$field] = $field === 'description'
                    ? mb_substr($payload[$field], 0, 400)
                    : $payload[$field];
            }
        }

        $previews[heySvLinkPreviewKey((string) $link)] = $card;
    }

    return $previews;
}

/**
 * Fill page, rows and lists of one template.
 *
 * @param list<array> $items feed rows
 * @param array<string, list<array>> $lists list source operation → items
 */
function heySvRender(array $template, array $page, array $items, array $lists, array $context, ?array $siblings = null): string
{
    $context['titles'] = $template['actionTitles'] ?? [];
    $rows = '';

    $rowContext = $context;
    $rowContext['feedRow'] = !empty($template['feedRows']);
    $locale = (string) ($context['locale'] ?? 'en');
    $route = !empty($template['feedRows']) ? 'profile' : 'post';
    $tier = (string) ($context['tier'] ?? heySvTier());
    $views = heySvPostViewCounts(heySvShownPostIds($page, $items));
    if ($views !== [] && ($context['slots'] ?? null) instanceof HeySvSlots) {
        $context['slots']->seed['v'] = $views;
    }

    if (($context['slots'] ?? null) instanceof HeySvSlots) {
        $previews = heySvLinkPreviews(array_merge($items, [$page['post'] ?? null]));

        if ($previews !== []) {
            $context['slots']->seed['u'] = $previews;
        }

        $post = $page['post'] ?? null;

        if (is_array($post) && heySvPostImageCount($post) === 0 && ($post['metadata']['__typename'] ?? '') === 'TextOnlyMetadata') {
            unset($post['quoteOf'], $post['commentOn'], $post['root']);
            $card = array_values(heySvLinkPreviews([$post]))[0] ?? null;

            if (is_array($card) && isset($card['title']) && preg_match('#^https://#i', $card['thumbnail_url'] ?? '') === 1) {
                $context['slots']->cover = $card['thumbnail_url'];
            }
        }
    }

    $rowIndex = 0;

    foreach ($items as $item) {
        $row = heySvRowTemplate($template, heySvShapeKey($item), $locale, $route, $tier);

        // Rows keep their order: stop at the first shape with no template, so
        // the layer never shows a feed with a gap React would close.
        if (!is_string($row)) {
            break;
        }

        $filled = heySvFill($row, $item, $rowContext);

        $filled = heySvMountVideoPlayers(
            $filled,
            $item,
            (array) (heySvReadJson(heySvDir() . "/$locale/labels.json")['video'] ?? []),
            $tier
        );

        $filled = heySvApplyViewCount($filled, $views[heySvRowPostId($item)] ?? 0);
        $filled = heySvMountStockSkeleton($filled, $item);
        $filled = heySvApplyAttachmentAlt($filled, $item);

        if (!empty($item['__svPinned']) && is_array($template['pinned'] ?? null)) {
            $filled = heySvApplyPinned($filled, $template['pinned'], !empty($item['feed']['group']));
        }

        // Rows below the first screen are skipped by layout and paint until
        // they near the viewport (content-visibility, heySvLayer).
        if ($rowIndex++ >= HEY_SV_FIRST_SCREEN_ROWS) {
            $filled = preg_replace('/ data-feed-post-id="/', ' data-sv-late data-feed-post-id="', $filled, 1) ?? $filled;
        }

        $rows .= $filled;
    }

    $pageTemplate = (string) $template['page'];

    if ($siblings !== null && is_array($page['account'] ?? null)) {
        $addr = strtolower((string) ($page['account']['address'] ?? ''));
        $tier = (int) ($context['tiers'][$addr] ?? 0);
        $earningsWei = is_string($context['earningsWei'] ?? null) ? $context['earningsWei'] : null;
        $pageTemplate = heySvProfileOptionals($pageTemplate, $page['account'], $siblings, $tier, $earningsWei);
    }

    $pageHtml = heySvFill($pageTemplate, $page, $context);

    // The post page's own action bar (the rows bring their own counts).
    if (is_array($page['post'] ?? null)) {
        $pageHtml = heySvApplyViewCount($pageHtml, $views[(string) ($page['post']['id'] ?? '')] ?? 0);
        $pageHtml = heySvApplyAttachmentAlt($pageHtml, $page['post']);
    }

    // A page with its own hero (a profile cover, the post's picture) keeps it.
    $hasPageHero = preg_match('#<img\b(?=[^>]*\bfetchpriority="high")(?![^>]*/logo)[^>]*>#', $pageHtml) === 1;
    $rows = heySvPrioritizeRowImages($rows, !$hasPageHero);

    $html = str_replace('<!--hey:rows-->', $rows, $pageHtml);

    foreach ($template['lists'] ?? [] as $at => $list) {
        $out = '';

        foreach ($lists[$list['source'] ?? ''] ?? [] as $group) {
            $out .= heySvFill((string) $list['html'], ['group' => $group], $context);
        }

        $html = str_replace("<!--hey:list:$at-->", $out, $html);
    }

    return $html;
}

/**
 * @param list<array|null> $responses every Lens `data` the page used
 */
function heySvMerge(array $value, array $responses): array
{
    return heySvMergePosts($value, heySvIndexPosts(array_values(array_filter($responses, 'is_array'))));
}

/**
 * The account a profile view draws, asked once per render: profile.php starts
 * the question next to its own (heySvProfileStart).
 */
function heySvProfileAccount(string $username): ?array
{
    static $accounts = [];

    if (!array_key_exists($username, $accounts)) {
        $query = heySvQuery('Account');
        $account = $query === null
            ? null
            : (graphqlFetch($query, heySvAccountVariables($username))['account'] ?? null);
        $accounts[$username] = is_array($account) && !empty($account['address']) ? $account : null;
    }

    return $accounts[$username];
}

/** @return array{request: array{username: array{localName: string}}} */
function heySvAccountVariables(string $username): array
{
    return ['request' => ['username' => ['localName' => $username]]];
}

/**
 * What a profile view asks once it knows the account, but for the pinned post.
 *
 * @return list<array{query: string, variables: array<string, mixed>}>|null
 */
function heySvProfileRequests(array $account): ?array
{
    $queries = array_map('heySvQuery', ['AccountStats', 'FounderGroups', 'PostsFeedLite', 'AccountsBulk']);

    if (in_array(null, $queries, true)) {
        return null;
    }

    [$statsQuery, $groupsQuery, $postsQuery, $bulkQuery] = $queries;
    $address = (string) $account['address'];

    return [
        ['query' => $statsQuery, 'variables' => ['request' => ['account' => $address]]],
        ['query' => $groupsQuery, 'variables' => ['request' => [
            'filter' => ['managedBy' => ['address' => $address, 'includeOwners' => true]],
            'orderBy' => 'LATEST_FIRST',
            'pageSize' => 'FIFTY',
        ]]],
        ['query' => $postsQuery, 'variables' => ['request' => [
            'filter' => [
                'apps' => [HEY_SV_APP_ADDRESS],
                'postTypes' => ['ROOT', 'REPOST', 'QUOTE'],
                'authors' => [$address],
            ],
            'pageSize' => 'TEN',
        ]]],
        ['query' => $bulkQuery, 'variables' => ['request' => ['ownedBy' => [(string) ($account['owner'] ?? '')]]]],
    ];
}

/** profile.php is about to ask Lens for the account: the view's own question goes with it. */
function heySvProfileStart(string $username): void
{
    $query = heySvEnabled(heySvLocale(), 'profile') ? heySvQuery('Account') : null;

    if ($query !== null) {
        graphqlAhead($query, heySvAccountVariables($username));
    }
}

/** The profile exists: what its view asks next travels with profile.php's next questions. */
function heySvProfileContinue(string $username): void
{
    if (!heySvEnabled(heySvLocale(), 'profile')) {
        return;
    }

    try {
        $account = heySvProfileAccount($username);
    } catch (Throwable) {
        return;
    }

    $requests = $account === null ? null : heySvProfileRequests($account);

    if ($requests !== null) {
        graphqlAheadAll($requests);
        heySvAuthorPayoutAhead((string) $account['address']);
        heySvPinnedPostAhead((string) $account['address']);
    }
}

/** The profile page; null when Lens or the template is not available. */
function heySvProfile(string $locale, string $username): ?array
{
    $route = 'profile';
    $template = heySvReadJson(heySvDir() . "/$locale/$route-" . heySvTier() . '.json');
    $postQuery = heySvQuery('Post');

    if ($template === null || $postQuery === null) {
        return null;
    }

    $template = heySvPatchSidebar($template, $locale, heySvReadJson(heySvDir() . "/$locale/intl.json") ?? []);

    try {
        $account = heySvProfileAccount($username);
        $requests = $account === null ? null : heySvProfileRequests($account);

        if ($requests === null) {
            return null;
        }

        $address = (string) $account['address'];
        // The list and the totals do not depend on the pinned post: they travel
        // while its id is read.
        graphqlAheadAll($requests);
        heySvAuthorPayoutAhead($address);
        heySvPinnedPostAhead($address);
        $pinnedId = heySvPinnedPostId($address);
        $pinnedRequest = $pinnedId === null
            ? null
            : ['query' => $postQuery, 'variables' => ['request' => ['post' => $pinnedId]]];

        if ($pinnedRequest !== null) {
            graphqlAheadAll([$pinnedRequest]);
        }

        $settled = graphqlFetchAllSettled($requests);

        if ($pinnedRequest !== null) {
            $requests[] = $pinnedRequest;
            $settled[] = graphqlFetchAllSettled([$pinnedRequest])[0] ?? null;
        }

        [$stats, $groups, $posts, $bulk] = $settled;
        $pinnedData = $pinnedId !== null ? ($settled[4] ?? null) : null;
    } catch (Throwable) {
        return null;
    }

    $context = heySvContext($locale);
    $page = ['account' => $account];

    foreach (heySvExtraAccounts($template['extras'] ?? []) as $key => $extra) {
        $page['?' . $key] = $extra;
    }

    $responses = [['account' => $account], $stats, $groups, $posts, $pinnedData];
    $page = heySvMerge($page, $responses);
    $items = heySvMerge(
        heySvPrependPinned($posts['posts']['items'] ?? [], is_array($pinnedData['post'] ?? null) ? $pinnedData['post'] : null),
        $responses
    );
    $context['tiers'] = heySvTiersAndViews($page, $items, (int) $context['now']);
    $context['earningsWei'] = heySvAuthorPayoutTotalWei($address, (int) $context['now']);
    $seed = [];
    if ($context['tiers'] !== []) {
        $seed['p'] = $context['tiers'];
    }
    if (is_string($context['earningsWei']) && $context['earningsWei'] !== '') {
        $seed['e'] = [strtolower($address) => $context['earningsWei']];
    }
    if ($pinnedId !== null) {
        $seed['pin'] = [strtolower($address) => $pinnedId];
    }
    if ($seed !== []) {
        $context['slots']->seed = array_merge($context['slots']->seed, $seed);
    }
    $answers = [['Account', ['username' => ['localName' => $username]], ['account' => $account]]];
    foreach (['AccountStats', 'FounderGroups', 'PostsFeedLite', 'AccountsBulk', 'Post'] as $index => $operation) {
        if (isset($requests[$index])) {
            $answers[] = [$operation, $requests[$index]['variables']['request'], $settled[$index] ?? null];
        }
    }
    heySvSeedResponses($context, $answers);
    $context['counts'] = [
        'followers' => $stats['accountStats']['graphFollowStats']['followers'] ?? 0,
        'following' => $stats['accountStats']['graphFollowStats']['following'] ?? 0,
        'posts' => $stats['accountStats']['feedStats']['posts'] ?? 0,
    ];
    $founders = heySvFounderGroups(
        $groups['groups']['items'] ?? [],
        $address,
        heySvReadJson(heySvDir() . '/hidden-groups.json') ?? [],
        $context['catalog'],
        $locale
    );

    return [
        'html' => heySvRender($template, $page, $items, ['FounderGroups' => $founders], $context, array_values(array_filter(
            $bulk['accountsBulk'] ?? [],
            static fn (mixed $other): bool => is_array($other)
                && strtolower((string) ($other['address'] ?? '')) !== strtolower($address)
        ))),
        'locale' => $locale,
        'slots' => $context['slots'],
        'template' => $template,
    ];
}

/** Collect unique image attachment URLs on a post (mirrors Attachments.tsx imageItems). */
function heySvPostImageItems(array $post): array
{
    $meta = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];
    $type = (string) ($meta['__typename'] ?? '');

    if ($type === 'VideoMetadata' || $type === 'AudioMetadata') {
        return [];
    }

    $items = [];
    $seen = [];

    if ($type === 'ImageMetadata') {
        $uri = is_string($meta['image']['item'] ?? null) ? heySvSanitizeStorageUrl($meta['image']['item']) : '';
        if ($uri !== '') {
            $seen[$uri] = true;
            $items[] = [
                'alt' => trim((string) ($meta['image']['altTag'] ?? '')),
                'uri' => $uri,
            ];
        }
    }

    foreach ((array) ($meta['attachments'] ?? []) as $att) {
        if (!is_array($att) || ($att['__typename'] ?? '') !== 'MediaImage') {
            continue;
        }
        $uri = is_string($att['item'] ?? null) ? heySvSanitizeStorageUrl($att['item']) : '';
        if ($uri !== '' && !isset($seen[$uri])) {
            $seen[$uri] = true;
            $items[] = [
                'alt' => trim((string) ($att['altTag'] ?? '')),
                'uri' => $uri,
            ];
        }
    }

    return array_slice($items, 0, 10);
}

/** Count image attachments on a post (mirrors Attachments.tsx imageItems). */
function heySvPostImageCount(array $post): int
{
    return count(heySvPostImageItems($post));
}

/** Build React-matched resting video player HTML for a VideoMetadata post detail page. */
function heySvPostVideoHtml(array $post, array $labels, string $tier): ?string
{
    static $template = null;
    $template ??= (string) @file_get_contents(__DIR__ . '/serverViewVideoPlayer.html');

    if ($template === '') {
        return null;
    }

    $meta = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];
    $videoUrl = is_string($meta['video']['item'] ?? null) ? heySvSanitizeStorageUrl($meta['video']['item']) : '';
    $coverRaw = is_string($meta['video']['cover'] ?? null) ? heySvSanitizeStorageUrl($meta['video']['cover']) : '';

    if ($videoUrl === '' || preg_match('#^https?://#i', $videoUrl) !== 1) {
        return null;
    }

    $posterTransform = $tier === 'mobile' ? 'tr:w-780,f-auto,q-85' : 'tr:w-1000,f-auto,q-85';
    $poster = $coverRaw !== '' ? heySvImageKit($coverRaw, $posterTransform) : '';
    $duration = (int) round((float) ($meta['video']['duration'] ?? 0));
    $time = '0:00 / ' . heySvVideoClock($duration);
    $player = strtr($template, [
        '{{ratio}}' => '16 / 9',
        '{{poster}}' => heySvEscape($poster),
        '{{srcAttr}}' => ' src="' . heySvEscape($videoUrl) . '"',
        '{{valuetext}}' => "0 seconds of $duration seconds",
        '{{duration}}' => (string) $duration,
        '{{time}}' => $time,
        '{{play}}' => heySvEscape((string) ($labels['play'] ?? '')),
        '{{seek}}' => heySvEscape((string) ($labels['seek'] ?? '')),
        '{{mute}}' => heySvEscape((string) ($labels['mute'] ?? '')),
        '{{reels}}' => heySvEscape((string) ($labels['reels'] ?? '')),
    ]);

    return '<div class=""><div class="mt-3"><div class="overflow-hidden rounded-card border border-border-default bg-surface-inset w-full">'
        . $player . '</div></div></div>';
}

/** Build React-matched multi-image attachment grid for 2..10 images on a post detail page. */
function heySvPostMultiImageHtml(array $images, string $tier): string
{
    $count = count($images);
    $transform = $tier === 'mobile' ? 'tr:w-780,f-auto,q-85' : 'tr:w-1000,f-auto,q-85';
    $gridCols = $count === 2 ? 'grid-cols-2 grid-rows-1' : 'grid-cols-2 grid-rows-2';
    $cells = '';

    foreach (array_slice($images, 0, 4) as $index => $img) {
        $src = heySvImageKit($img['uri'], $transform);
        $alt = $img['alt'] !== '' ? $img['alt'] : 'Post attachment';
        $span = ($count === 3 && $index === 0) ? ' row-span-2' : '';
        $cells .= '<button aria-label="' . heySvEscape($alt) . '" class="relative h-full min-h-0 w-full min-w-0 cursor-pointer self-stretch overflow-hidden border-0 bg-transparent p-0 text-left' . $span . '" type="button">'
            . '<div class="relative isolate h-full min-h-0 overflow-hidden w-full" style="aspect-ratio: 1 / 1;">'
            . '<img alt="' . heySvEscape($alt) . '" class="relative z-local block size-full cursor-pointer object-cover opacity-100" decoding="async" loading="' . ($index === 0 ? 'eager' : 'lazy') . '" src="' . heySvEscape($src) . '">'
            . '</div></button>';
    }

    return '<div class=""><div class="mt-3"><div class="overflow-hidden ring-1 ring-inset ring-black/5 dark:ring-white/10 bg-surface-inset rounded-card border border-border-default w-full">{{frame:post:x}}<div class="grid h-full min-h-0 w-full gap-0.5 '
        . $gridCols . '">' . $cells . '</div></div></div></div>';
}

/** Build React-matched quoted post card for Quote posts on the post detail page. */
function heySvPostQuoteCardHtml(array $quote): string
{
    if (!empty($quote['isDeleted']) || !is_array($quote['author'] ?? null)) {
        return '';
    }

    $account = heySvAccount($quote['author']);
    $avatar = heySvAvatar($quote['author'], 'tr:w-100,h-100,f-webp,q-100');
    $slug = trim((string) ($quote['slug'] ?? ''));
    $href = $slug !== '' ? '/posts/' . $slug : '#';
    $content = trim((string) ($quote['metadata']['content'] ?? ''));
    $plain = $content !== '' ? (function_exists('markdownToPlainText') ? markdownToPlainText($content) : strip_tags($content)) : '';
    if (mb_strlen($plain) > 280) {
        $plain = rtrim(mb_substr($plain, 0, 279)) . '…';
    }
    $quoteImages = heySvPostImageItems($quote);
    $imgHtml = '';
    if ($quoteImages !== []) {
        $src = heySvImageKit($quoteImages[0]['uri'], 'tr:w-780,f-auto,q-85');
        $imgHtml = '<div class="mt-2 overflow-hidden rounded-card border border-border-default bg-surface-inset"><img alt="'
            . heySvEscape($quoteImages[0]['alt'] !== '' ? $quoteImages[0]['alt'] : $account['name'])
            . '" class="block max-h-72 w-full object-cover" decoding="async" loading="lazy" src="' . heySvEscape($src) . '"></div>';
    }

    $quoteHandle = ltrim(trim((string) ($account['username'] ?? ($quote['author']['username']['localName'] ?? ''))), '@');

    return '<div class="mt-3 cursor-auto rounded-card border border-border-default bg-surface-raised shadow-none">'
        . '<a class="block p-3 no-underline" href="' . heySvEscape($href) . '">'
        . '<div class="flex items-center gap-2">'
        . '<img alt="" class="size-5 rounded-avatar border border-border-default object-cover" decoding="async" loading="lazy" src="' . heySvEscape($avatar) . '">'
        . '<span class="truncate font-bold text-sm text-text-primary">' . heySvEscape((string) ($account['name'] ?? '')) . '</span>'
        . ($quoteHandle !== '' ? '<span class="truncate text-xs text-text-secondary">@' . heySvEscape($quoteHandle) . '</span>' : '')
        . '</div>'
        . ($plain !== '' ? '<div class="mt-1.5 text-sm text-text-primary break-words whitespace-pre-line">' . heySvEscape($plain) . '</div>' : '')
        . $imgHtml
        . '</a></div>';
}

/**
 * Adapt the captured post-detail template (captured on a nested image reply in
 * a group) to the actual post's shape: root post vs direct reply vs nested
 * reply, with/without group, and single-image / multi-image / video / quote /
 * text-only. Returns null only for unsupported exotic types.
 */
function heySvPostOptionals(string $pageHtml, array $post, array $videoLabels = [], string $tier = 'desktop', string $detailFrame = ''): ?string
{
    $meta = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];
    $type = (string) ($meta['__typename'] ?? '');

    if (
        !empty($meta['contentWarning'])
        || in_array($type, [
            'AudioMetadata',
            'LivestreamMetadata',
            'EventMetadata',
            'CheckingInMetadata',
            'MintMetadata',
            'StoryMetadata',
            'ThreeDMetadata',
            'TransactionMetadata',
            'SpaceMetadata',
        ], true)
    ) {
        return null;
    }

    $isVideo = $type === 'VideoMetadata';
    $images = heySvPostImageItems($post);
    $imageCount = count($images);

    if (!$isVideo && $imageCount === 0 && $type === 'LinkMetadata') {
        return null;
    }

    $videoHtml = $isVideo ? heySvPostVideoHtml($post, $videoLabels, $tier) : null;
    if ($isVideo && $videoHtml === null) {
        return null;
    }

    $hasGroup = is_array($post['feed']['group'] ?? null) && !empty($post['feed']['group']['address']);
    $commentOn = is_array($post['commentOn'] ?? null) ? $post['commentOn'] : null;
    $root = is_array($post['root'] ?? null) ? $post['root'] : null;
    $isReply = $commentOn !== null;
    $hasDistinctRoot = $isReply && $root !== null && (string) ($root['id'] ?? '') !== (string) ($commentOn['id'] ?? '');

    // Locate the ancestor wrapper `<div><article>root</article><article>commentOn</article></div>`
    // immediately inside the outer `<article ... style="view-transition-name: post-{{raw:post.id}};">`.
    $ancestorPattern = '#(<article\b[^>]*view-transition-name:\s*post-\{\{raw:post\.id\}\}[^>]*>)(<div><article\b[\s\S]*?</article><article\b[\s\S]*?</article></div>)#';

    if (preg_match($ancestorPattern, $pageHtml, $match, PREG_OFFSET_CAPTURE) === 1) {
        $outerOpen = $match[1][0];
        $ancestors = $match[2][0];
        $replacement = $ancestors;

        if (!$isReply) {
            // Root post: drop both ancestor articles. If posted in a group,
            // keep the localized PostContextRow ("Posted in ...") at the top.
            $contextRow = '';
            if ($hasGroup && preg_match('#<div class="group/context\b[^>]*>[\s\S]*?</a></div>#', $ancestors, $ctx) === 1) {
                $contextRow = $ctx[0];
            }
            $replacement = $contextRow;
        } elseif (!$hasDistinctRoot) {
            // Direct reply to root: drop the extra `post.root` article, keep `post.commentOn`.
            $replacement = preg_replace('#^<div><article\b[\s\S]*?</article>#', '<div>', $ancestors, 1) ?? $ancestors;
            if (!$hasGroup) {
                $replacement = preg_replace('#<div class="group/context\b[^>]*>[\s\S]*?</a></div>#', '', $replacement, 1) ?? $replacement;
            }
        } else {
            // Nested reply: keep both ancestors, but strip root's image block if root has no image.
            if (!$hasGroup) {
                $replacement = preg_replace('#<div class="group/context\b[^>]*>[\s\S]*?</a></div>#', '', $replacement, 1) ?? $replacement;
            }
            if (heySvPostImageCount($root) === 0) {
                $replacement = preg_replace(
                    '#<div class=""><div class="mt-3">[\s\S]*?\{\{frame:post\.root:x\}\}[\s\S]*?</div></button></div></div></div></div>#',
                    '',
                    $replacement,
                    1
                ) ?? $replacement;
            }
        }

        $pageHtml = substr_replace(
            $pageHtml,
            $outerOpen . $replacement,
            $match[0][1],
            strlen($match[0][0])
        );
    }

    // Root post without group: DETAIL_POST_FRAME_CLASS (from the template file,
    // which reads it from the app) and no `mt-0.5` on the inner row.
    if (!$isReply && !$hasGroup) {
        if ($detailFrame !== '') {
            $pageHtml = preg_replace(
                '#(<article\b[^>]*\bclass=")[^"]*("[^>]*view-transition-name:\s*post-\{\{raw:post\.id\}\})#',
                '${1}' . $detailFrame . '${2}',
                $pageHtml,
                1
            ) ?? $pageHtml;
        }
        $pageHtml = preg_replace(
            '#flex items-start gap-x-3 overflow-visible mt-0\.5#',
            'flex items-start gap-x-3 overflow-visible',
            $pageHtml,
            1
        ) ?? $pageHtml;
    }

    $quoteHtml = is_array($post['quoteOf'] ?? null) ? heySvPostQuoteCardHtml($post['quoteOf']) : '';
    $attachmentPattern = '#<div class=""><div class="mt-3">[\s\S]*?\{\{frame:post:x\}\}[\s\S]*?</div></button></div></div></div></div>#';

    if ($isVideo && $videoHtml !== null) {
        $pageHtml = preg_replace(
            $attachmentPattern,
            str_replace(['\\', '$'], ['\\\\', '\\$'], $videoHtml . $quoteHtml),
            $pageHtml,
            1
        ) ?? $pageHtml;
    } elseif ($imageCount > 1) {
        $gridHtml = heySvPostMultiImageHtml($images, $tier);
        $pageHtml = preg_replace(
            $attachmentPattern,
            str_replace(['\\', '$'], ['\\\\', '\\$'], $gridHtml . $quoteHtml),
            $pageHtml,
            1
        ) ?? $pageHtml;
    } elseif ($imageCount === 0) {
        $pageHtml = preg_replace(
            $attachmentPattern,
            str_replace(['\\', '$'], ['\\\\', '\\$'], $quoteHtml),
            $pageHtml,
            1
        ) ?? $pageHtml;
    } elseif ($quoteHtml !== '') {
        $pageHtml = preg_replace(
            $attachmentPattern,
            '$0' . str_replace(['\\', '$'], ['\\\\', '\\$'], $quoteHtml),
            $pageHtml,
            1
        ) ?? $pageHtml;
    }

    return $pageHtml;
}

/**
 * The answer a post view is drawn from, asked once per render: post.php starts
 * the question next to its own (heySvPostStart).
 *
 * @return array<string, mixed>
 */
function heySvPostAnswer(string $slug): array
{
    static $answers = [];

    return $answers[$slug] ??= graphqlFetch((string) heySvQuery('Post'), ['request' => ['post' => $slug]]);
}

/** The post itself: a repost shows its original, a deleted post nothing. */
function heySvPostTarget(array $answer): ?array
{
    $post = $answer['post'] ?? null;

    if (is_array($post) && ($post['__typename'] ?? '') === 'Repost' && is_array($post['repostOf'] ?? null)) {
        $post = $post['repostOf'];
    }

    return is_array($post) && ($post['__typename'] ?? '') === 'Post' && empty($post['isDeleted']) ? $post : null;
}

/**
 * What a post view asks once it knows the post.
 *
 * @return array{firstComments: int, related: ?int, requests: list<array{query: string, variables: array<string, mixed>}>}|null
 */
function heySvPostRequests(array $post, string $slug): ?array
{
    $queries = array_map('heySvQuery', ['Post', 'PostReferences', 'Account']);

    if (in_array(null, $queries, true)) {
        return null;
    }

    [$postQuery, $referencesQuery, $accountQuery] = $queries;
    $rootSlug = (string) ($post['root']['slug'] ?? '');
    $postsQuery = heySvQuery('PostsFeedLite');
    $groupFeedAddr = is_array($post['feed']['group'] ?? null)
        ? trim((string) ($post['feed']['address'] ?? ''))
        : '';
    $authorAddrForRelated = trim((string) ($post['author']['address'] ?? ''));
    $requests = [
        ['query' => $referencesQuery, 'variables' => ['request' => [
            'pageSize' => 'FIFTY',
            'referencedPost' => (string) $post['id'],
            'referenceTypes' => ['COMMENT_ON'],
            'relevancyFilter' => 'RELEVANT',
            'visibilityFilter' => 'VISIBLE',
        ]]],
        ['query' => $accountQuery, 'variables' => heySvAccountVariables(
            (string) ($post['author']['username']['localName'] ?? '')
        )],
    ];

    $related = null;
    if ($postsQuery !== null && ($groupFeedAddr !== '' || $authorAddrForRelated !== '')) {
        $related = count($requests);
        $filter = $groupFeedAddr !== ''
            ? ['feeds' => [['feed' => $groupFeedAddr]], 'postTypes' => ['ROOT', 'QUOTE']]
            : ['apps' => [HEY_SV_APP_ADDRESS], 'authors' => [$authorAddrForRelated], 'postTypes' => ['ROOT', 'QUOTE']];
        $requests[] = ['query' => $postsQuery, 'variables' => ['request' => [
            'filter' => $filter,
            'pageSize' => 'TEN',
        ]]];
    }

    if ($rootSlug !== '' && $rootSlug !== $slug) {
        $requests[] = ['query' => $postQuery, 'variables' => ['request' => ['post' => $rootSlug]]];
    }

    // The browser's own first page (helpers/buildPostCommentsRequest).
    $firstComments = $requests[0]['variables']['request'];
    $firstComments['pageSize'] = 'TEN';
    $requests[] = ['query' => $referencesQuery, 'variables' => ['request' => $firstComments]];

    return ['firstComments' => count($requests) - 1, 'related' => $related, 'requests' => $requests];
}

/** post.php is about to ask Lens for the post: the view's own question goes with it. */
function heySvPostStart(string $slug): void
{
    $query = heySvEnabled(heySvLocale(), 'post') ? heySvQuery('Post') : null;

    if ($query !== null) {
        graphqlAhead($query, ['request' => ['post' => $slug]]);
    }
}

/** The post can be shown: what its view asks next travels with post.php's next questions. */
function heySvPostContinue(string $slug): void
{
    if (!heySvEnabled(heySvLocale(), 'post') || heySvQuery('Post') === null) {
        return;
    }

    try {
        $post = heySvPostTarget(heySvPostAnswer($slug));
    } catch (Throwable) {
        return;
    }

    $next = $post === null ? null : heySvPostRequests($post, $slug);

    if ($next !== null) {
        graphqlAheadAll($next['requests']);
        heySvAuthorPayoutAhead((string) ($post['author']['address'] ?? ''));
    }
}

/**
 * Draws the post's layer now instead of on the way out, for a caller that still
 * waits for a slow answer of its own. heySvResponseAttach() finds it stored.
 */
function heySvPostDraw(string $slug): void
{
    $locale = heySvLocale();

    if (!heySvEnabled($locale, 'post')) {
        return;
    }

    $template = heySvReadJson(heySvDir() . "/$locale/post-" . heySvTier() . '.json');
    $cacheKey = heySvLayerCacheKey('post', strtolower($slug), $locale, $template);

    if (heyOgCacheReadHtml($cacheKey, heyOgCacheBucketTtl('sv_view'), false) !== null) {
        return;
    }

    try {
        $layer = heySvBuildLayer('post', $slug, $locale, null);
    } catch (Throwable $error) {
        error_log('[hey-sv] ' . $error->getMessage());

        return;
    }

    if ($layer !== null) {
        heySvStoreLayer($cacheKey, $layer, 'post');
    }
}

/** The post page; null for posts the template does not cover. */
function heySvPost(string $locale, string $slug): ?array
{
    $route = 'post';
    $template = heySvReadJson(heySvDir() . "/$locale/$route-" . heySvTier() . '.json');

    if ($template === null || heySvQuery('Post') === null) {
        return null;
    }

    $template = heySvPatchSidebar($template, $locale, heySvReadJson(heySvDir() . "/$locale/intl.json") ?? []);

    try {
        $postData = heySvPostAnswer($slug);
        $post = heySvPostTarget($postData);
        $next = $post === null ? null : heySvPostRequests($post, $slug);

        if ($next === null) {
            return null;
        }

        ['firstComments' => $firstCommentsIndex, 'related' => $relatedReqIndex, 'requests' => $requests] = $next;
        $firstComments = $requests[$firstCommentsIndex]['variables']['request'];
        $rootSlug = (string) ($post['root']['slug'] ?? '');
        // Before the template is adapted: that is work the answers can use.
        graphqlAheadAll($requests);
        heySvAuthorPayoutAhead((string) ($post['author']['address'] ?? ''));

        $videoLabels = (array) (heySvReadJson(heySvDir() . "/$locale/labels.json")['video'] ?? []);
        $adaptedPage = heySvPostOptionals((string) ($template['page'] ?? ''), $post, $videoLabels, heySvTier(), (string) ($template['detailFrame'] ?? ''));

        if ($adaptedPage === null) {
            return null;
        }

        $template['page'] = $adaptedPage;

        $settled = graphqlFetchAllSettled($requests);
    } catch (Throwable) {
        return null;
    }

    $context = heySvContext($locale);
    heySvSeedResponses($context, [
        ['Post', ['post' => $slug], $postData],
        ['PostReferences', $firstComments, $settled[$firstCommentsIndex] ?? null],
        ...($rootSlug !== '' && $rootSlug !== $slug
            ? [['Post', ['post' => $rootSlug], $settled[$firstCommentsIndex - 1] ?? null]]
            : []),
    ]);
    $page = ['post' => $post];

    foreach (heySvExtraAccounts($template['extras'] ?? []) as $key => $extra) {
        $page['?' . $key] = $extra;
    }

    $responses = array_merge([['post' => $post]], $settled);
    $page = heySvMerge($page, $responses);
    $items = heySvMerge($settled[0]['postReferences']['items'] ?? [], $responses);
    // Surface highest-engagement answers first (mirrors post.php JSON-LD & Reddit).
    usort(
        $items,
        static function (mixed $a, mixed $b): int {
            $sa = is_array($a) && is_array($a['stats'] ?? null) ? $a['stats'] : [];
            $sb = is_array($b) && is_array($b['stats'] ?? null) ? $b['stats'] : [];
            $scoreA = ((int) ($sa['upvotes'] ?? 0)) * 2 + ((int) ($sa['comments'] ?? 0)) * 3;
            $scoreB = ((int) ($sb['upvotes'] ?? 0)) * 2 + ((int) ($sb['comments'] ?? 0)) * 3;
            return $scoreB <=> $scoreA;
        }
    );
    // React lists its first page in the API's order: the same comments go
    // first here too, or they would trade places when it takes over.
    $firstOrder = array_flip(array_map(
        static fn (mixed $item): string => (string) ($item['id'] ?? ''),
        $settled[$firstCommentsIndex]['postReferences']['items'] ?? []
    ));
    $leading = [];
    $others = [];
    foreach ($items as $item) {
        $rank = $firstOrder[(string) ($item['id'] ?? '')] ?? null;
        if ($rank === null) {
            $others[] = $item;
        } else {
            $leading[$rank] = $item;
        }
    }
    ksort($leading);
    $items = array_slice([...array_values($leading), ...$others], 0, 25);
    $hasMoreComments = !empty($settled[0]['postReferences']['pageInfo']['next']);

    // Build related discussions internal-linking section (same community or author).
    $relatedItems = $relatedReqIndex !== null && is_array($settled[$relatedReqIndex]['posts']['items'] ?? null)
        ? $settled[$relatedReqIndex]['posts']['items']
        : [];
    $relatedLinksHtml = '';
    $relatedShown = 0;
    foreach ($relatedItems as $rel) {
        if (!is_array($rel) || !empty($rel['isDeleted'])) {
            continue;
        }
        $relSlug = trim((string) ($rel['slug'] ?? ''));
        if ($relSlug === '' || $relSlug === $slug) {
            continue;
        }
        $relRaw = trim((string) ($rel['metadata']['content'] ?? ($rel['metadata']['title'] ?? '')));
        $relPlain = $relRaw !== '' ? (function_exists('markdownToPlainText') ? markdownToPlainText($relRaw) : strip_tags($relRaw)) : '';
        if (mb_strlen($relPlain) < 20) {
            continue;
        }
        if (mb_strlen($relPlain) > 100) {
            $relPlain = rtrim(mb_substr($relPlain, 0, 99)) . '…';
        }
        $relAuthor = heySvAccount(is_array($rel['author'] ?? null) ? $rel['author'] : null)['name'] ?? '';
        $relatedLinksHtml .= '<li class="py-2.5"><a class="block text-sm font-medium text-text-primary hover:underline" href="/posts/' . heySvEscape($relSlug) . '">'
            . heySvEscape($relPlain) . '</a>'
            . ($relAuthor !== '' ? '<span class="mt-0.5 block text-xs text-text-secondary">' . heySvEscape($relAuthor) . '</span>' : '')
            . '</li>';
        if (++$relatedShown >= 5) {
            break;
        }
    }
    if ($relatedLinksHtml !== '') {
        $groupTitle = trim((string) ($post['feed']['group']['metadata']['name'] ?? ''));
        $sectionTitle = $groupTitle !== '' ? 'More in ' . $groupTitle : 'More from ' . (heySvAccount($post['author'] ?? null)['name'] ?? 'Hey');
        $relatedSection = '<nav aria-label="' . heySvEscape($sectionTitle) . '" class="border-t border-border-default bg-surface-raised px-5 py-4">'
            . '<h2 class="text-sm font-semibold text-text-primary">' . heySvEscape($sectionTitle) . '</h2>'
            . '<ul class="mt-2 divide-y divide-border-subtle">' . $relatedLinksHtml . '</ul></nav>';
        $template['page'] = str_replace('<!--hey:rows-->', '<!--hey:rows-->' . $relatedSection, (string) $template['page']);
    }

    // Replace the captured static main-post <time> with a dynamic fullPost slot
    // so runtime.ts formats the actual post timestamp in the viewer's locale/timezone.
    $postTimestamp = (string) ($post['timestamp'] ?? '');
    if ($postTimestamp !== '') {
        $timeIndex = count($context['slots']->t);
        $context['slots']->t[] = ['f' => 1, 's' => $postTimestamp, 'u' => ''];
        $template['page'] = preg_replace(
            '#<time class="tabular-nums" datetime="[^"]*" title="[^"]*">[^<]*</time>#',
            '<time class="tabular-nums" datetime="' . heySvEscape($postTimestamp) . '"><!--sv-t:' . $timeIndex . '--></time>',
            (string) $template['page'],
            1
        ) ?? (string) $template['page'];
    }

    // Hide "0 comments" count bar when there are no comments, and hide
    // "Show more comments" when there is no next page.
    if ($items === []) {
        $template['page'] = preg_replace(
            '#<div class="w-full [^"]*"><button[^>]*>\{\{stat:comments\}\}[^<]*</button></div>#',
            '',
            (string) $template['page'],
            1
        ) ?? (string) $template['page'];
    }
    if ($items === [] || !$hasMoreComments) {
        $template['page'] = preg_replace(
            '#<div class="[^"]*flex cursor-pointer items-center justify-center space-x-2\.5 p-5"><div>[^<]*</div><svg[\s\S]*?</svg></div>#',
            '',
            (string) $template['page'],
            1
        ) ?? (string) $template['page'];
    }
    $context['tiers'] = heySvTiersAndViews($page, $items, (int) $context['now']);
    // The post page has no profile of its own: earnings belong to its author.
    $authorAddr = (string) ($post['author']['address'] ?? '');
    $context['earningsWei'] = heySvAuthorPayoutTotalWei(
        $authorAddr,
        (int) $context['now']
    );
    $seed = [];
    if ($context['tiers'] !== []) {
        $seed['p'] = $context['tiers'];
    }
    if ($authorAddr !== '' && is_string($context['earningsWei']) && $context['earningsWei'] !== '') {
        $seed['e'] = [strtolower($authorAddr) => $context['earningsWei']];
    }
    if ($seed !== []) {
        $context['slots']->seed = array_merge($context['slots']->seed, $seed);
    }

    return [
        'html' => heySvRender($template, $page, $items, [], $context),
        'locale' => $locale,
        'slots' => $context['slots'],
        'template' => $template,
    ];
}

/** The room TokenizedStockSearchCard leaves around itself (its PLACE_CLASS). */
const HEY_SV_TOPIC_STOCK_CSS = '#_hey_sv .sv-stock{padding:14px}'
    . '@media(min-width:48rem){#_hey_sv .sv-stock{padding:8px 0 0}}';

/**
 * What the headers written here need and the captured pages do not use. Until
 * the app's sheet came, a class missing from the layer's own left the community
 * header squeezed under the top edge.
 */
const HEY_SV_HEADER_CSS = '.sv-cover{height:13rem}.sv-logo{position:relative;flex:none;width:8rem;height:8rem;margin-top:-6rem}'
    . '.sv-logo img{width:100%;height:100%;padding:.5rem;box-shadow:0 0 0 3px var(--color-surface-raised)}'
    . 'html.dark .sv-logo img{box-shadow:0 0 0 3px var(--color-surface-canvas)}'
    . '@media(min-width:40rem){.sv-cover{height:16rem}.sv-logo{width:9rem;height:9rem}.sv-about{margin-right:2.5rem}}'
    . '@media(min-width:48rem){.sv-list{margin-top:.5rem;border-radius:var(--radius-panel)}}';

/** MobileScrollLinkedPageHeader: the bar on top of a page. heySvShellPage() puts the captured back button in. */
function heySvPageBar(string $title, string $tag, string $class): string
{
    return '<div class="sticky top-0 isolate z-sticky border-border-default border-b bg-surface-glass md:backdrop-blur-xl md:backdrop-saturate-150 shadow-sticky">'
        . '<div class="border-border-default border-y h-11 min-h-11 md:h-[51px] md:min-h-[51px]"><div class="mx-5 flex h-full items-center gap-x-2 sm:gap-x-3"><!--hey:back-->'
        . "<div class=\"min-w-0 flex-1\"><$tag class=\"descender-safe inline-flex min-w-0 max-w-full items-start gap-x-1 text-lg text-text-primary leading-tight tracking-tight $class\">"
        . '<span class="min-w-0 truncate">' . heySvEscape($title) . "</span></$tag></div></div></div></div>";
}

/**
 * Build a full React-shell server view (Left Nav, Right Sidebar, Mobile Bottom
 * Nav, Tailwind CSS, and React feed rows) for any site route by reusing the
 * captured React shell from `profile-{tier}.json`.
 *
 * @param list<array> $items optional feed posts rendered with exact React feed rows
 * @param string $groupAddress the community whose page this is
 */
function heySvShellPage(string $locale, string $mainColumnHtml, array $items = [], string $waitMode = 'article', bool $home = false, string $groupAddress = ''): ?array
{
    $tier = heySvTier();
    $template = heySvReadJson(heySvDir() . "/$locale/profile-$tier.json");

    if ($template === null) {
        return null;
    }

    $template = heySvPatchSidebar($template, $locale, heySvReadJson(heySvDir() . "/$locale/intl.json") ?? []);
    $pageHtml = (string) ($template['page'] ?? '');

    if ($home) {
        $chrome = (string) ($template['homeChrome'] ?? '');
        if ($chrome === '') {
            return null;
        }
        $mainColumnHtml = $chrome . $mainColumnHtml;
        // React owns the invitation in the centre column on Home.
        $pageHtml = preg_replace('~<div data-sidebar-invite="">.*?<!--hey:end-invite-->~s', '', $pageHtml, 1) ?? $pageHtml;
    }

    // The profile's own back button: same drawing, the reader's language.
    if (preg_match('#<button\b[^>]*\bdata-post-overlay-back="true"[^>]*>.*?</button>#s', $pageHtml, $back) === 1) {
        $mainColumnHtml = str_replace('<!--hey:back-->', $back[0], $mainColumnHtml);
    }

    // Mobile has no aside. The capture marks the final child of the column.
    $colMarker = strpos($pageHtml, 'page-enter');
    $asideMarker = $colMarker !== false ? strpos($pageHtml, '<!--hey:column-end-->', $colMarker) : false;
    if ($asideMarker === false && $colMarker !== false) {
        $asideMarker = strpos($pageHtml, '</div><aside class="no-scrollbar sticky top-0', $colMarker);
    }

    if ($colMarker === false || $asideMarker === false) {
        return null;
    }

    $openEnd = strpos($pageHtml, '>', $colMarker);
    if ($openEnd === false || $openEnd >= $asideMarker) {
        return null;
    }

    $shellHtml = substr($pageHtml, 0, $openEnd + 1)
        . $mainColumnHtml
        . substr($pageHtml, $asideMarker);

    // Non-profile routes: simplify "Join Hey to follow @{{handle:account}}" → "Join Hey".
    $shellHtml = preg_replace('/[^<>"]*?@\{\{handle:account\}\}/u', 'Join Hey', $shellHtml) ?? $shellHtml;
    $template['page'] = $shellHtml;
    $template['feedRows'] = true;

    if ($groupAddress !== '') {
        $items = array_map(
            static fn (array $item): array => heySvWithoutGroupLine($item, $groupAddress, $template, $locale, $tier),
            $items
        );
    }

    $context = heySvContext($locale);
    $page = [];

    foreach (heySvExtraAccounts($template['extras'] ?? []) as $key => $extra) {
        $page['?' . $key] = $extra;
    }

    $context['tiers'] = $items !== []
        ? heySvTiersAndViews($page, $items, (int) $context['now'])
        : [];

    if ($context['tiers'] !== []) {
        $context['slots']->seed['p'] = $context['tiers'];
    }

    return [
        'css' => $home ? '' : HEY_SV_HEADER_CSS,
        'html' => heySvRender($template, $page, $items, [], $context),
        'locale' => $locale,
        // Group, topic and text pages carry a header written by hand here, not
        // React's own: their rows need not line up to the pixel.
        'loose' => !$home,
        'slots' => $context['slots'],
        'template' => $template,
        'wait' => $waitMode,
    ];
}

/** Home page (`/`) using the exact React shell + Discover feed rows. */
function heySvHome(string $locale): ?array
{
    $items = [];

    if (function_exists('heyDiscoverPayload')) {
        $payload = heyDiscoverPayload();
        if (is_array($payload['hydratePosts'] ?? null)) {
            $items = array_slice($payload['hydratePosts'], 0, 10);
        }
    }

    if ($items === []) {
        $postsQuery = heySvQuery('PostsFeedLite');
        if ($postsQuery !== null) {
            try {
                $res = graphqlFetch($postsQuery, ['request' => [
                    'filter' => [
                        'apps' => [HEY_SV_APP_ADDRESS],
                        'postTypes' => ['ROOT', 'REPOST', 'QUOTE'],
                    ],
                    'pageSize' => 'TEN',
                ]]);
                $items = is_array($res['posts']['items'] ?? null) ? $res['posts']['items'] : [];
            } catch (Throwable) {
                $items = [];
            }
        }
    }

    if ($items === []) {
        return null;
    }

    $mainHtml = '<div class="' . HEY_SV_HOME_LIST_CLASS . '"><!--hey:rows--></div>';

    return heySvShellPage($locale, $mainHtml, $items, 'article', true);
}

/** @return list<array{query: string, variables: array<string, mixed>}> the community and its member count */
function heySvGroupRequests(string $address): array
{
    $variables = ['request' => ['group' => strtolower($address)]];

    return [
        [
            'query' => 'query SvGroup($request: GroupRequest!) { group(request: $request) { address timestamp feed { address } metadata { name description icon coverPicture } rules { required { type } anyOf { type } } } }',
            'variables' => $variables,
        ],
        [
            'query' => 'query SvGroupStats($request: GroupStatsRequest!) { groupStats(request: $request) { totalMembers } }',
            'variables' => $variables,
        ],
    ];
}

/** @return array{request: array<string, mixed>} */
function heySvGroupPostsVariables(string $feedAddress): array
{
    return ['request' => [
        'filter' => [
            'feeds' => [['feed' => $feedAddress]],
            'postTypes' => ['ROOT', 'REPOST', 'QUOTE'],
        ],
        'pageSize' => 'FIFTY',
    ]];
}

/** group.php is about to ask Lens for the community: the view's own questions go with it. */
function heySvGroupStart(string $address): void
{
    if (heySvEnabled(heySvLocale(), 'profile')) {
        graphqlAheadAll(heySvGroupRequests($address));
    }
}

/** The community exists: its view's posts travel with group.php's. */
function heySvGroupContinue(string $feedAddress): void
{
    $query = heySvEnabled(heySvLocale(), 'profile') ? heySvQuery('PostsFeedLite') : null;

    if ($query !== null) {
        graphqlAhead($query, heySvGroupPostsVariables($feedAddress));
    }
}

/**
 * SinglePost.tsx: on a community's own page its posts do not say "Posted in" it.
 * A post whose drawing without that line was not captured keeps the line.
 */
function heySvWithoutGroupLine(array $item, string $address, array $template, string $locale, string $tier): array
{
    $isRepost = ($item['__typename'] ?? '') === 'Repost';
    $post = $isRepost ? ($item['repostOf'] ?? null) : $item;

    if (!is_array($post) || strtolower((string) ($post['feed']['group']['address'] ?? '')) !== strtolower($address)) {
        return $item;
    }

    unset($post['feed']['group']);
    $plain = $isRepost ? ['repostOf' => $post] + $item : $post;

    return heySvRowTemplate($template, heySvShapeKey($plain), $locale, 'profile', $tier) === null ? $item : $plain;
}

/** Community page (`/g/{slug}`) using the exact React shell + community feed rows. */
function heySvGroup(string $locale, string $slugOrAddress): ?array
{
    $address = preg_match('/^0x[a-fA-F0-9]{40}$/', $slugOrAddress) === 1
        ? $slugOrAddress
        : (function_exists('heyGroupAddressForSlug') ? (heyGroupAddressForSlug(strtolower($slugOrAddress)) ?? '') : '');

    if ($address === '') {
        return null;
    }

    $postsQuery = heySvQuery('PostsFeedLite');
    if ($postsQuery === null) {
        return null;
    }

    $requests = heySvGroupRequests($address);
    $members = null;

    try {
        [$groupRes, $statsRes] = graphqlFetchAllSettled($requests);
        if ($groupRes === null) {
            $groupRes = graphqlFetch($requests[0]['query'], $requests[0]['variables']);
        }
        $group = is_array($groupRes['group'] ?? null) ? $groupRes['group'] : null;
        if ($group === null) {
            return null;
        }
        if (is_array($statsRes) && is_numeric($statsRes['groupStats']['totalMembers'] ?? null)) {
            $members = (int) $statsRes['groupStats']['totalMembers'];
        }
        $feedAddress = (string) ($group['feed']['address'] ?? '');
        $items = [];
        if ($feedAddress !== '') {
            $postsRes = graphqlFetch($postsQuery, heySvGroupPostsVariables($feedAddress));
            $rawItems = is_array($postsRes['posts']['items'] ?? null) ? $postsRes['posts']['items'] : [];
            $items = array_slice($rawItems, 0, 15);
        }
    } catch (Throwable) {
        return null;
    }

    return heySvShellPage(
        $locale,
        heySvGroupMain($locale, $group, $members),
        $items,
        $items !== [] ? 'article' : 'content',
        false,
        $address
    );
}

/**
 * Group/index.tsx down to its tabs, in the same places: a header of another
 * height moved the posts by 400px when React took over. The admin count and
 * the founder are left to React; they join the end of a line that is here.
 */
function heySvGroupMain(string $locale, array $group, ?int $members): string
{
    $dir = heySvDir() . "/$locale";
    $labels = (array) (heySvReadJson("$dir/labels.json")['group'] ?? []);
    $intl = heySvReadJson("$dir/intl.json") ?? [];
    $address = strtolower((string) ($group['address'] ?? ''));
    $name = heySvGroupName($group, heySvReadJson("$dir/groups.json") ?? []) ?: $address;
    $about = trim((string) ($labels['descriptions'][$address] ?? $group['metadata']['description'] ?? ''));
    $created = heySvJoined((string) ($group['timestamp'] ?? ''), $locale, $intl);
    $coverRaw = heySvSanitizeStorageUrl((string) ($group['metadata']['coverPicture'] ?? ''));
    $iconRaw = heySvSanitizeStorageUrl((string) ($group['metadata']['icon'] ?? ''));
    $icon = $iconRaw !== '' ? heySvImageKit($iconRaw, 'tr:w-350,h-350,f-webp,q-100') : 'https://static.hey.xyz/images/default.png';
    $isOpen = ($group['rules']['required'] ?? []) === [] && ($group['rules']['anyOf'] ?? []) === [];
    $svg = static fn (string $class, string $path): string => '<svg aria-hidden="true" class="' . $class
        . '" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="'
        . $path . '" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

    // Cover.tsx; its candidates are also those of group.php's preload.
    if ($coverRaw === '' || str_contains($coverRaw, 'static.hey.xyz/images')) {
        $cover = '<div class="sv-cover" style="background:#fb3a5d url(https://static.hey.xyz/images/patterns/2.svg) center/30% auto repeat"></div>';
    } else {
        $desktop = heySvEscape(heySvImageKit($coverRaw, 'tr:w-1350,h-400,f-webp,q-80'));
        $mobile = heySvEscape(heySvImageKit($coverRaw, 'tr:w-780,h-231,f-webp,q-80'));
        $cover = '<div class="sv-cover relative overflow-hidden bg-surface-inset"><img alt="" class="size-full object-cover" decoding="async" fetchpriority="high" sizes="(max-width: 640px) 100vw, 1350px"'
            . " srcset=\"$mobile 780w, $desktop 1350w\" src=\"$desktop\">"
            . '<span aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface-raised to-transparent"></span></div>';
    }

    $tabs = '';

    foreach (array_values((array) ($labels['tabs'] ?? [])) as $index => $tab) {
        $tabs .= '<li class="flex min-h-11 min-w-0 items-center justify-center text-base ' . ($index === 0 ? 'font-bold text-text-primary' : 'font-medium text-text-secondary') . '">'
            . '<span class="relative flex items-center whitespace-nowrap" style="align-self:stretch">' . heySvEscape((string) $tab)
            . ($index === 0 ? '<span class="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand-600"></span>' : '') . '</span></li>';
    }

    return heySvPageBar($name, 'span', 'font-bold')
        . '<div class="overflow-x-clip border-border-default bg-surface-raised rounded-none border-y md:rounded-control md:border md:rounded-t-none md:border-t-0 md:border-r-0">'
        . $cover
        . '<div class="px-4 pb-5 sm:px-5 space-y-3"><div class="flex items-end justify-between gap-3">'
        . '<div class="sv-logo"><img alt="" class="rounded-control border border-border-default bg-surface-group-icon object-contain" decoding="async" src="' . heySvEscape($icon) . '"></div>'
        . '<div class="mt-4 mb-0.5 flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1.5 sm:gap-2">'
        . '<button class="inline-flex min-h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-brand-600 bg-brand-600 px-2.5 py-1.5 font-semibold text-white text-xs sm:min-h-10 sm:px-4 sm:text-sm" type="button">'
        . ($isOpen ? heySvEscape((string) ($labels['join'] ?? '')) : '') . '</button>'
        . '<span class="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border-default sm:size-10">'
        . $svg('size-icon-lg text-text-secondary', 'M9 8.25H7.5a2.25 2.25 0 0 0-2.25 2.25v9a2.25 2.25 0 0 0 2.25 2.25h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25H15m0-3-3-3m0 0-3 3m3-3V15')
        . '</span></div></div>'
        . '<h1 class="text-lg sm:text-2xl tracking-tight truncate font-bold leading-tight">' . heySvEscape($name) . '</h1>'
        . ($about !== '' ? '<div class="markup linkify break-words text-text-primary sv-about">' . heySvMarkupFallback($about) . '</div>' : '')
        . ($created !== '' && isset($labels['created'])
            ? '<div class="flex min-w-0 items-center gap-1.5 text-sm text-text-secondary">'
                . $svg('size-icon-sm shrink-0', 'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5')
                . '<span class="min-w-0 truncate">' . heySvEscape(str_replace('{date}', $created, (string) $labels['created'])) . '</span></div>'
            : '')
        . '<div class="flex min-w-0 items-baseline gap-1 py-0.5 text-sm">'
        . ($members === null ? '&nbsp;' : '<span class="font-bold text-text-primary tabular-nums">' . heySvEscape(heySvNumber($members, $intl)) . '</span>'
            . '<span class="text-text-secondary">' . heySvEscape((string) ($labels[$members === 1 ? 'member' : 'members'] ?? '')) . '</span>')
        . '</div></div>'
        . ($tabs === '' ? '' : '<div class="px-4 md:px-5 bg-surface-glass md:backdrop-blur-xl md:backdrop-saturate-150 shadow-sticky"><ul class="relative mb-0 list-none grid min-h-11 w-full grid-cols-3">' . $tabs . '</ul></div>')
        . '<div class="bg-surface-raised border-border-default virtual-divider-list-window border-0"><!--hey:rows--></div></div>';
}

/** @return array{request: array<string, mixed>} */
function heySvTopicVariables(string $tag): array
{
    return ['request' => [
        'filter' => [
            'apps' => [HEY_SV_APP_ADDRESS],
            'metadata' => ['tags' => ['oneOf' => [$tag]]],
            'postTypes' => ['ROOT', 'QUOTE'],
        ],
        'pageSize' => 'TEN',
    ]];
}

/** topic.php is about to ask Lens for the topic: the view's own question goes with it. */
function heySvTopicStart(string $tag): void
{
    $query = heySvEnabled(heySvLocale(), 'profile') ? heySvQuery('PostsFeedLite') : null;

    if ($query !== null) {
        graphqlAhead($query, heySvTopicVariables($tag));
    }
}

/** Topic page (`/topic/{tag}`) using the exact React shell + topic feed rows. */
function heySvTopic(string $locale, string $tag): ?array
{
    $postsQuery = heySvQuery('PostsFeedLite');
    if ($postsQuery === null) {
        return null;
    }

    try {
        $postsRes = graphqlFetch($postsQuery, heySvTopicVariables($tag));
        $items = is_array($postsRes['posts']['items'] ?? null) ? $postsRes['posts']['items'] : [];
    } catch (Throwable) {
        return null;
    }

    // TokenizedStockSearchCard: a tag that names a stock has its card on top.
    $stock = (heySvPostStockCount('$' . $tag) ?? 0) > 0 ? heySvStockSkeleton(1) : '';
    $mainHtml = heySvPageBar('#' . $tag, 'h1', 'font-semibold')
        . ($stock === '' ? '' : '<div class="sv-stock">' . $stock . '</div>')
        . '<div class="sv-list overflow-hidden border-border-default bg-surface-raised md:border">'
        . '<div class="' . HEY_SV_HOME_LIST_CLASS . '"><!--hey:rows--></div></div>';
    $view = heySvShellPage($locale, $mainHtml, $items, $items !== [] ? 'article' : 'content');

    if ($view !== null && $stock !== '') {
        $view['css'] = ($view['css'] ?? '') . HEY_SV_TOPIC_STOCK_CSS;
    }

    return $view;
}

/**
 * Any other public route (stocks, community directory, bridge, static info
 * pages) rendered inside the exact React shell using its prerendered content.
 */
function heySvGenericPage(string $locale, string $body): ?array
{
    if (preg_match('#<article\b[^>]*data-hey-prerender[^>]*>([\s\S]*?)</article>#i', $body, $match) !== 1) {
        return null;
    }

    $inner = trim($match[1]);
    if ($inner === '') {
        return null;
    }

    $heading = 'Hey';
    if (preg_match('#<h1\b[^>]*>([\s\S]*?)</h1>#i', $inner, $h1) === 1) {
        $text = trim(html_entity_decode(strip_tags($h1[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        if ($text !== '') {
            $heading = $text;
        }
    }

    $mainHtml = heySvPageBar($heading, 'span', 'font-semibold')
        . '<div class="bg-surface-raised md:border-x md:border-b md:border-border-default px-5 pt-5 pb-5 space-y-3 text-sm text-text-primary">'
        . $inner . '</div>';
    $view = heySvShellPage($locale, $mainHtml, [], 'content');

    // Plain text for search engines, nothing like the page React draws.
    return $view === null ? null : ['covered' => true] + $view;
}

/**
 * Written into the page ahead of the layer: the runtime shortens long posts,
 * draws link cards and fills dates. As a separate file it came seconds late on
 * a slow phone and the first post changed height in front of the reader.
 * Added on the way out, so a stored layer never carries an older build's copy.
 */
function heySvRuntimeScript(): string
{
    $source = (string) @file_get_contents(heySvDir() . '/runtime.js');

    return $source === '' ? '' : '<script>' . str_ireplace('</script', '<\/script', $source) . '</script>';
}

/**
 * The layer that goes in front of `#_hey_root`: its CSS, the filled template,
 * the runtime data and the handoff. The splash stays under it: if the runtime
 * finds the layer drawn for another width or language it removes the layer
 * and the splash shows as before.
 */
function heySvLayer(array $view): string
{
    $css = str_replace('</', '<\/', heySvCss($view['template'] ?? []));
    $wait = (string) ($view['wait'] ?? 'article');
    $isCovered = !empty($view['covered']);

    $cover = $view['slots']->cover === '' ? '' : '<!--hey:cover:' . heySvEscape($view['slots']->cover) . '-->';

    return $cover . '<style id="hey-sv-style">#_hey_sv{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;height:100%;overflow-y:auto;'
        . 'overscroll-behavior:contain;background:var(--color-surface-canvas,#f2f2f7)}'
        . 'html.dark #_hey_sv{background:var(--color-surface-canvas,#0f0f12)}'
        // Unfinished until the runtime has been over it: long posts at full
        // height for a moment pushed everything below them.
        . '#_hey_sv:not([data-sv-done]){visibility:hidden}'
        // `<main class="isolate">` keeps the layer's z-index to itself, and the
        // splash outside it covered a page that was ready for five seconds. A
        // copy nobody should see stays under it (serverViewHandoff.js).
        . ($isCovered
            ? 'html:not([data-hey-app-failed]) #_hey_sv{pointer-events:none}'
            : '#_hey_{isolation:auto}')
        // React draws the same page under the layer. Nobody sees that copy, so
        // it must not count as this page's largest paint either.
        . '#_hey_sv~#_hey_root{opacity:0}'
        . '#_hey_sv [data-sv-pending]{opacity:.5}'
        . '#_hey_sv [data-sv-late]{content-visibility:auto;contain-intrinsic-size:auto 560px}' . $css . ($view['css'] ?? '') . '</style>'
        . '<div id="_hey_sv" data-hey-server-view data-tier="' . heySvEscape(heySvTier()) . '" data-sv-wait="' . heySvEscape($wait) . '"' . (empty($view['loose']) ? '' : ' data-sv-loose') . ($isCovered ? ' data-sv-covered' : '') . '>'
        . $view['html'] . '</div>'
        . $view['slots']->script((string) $view['locale'])
        . heyServerViewHandoffScript();
}

const HEY_SV_VIEW_TTL = 120;

/** Feed rows on the first screen of any layout (runtime.ts FIRST_SCREEN_ROWS). */
const HEY_SV_FIRST_SCREEN_ROWS = 3;

/**
 * sendOgResponse hook: attach the React-template server view across all public
 * routes (`/`, `/u/{handle}`, `/posts/{slug}`, `/g/{slug}`, `/topic/{tag}`,
 * `/stock/...`, `/community`, `/bridge`, and static info pages).
 */
/** Remove the legacy minimalist serverView.inc.php layer so non-React HTML never flashes. */
function heySvStripLegacy(string $body): string
{
    if (!str_contains($body, '<!--hey-sv-->')) {
        return $body;
    }

    $stripped = preg_replace('/<!--hey-sv-->[\s\S]*?<!--\/hey-sv-->/', '', $body, 1);

    return is_string($stripped) ? $stripped : $body;
}

/** PostFeed.tsx's card around the home feed; its top border is one of the pixels that must match. */
const HEY_SV_HOME_LIST_CLASS = 'bg-surface-raised border-y virtual-divider-list-window border-border-subtle border-t-0 border-b md:border-b md:shadow-none rounded-[0px] md:rounded-[0px]';

/** How long an expired layer may still be shown while a new one is drawn. */
const HEY_SV_STALE_SECONDS = 600;

/** @param array<string, mixed>|null $template */
function heySvLayerCacheKey(string $route, string $cacheKeyId, string $locale, ?array $template): string
{
    return 'sv:v16:' . md5(serialize([$route, $cacheKeyId, $locale, heySvTier(), strlen(json_encode($template) ?: '')]));
}

/** Not a post: a deleted or edited one must leave with the short lifetime. */
function heySvServesStale(string $route): bool
{
    return in_array($route, ['home', 'profile', 'group', 'topic'], true);
}

function heySvStoreLayer(string $cacheKey, string $layer, string $route): void
{
    $ttl = heyOgCacheBucketTtl('sv_view');
    heyOgCacheWriteHtml($cacheKey, $layer, heySvServesStale($route) ? max($ttl, HEY_SV_STALE_SECONDS) : $ttl);
}

function heySvLayerFeedTime(string $layer): string
{
    return preg_match('/<!--hey:feed:(\d+)-->$/', $layer, $match) === 1 ? $match[1] : '';
}

function heySvBuildLayer(string $route, string $id, string $locale, ?string $body): ?string
{
    $view = match ($route) {
        'profile' => heySvProfile($locale, $id),
        'post' => heySvPost($locale, $id),
        'home' => heySvHome($locale),
        'group' => heySvGroup($locale, $id),
        'topic' => heySvTopic($locale, $id),
        default => $body === null ? null : heySvGenericPage($locale, $body),
    };

    if ($view === null && $route !== 'generic' && $body !== null) {
        $view = heySvGenericPage($locale, $body);
    }

    if ($view === null) {
        return null;
    }

    $feedTime = $route === 'home' ? (string) (heyDiscoverPayload()['fetchedAt'] ?? '') : '';

    return heySvLayer($view) . ($feedTime !== '' ? "<!--hey:feed:$feedTime-->" : '');
}

/**
 * Off the response path: draw the layer an expired copy just stood in for.
 *
 * @param array{cacheKey: string, id: string, locale: string, route: string} $pending
 */
function heySvRefreshLayer(array $pending): void
{
    $hold = heyOgFlockHold('sv-' . md5($pending['cacheKey']));

    if ($hold === null) {
        return;
    }

    try {
        $GLOBALS['HEY_DISCOVER_PINNED'] = null;
        $layer = heySvBuildLayer($pending['route'], $pending['id'], $pending['locale'], null);

        if ($layer !== null) {
            heySvStoreLayer($pending['cacheKey'], $layer, $pending['route']);
        }
    } finally {
        heyOgFlockRelease($hold);
    }
}

/**
 * The stored home layer and the feed embedded for React must be the same list,
 * or the page jumps when React takes over. Runs before the feed is embedded.
 */
function heySvPinHomeFeed(): void
{
    if (!heyOgIsGuestHomeDocument()) {
        return;
    }

    $locale = heySvLocale();

    if (!heySvEnabled($locale, 'profile')) {
        return;
    }

    $template = heySvReadJson(heySvDir() . "/$locale/profile-" . heySvTier() . '.json');
    $layer = heyOgCacheReadHtml(
        heySvLayerCacheKey('home', 'home', $locale, $template),
        HEY_SV_STALE_SECONDS,
        true
    );
    $feedTime = is_string($layer) ? heySvLayerFeedTime($layer) : '';
    $row = $feedTime !== '' ? heyOgCacheGet('sidebar', HEY_DISCOVER_CACHE_KEY . ':' . $feedTime) : null;
    $payload = is_array($row) ? json_decode((string) $row['body'], true) : null;

    if (is_array($payload) && is_array($payload['hydratePosts'] ?? null)) {
        $GLOBALS['HEY_DISCOVER_PINNED'] = $payload;
    }
}

/**
 * The layer covers the boot preview from the first frame, so the preview's
 * pictures were downloaded at high priority without ever being seen.
 */
function heySvDropBootImages(string $body): string
{
    return preg_replace_callback(
        '#<div id="_hey_boot" data-hey-preview="[^"]*"[\s\S]*?(?=<main\b)#',
        static fn (array $match): string => preg_replace(
            ['#<picture>[\s\S]*?</picture>#', '#<img\b(?![^>]*src="/logo)[^>]*>#'],
            '',
            $match[0]
        ) ?? $match[0],
        $body,
        1
    ) ?? $body;
}

/**
 * The app's own files wait behind the visible page. In the head they shared a
 * slow connection with the document and the page's picture; nothing in them can
 * show before React takes over anyway. Order is kept: module scripts run in it.
 *
 * @return array{0: string, 1: string} the document without them, and the tags
 */
function heySvTakeAppScripts(string $body): array
{
    $headEnd = stripos($body, '</head>');

    if ($headEnd === false) {
        return [$body, ''];
    }

    $tags = '';
    $head = preg_replace_callback(
        '#<link\b[^>]*\brel="modulepreload"[^>]*>|<script\b[^>]*\btype="module"[^>]*\bsrc="[^"]*"[^>]*></script>'
            . '|<script\b[^>]*\bdata-route-preload=\'[^\']*\'[^>]*>[\s\S]*?</script>'
            // The layer brings its own rules; the app's sheet is for React's page.
            . '|<link\b[^>]*\bdata-hey-defer-css[^>]*>#i',
        static function (array $match) use (&$tags): string {
            $tags .= $match[0];

            return '';
        },
        substr($body, 0, $headEnd)
    );

    return is_string($head) ? [$head . substr($body, $headEnd), $tags] : [$body, ''];
}

/** The app's files, parked until the page's main picture is in (serverViewAppFiles.js). */
function heySvQueueAppFiles(string $tags): string
{
    $starter = $tags === '' ? '' : heyServerViewInlineScript('serverViewAppFiles.js');

    return $starter === '' ? $tags : '<template id="_hey_app_files">' . $tags . '</template>' . $starter;
}

/**
 * A preload for the picture the layer shows first. It is drawn past the middle
 * of the document, so a phone only asked for it once most of the page was in.
 * Phones alone: there the picture has one candidate, whatever its frame. (No
 * `media` for that: this early the browser still assumes a 980px page.)
 */
function heySvHeroPreload(string $body, string $layer): string
{
    if (
        heySvTier() !== 'mobile'
        || preg_match('#<link\b[^>]*\brel="preload"[^>]*\bfetchpriority="high"[^>]*\bhref=#', $body) === 1
        || preg_match_all('#<img\b[^>]*\bfetchpriority="high"[^>]*>#', $layer, $images) < 1
    ) {
        return '';
    }

    foreach ($images[0] as $image) {
        if (
            preg_match('# srcset="([^" ]+) 780w,#', $image, $source) === 1
            || preg_match('# src="(https://[^"]+)"#', $image, $source) === 1
        ) {
            return '<link rel="preload" as="image" fetchpriority="high" href="' . $source[1] . '">';
        }
    }

    return '';
}

function heySvResponseAttach(string $body): string
{
    $path = (string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) ?? '');

    // Never attach on embeds, private app views, or API/asset endpoints.
    if (
        str_starts_with($path, '/embed/')
        || str_starts_with($path, '/og/')
        || str_starts_with($path, '/settings')
        || str_starts_with($path, '/notifications')
        || str_starts_with($path, '/bookmarks')
        || str_starts_with($path, '/wallet')
        || !str_contains($body, '_hey_root')
    ) {
        return $body;
    }

    $route = 'generic';
    $normalizedPath = strtolower(rtrim($path, '/'));
    $id = $normalizedPath === '' ? '/' : $normalizedPath;
    $cacheKeyId = $id;
    $templateRoute = 'profile';

    if (preg_match('#^/u/([A-Za-z0-9_-]{1,64})/?$#', $path, $match) === 1) {
        [$route, $id, $cacheKeyId, $templateRoute] = ['profile', strtolower($match[1]), strtolower($match[1]), 'profile'];
    } elseif (preg_match('#^/posts/([A-Za-z0-9]{1,64})/?$#', $path, $match) === 1) {
        [$route, $id, $cacheKeyId, $templateRoute] = ['post', $match[1], strtolower($match[1]), 'post'];
    } elseif ($path === '/' || $path === '') {
        [$route, $id, $cacheKeyId, $templateRoute] = ['home', 'home', 'home', 'profile'];
    } elseif (preg_match('#^/g/([A-Za-z0-9_-]{1,64})/?$#', $path, $match) === 1) {
        [$route, $id, $cacheKeyId, $templateRoute] = ['group', strtolower($match[1]), strtolower($match[1]), 'profile'];
    } elseif (preg_match('#^/topic/([A-Za-z0-9_]{1,50})/?$#', $path, $match) === 1) {
        [$route, $id, $cacheKeyId, $templateRoute] = ['topic', strtolower($match[1]), strtolower($match[1]), 'profile'];
    }

    $locale = heySvLocale();

    if (!heySvEnabled($locale, $templateRoute)) {
        // Signed-in users (hey_auth=1) and ?sv=0 must keep the clean app splash,
        // never the legacy non-React serverView.inc.php markup.
        return heySvStripLegacy($body);
    }

    $template = heySvReadJson(heySvDir() . "/$locale/$templateRoute-" . heySvTier() . '.json');
    $cacheKey = heySvLayerCacheKey($route, $cacheKeyId, $locale, $template);
    $layer = heyOgCacheReadHtml($cacheKey, heyOgCacheBucketTtl('sv_view'), false);

    if (($layer === null || $layer === '') && heySvServesStale($route)) {
        // An older copy now, a new one right after this response: the visitor
        // who arrives when it expires no longer waits for the whole render.
        $layer = heyOgCacheReadHtml($cacheKey, HEY_SV_STALE_SECONDS, true);

        if (is_string($layer) && $layer !== '') {
            $GLOBALS['HEY_SV_LAYER_REFRESH'] = [
                'cacheKey' => $cacheKey,
                'id' => $id,
                'locale' => $locale,
                'route' => $route
            ];
        }
    }

    // A home layer goes out only with the list it was drawn from.
    if (
        $route === 'home'
        && is_string($layer)
        && heySvLayerFeedTime($layer) !== (string) (heyDiscoverPayload()['fetchedAt'] ?? '')
    ) {
        $layer = null;
        $GLOBALS['HEY_SV_LAYER_REFRESH'] = null;
    }

    if ($layer === null || $layer === '') {
        $layer = heySvBuildLayer($route, $id, $locale, $body);

        if ($layer === null) {
            return heySvStripLegacy($body);
        }

        heySvStoreLayer($cacheKey, $layer, $route);
    }

    $body = heySvDropBootImages($body);
    $body = heySvStripLegacy($body);
    // Keep strictly one <h1> per document when the visible SSR layer already renders one.
    if (stripos($layer, '<h1') !== false) {
        $body = preg_replace_callback(
            '#(<article\b[^>]*data-hey-prerender[^>]*>[\s\S]*?</article>)#i',
            static fn (array $m): string => preg_replace(
                ['#<h1(\b[^>]*)>#i', '#</h1>#i'],
                ['<h2$1>', '</h2>'],
                $m[1]
            ) ?? $m[1],
            $body
        ) ?? $body;
    }
    [$body, $appScripts] = heySvTakeAppScripts($body);

    // The card is drawn at the end of the layer; ask for its picture at the top.
    if (preg_match('/^<!--hey:cover:([^>]*)-->/', $layer, $cover) === 1) {
        $layer = substr($layer, strlen($cover[0]));
        $preload = '<link rel="preload" as="image" fetchpriority="high" referrerpolicy="no-referrer" href="' . $cover[1] . '">';
    } else {
        $preload = heySvHeroPreload($body, $layer);
    }

    if ($preload !== '') {
        $body = preg_replace_callback(
            '#<meta charset="[^"]*"\s*/?>#i',
            static fn (array $match): string => $match[0] . $preload,
            $body,
            1
        ) ?? $body;
    }

    $next = preg_replace_callback(
        '/(<div[^>]*\bid=["\']_hey_root["\'][^>]*>)/i',
        static fn (array $match): string => heySvRuntimeScript() . $layer . heySvQueueAppFiles($appScripts) . $match[1],
        $body,
        1
    );

    return is_string($next) ? $next : $body;
}

function heySvSlotsFor(string $locale): HeySvSlots
{
    $slots = new HeySvSlots();
    $slots->showMore = (string) (heySvReadJson(heySvDir() . "/$locale/labels.json")['showMore'] ?? '');

    return $slots;
}
