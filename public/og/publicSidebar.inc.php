<?php

declare(strict_types=1);

/**
 * Public sidebar bootstrap (popular communities + all-time stats).
 *
 * Premium members were measured at 486 rows, 32,077 bytes raw, 11,579 bytes
 * gzip. The sidebar cards do not render that list, so it stays on the
 * deduped client fetch and is not embedded.
 *
 * The payload is not personal. It is safe on hey_auth=1 documents; those
 * responses keep Cache-Control: private, no-cache.
 */

const HEY_PUBLIC_SIDEBAR_TTL_SECONDS = 300;
const HEY_PUBLIC_SIDEBAR_HTTP_TIMEOUT = 2;
const HEY_PUBLIC_SIDEBAR_CACHE_KEY = 'public-v3';
const HEY_PUBLIC_SIDEBAR_FAIL_KEY = 'public-v3-fail';
const HEY_PUBLIC_SIDEBAR_FAIL_TTL_SECONDS = 30;
/** Hard expiry. Freshness is stored_at + TTL, so a stale list can still be served. */
const HEY_PUBLIC_SIDEBAR_KEEP_SECONDS = 86400;

/** Keep in sync with src/data/popularCommunities.ts */
const HEY_POPULAR_COMMUNITY_ADDRESSES = [
    '0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F',
    '0xD69e73E666934024007bF1aA87596b9fac259368',
    '0xA5b052F2Fc081a86D0988D29067d770bCD485055',
    '0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd',
    '0x0bc7819d1dD35e0b3009B9896B6f1Da7Be62D50a',
    '0x3583A213cc428a52567BE1938fa6C023c6E14913',
    '0x347FF7aDEd47e7E13fFA2Fce58f547b90D4806cf',
    '0x8d9019B0c59a07A28aee7663AdCEec01aA50a6A0',
    '0xF6AD97b97512c3bbFEf1Fc100Db967161c5E939A',
    '0xCf2deC898C51BbCDA0137d469A8E56Dceb39299b'
];

function heyPublicEnv(string $name): string
{
    $fromProcess = getenv($name);

    if (is_string($fromProcess) && trim($fromProcess) !== '') {
        return trim($fromProcess, " \t\"'");
    }

    static $file = null;

    if ($file === null) {
        $file = [];
        $candidates = [
            dirname(__DIR__, 2) . '/.env',
            dirname(__DIR__) . '/.env'
        ];

        foreach ($candidates as $path) {
            if (!is_readable($path)) {
                continue;
            }

            $lines = file($path, FILE_IGNORE_NEW_LINES);

            if (!is_array($lines)) {
                continue;
            }

            foreach ($lines as $line) {
                $trimmed = trim($line);

                if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                    continue;
                }

                $eq = strpos($trimmed, '=');

                if ($eq === false) {
                    continue;
                }

                $key = substr($trimmed, 0, $eq);
                $file[$key] = trim(substr($trimmed, $eq + 1), " \t\"'");
            }

            break;
        }
    }

    if (($file[$name] ?? '') !== '') {
        return $file[$name];
    }

    // The host gives PHP no `.env`; the build writes the public `VITE_` values
    // (already in the JS bundle) next to this file instead.
    static $generated = null;

    if ($generated === null) {
        $path = __DIR__ . '/publicEnv.generated.php';
        $loaded = is_readable($path) ? include $path : null;
        $generated = is_array($loaded) ? $loaded : [];
    }

    $value = $generated[$name] ?? '';

    return is_string($value) ? trim($value) : '';
}

function heyPublicSidebarUrlIsLens(string $url): bool
{
    $lens = function_exists('heyOgLensApiUrl') ? heyOgLensApiUrl() : '';

    if ($lens !== '' && str_starts_with($url, $lens)) {
        return true;
    }

    $host = parse_url($url, PHP_URL_HOST);

    return is_string($host) && strcasecmp($host, 'api.lens.xyz') === 0;
}

/**
 * @return array<int, mixed>
 */
function heyPublicSidebarCurlOptions(string $url, ?string $body): array
{
    $options = [
        CURLOPT_CUSTOMREQUEST => 'POST',
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_USERAGENT => HEY_OG_USER_AGENT
    ];

    if (heyPublicSidebarUrlIsLens($url) && function_exists('heyLensCurlOptions')) {
        // Same transport as GraphQL: A records only, so getaddrinfo never waits on AAAA.
        $options += heyLensCurlOptions([
            'connectTimeout' => 1,
            'lowSpeedLimit' => 0,
            'lowSpeedTime' => 0,
            'maxTime' => HEY_PUBLIC_SIDEBAR_HTTP_TIMEOUT
        ]);
    } else {
        $options[CURLOPT_CONNECTTIMEOUT] = 1;
        $options[CURLOPT_TIMEOUT] = HEY_PUBLIC_SIDEBAR_HTTP_TIMEOUT;

        if (defined('CURLOPT_IPRESOLVE') && defined('CURL_IPRESOLVE_V4')) {
            $options[CURLOPT_IPRESOLVE] = CURL_IPRESOLVE_V4;
        }
    }

    if (
        defined('CURLOPT_PROTOCOLS')
        && defined('CURLPROTO_HTTPS')
        && !isset($options[CURLOPT_PROTOCOLS])
    ) {
        $options[CURLOPT_PROTOCOLS] = CURLPROTO_HTTPS;
    }

    if ($body !== null) {
        $options[CURLOPT_POSTFIELDS] = $body;
    }

    return $options;
}

function heyPublicSidebarHttp(
    string $url,
    string $method,
    array $headers,
    ?string $body,
    int $timeoutSeconds = 0
): ?string {
    if (!function_exists('curl_init') || !str_starts_with($url, 'https://')) {
        return null;
    }

    $handle = curl_init($url);

    if ($handle === false) {
        return null;
    }

    heyOgSqliteReleaseAll();
    $options = heyPublicSidebarCurlOptions($url, $body);
    $options[CURLOPT_CUSTOMREQUEST] = $method;
    $options[CURLOPT_HTTPHEADER] = $headers;

    if ($timeoutSeconds > 0) {
        $options[CURLOPT_TIMEOUT] = $timeoutSeconds;
        unset($options[CURLOPT_TIMEOUT_MS]);
    }

    curl_setopt_array($handle, $options);
    $response = curl_exec($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    unset($handle);

    if (!is_string($response) || $status < 200 || $status >= 300) {
        return null;
    }

    return $response;
}

/**
 * @return array{postCount: int, totalCount: int}|null
 */
function heyPublicSidebarFetchStats(): ?array
{
    $url = heyPublicEnv('VITE_SUPABASE_URL');
    $key = heyPublicEnv('VITE_SUPABASE_ANON_KEY');

    if ($url === '' || $key === '' || !str_starts_with($url, 'https://')) {
        return null;
    }

    $response = heyPublicSidebarHttp(
        rtrim($url, '/') . '/rest/v1/rpc/post_view_platform_totals',
        'POST',
        [
            'Accept: application/json',
            'Content-Type: application/json',
            'apikey: ' . $key,
            'Authorization: Bearer ' . $key
        ],
        '{}'
    );

    if ($response === null) {
        return null;
    }

    try {
        $decoded = json_decode($response, true, 8, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return null;
    }

    $row = is_array($decoded) ? ($decoded[0] ?? null) : null;

    if (!is_array($row)) {
        return null;
    }

    return [
        'postCount' => max(0, (int) ($row['post_count'] ?? 0)),
        'totalCount' => max(0, (int) ($row['total_count'] ?? 0))
    ];
}

/**
 * @return list<array{address: string, cover: string, icon: string, members: ?int, name: string}>
 */
function heyPublicSidebarFetchCommunities(): array
{
    $fields = [];
    $counts = [];
    $variables = [];
    $varDefs = [];

    foreach (HEY_POPULAR_COMMUNITY_ADDRESSES as $index => $address) {
        $name = 'a' . $index;
        $varDefs[] = '$' . $name . ': EvmAddress!';
        $variables[$name] = $address;
        $fields[] = 'g' . $index . ': group(request: { group: $' . $name . ' }) { address metadata { name icon coverPicture } }';
        $counts[] = 's' . $index . ': groupStats(request: { group: $' . $name . ' }) { totalMembers }';
    }

    // Lens refuses a query with more than 10 top-level fields, so the member
    // counts are a second query in the same request.
    $head = '(' . implode(', ', $varDefs) . ') { ';
    $queries = [
        ['query' => 'query Popular' . $head . implode(' ', $fields) . ' }', 'variables' => $variables],
        ['query' => 'query PopularCounts' . $head . implode(' ', $counts) . ' }', 'variables' => $variables]
    ];

    try {
        $payload = json_encode($queries, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return [];
    }

    $response = heyPublicSidebarHttp(
        heyOgLensApiUrl(),
        'POST',
        ['Content-Type: application/json', 'Accept: application/json'],
        $payload
    );

    if ($response === null) {
        return [];
    }

    try {
        $decoded = json_decode($response, true, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return [];
    }

    $data = is_array($decoded[0]['data'] ?? null) ? $decoded[0]['data'] : [];
    $data += is_array($decoded[1]['data'] ?? null) ? $decoded[1]['data'] : [];
    $rows = [];

    foreach (HEY_POPULAR_COMMUNITY_ADDRESSES as $index => $address) {
        $group = $data['g' . $index] ?? null;

        if (!is_array($group)) {
            continue;
        }

        $metadata = is_array($group['metadata'] ?? null) ? $group['metadata'] : [];
        $icon = trim((string) ($metadata['icon'] ?? ''));
        $name = trim((string) ($metadata['name'] ?? ''));

        if (
            $name === ''
            || !preg_match('#^(https://|lens://|ipfs://|ar://)#', $icon)
        ) {
            continue;
        }

        $rows[] = [
            'address' => strtolower((string) ($group['address'] ?? $address)),
            'cover' => trim((string) ($metadata['coverPicture'] ?? '')),
            'icon' => $icon,
            'members' => is_int($data['s' . $index]['totalMembers'] ?? null)
                ? $data['s' . $index]['totalMembers']
                : null,
            'name' => $name
        ];
    }

    // The card's order (most members first). Without it the server's list and
    // the one React read itself showed different communities.
    usort($rows, static fn (array $a, array $b): int => ($b['members'] ?? -1) <=> ($a['members'] ?? -1));

    return $rows;
}

/**
 * @param array{body?:mixed, stored_at?:mixed}|null $row
 * @return array<string, mixed>|null
 */
function heyPublicSidebarDecodeRow(?array $row): ?array
{
    if (!is_array($row) || !is_string($row['body'] ?? null) || $row['body'] === '') {
        return null;
    }

    try {
        $decoded = json_decode($row['body'], true, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return null;
    }

    return is_array($decoded) ? $decoded : null;
}

function heyPublicSidebarFailIsFresh(): bool
{
    $row = heyOgCacheGet('sidebar', HEY_PUBLIC_SIDEBAR_FAIL_KEY);

    return is_array($row) && (int) $row['expires_at'] >= heyOgDiskCacheNow();
}

/**
 * Read path. Never calls Lens. `refresh` is true when a background fetch should run.
 *
 * @return array{fresh: bool, payload: array<string, mixed>|null, refresh: bool}
 */
function heyPublicSidebarState(): array
{
    $now = heyOgDiskCacheNow();
    $row = heyOgCacheGet('sidebar', HEY_PUBLIC_SIDEBAR_CACHE_KEY);
    $payload = heyPublicSidebarDecodeRow($row);
    $fresh = $payload !== null
        && is_array($row)
        && ((int) $row['stored_at'] + HEY_PUBLIC_SIDEBAR_TTL_SECONDS) >= $now;

    return [
        'fresh' => $fresh,
        'payload' => $payload,
        'refresh' => !$fresh && !heyPublicSidebarFailIsFresh()
    ];
}

function heyPublicSidebarStoreFailure(): bool
{
    $now = heyOgDiskCacheNow();

    return heyOgCachePut(
        'sidebar',
        HEY_PUBLIC_SIDEBAR_FAIL_KEY,
        '{"ok":false}',
        $now,
        $now + HEY_PUBLIC_SIDEBAR_FAIL_TTL_SECONDS
    );
}

/**
 * @param array<string, mixed> $payload
 */
function heyPublicSidebarStore(array $payload): bool
{
    try {
        $encoded = json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    } catch (JsonException) {
        error_log(
            '[hey-og] cache_set(sidebar) => false sqlite: skipped invalid payload key='
            . HEY_PUBLIC_SIDEBAR_CACHE_KEY
        );

        return false;
    }

    $now = heyOgDiskCacheNow();

    return heyOgCachePut(
        'sidebar',
        HEY_PUBLIC_SIDEBAR_CACHE_KEY,
        $encoded,
        $now,
        $now + HEY_PUBLIC_SIDEBAR_KEEP_SECONDS
    );
}

/**
 * Off the response path. Writes public-v3, or a 30s failure row when Lens
 * returns nothing, so the next request does not pay the timeout again.
 */
function heyPublicSidebarRefresh(): void
{
    $hold = heyOgFlockHold('sidebar-refresh');

    if ($hold === null) {
        return;
    }

    try {
        // Read, then drop every write transaction before Lens. The fetch must
        // not keep html.sqlite or sidebar.sqlite reserved.
        heyOgSqliteReleaseAll();

        if (heyPublicSidebarFailIsFresh()) {
            return;
        }

        heyOgSqliteReleaseAll();
        $communities = heyPublicSidebarFetchCommunities();
        $stats = heyPublicSidebarFetchStats();
        heyOgSqliteReleaseAll();

        // One half failing must not wipe the last good answer of that half.
        $previous = heyPublicSidebarDecodeRow(heyOgCacheGet('sidebar', HEY_PUBLIC_SIDEBAR_CACHE_KEY)) ?? [];
        heyOgSqliteReleaseAll();
        $communities = $communities !== [] ? $communities : ($previous['popularCommunities'] ?? []);
        $stats ??= $previous['platformStats'] ?? null;

        if ($communities === [] && $stats === null) {
            error_log(
                '[hey-og] cache_set(sidebar) => false sqlite: skipped empty payload key='
                . HEY_PUBLIC_SIDEBAR_CACHE_KEY
            );
            heyPublicSidebarStoreFailure();

            return;
        }

        heyPublicSidebarStore([
            'fetchedAt' => (int) round(microtime(true) * 1000),
            'platformStats' => $stats,
            'popularCommunities' => $communities
        ]);
    } finally {
        heyOgFlockRelease($hold);
    }
}

function heyOgAttachPublicSidebar(string $html): string
{
    if (!str_contains($html, 'id="_hey_"') || str_contains($html, 'id="__HEY_PUBLIC_SIDEBAR__"')) {
        return $html;
    }

    try {
        $state = heyPublicSidebarState();
    } catch (Throwable) {
        return $html;
    }

    if ($state['refresh']) {
        $GLOBALS['HEY_OG_SIDEBAR_REFRESH'] = true;
    }

    if (!is_array($state['payload'])) {
        header('X-Hey-Public-Sidebar: absent');

        return $html;
    }

    header('X-Hey-Public-Sidebar: ' . ($state['fresh'] ? 'embedded' : 'stale'));

    return injectHeadSnippet(
        $html,
        buildHtmlScriptTag(
            encodeJsonForHtml($state['payload']),
            [
                'id' => '__HEY_PUBLIC_SIDEBAR__',
                'type' => 'application/json'
            ]
        )
    );
}
