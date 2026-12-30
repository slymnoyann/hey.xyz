<?php

declare(strict_types=1);

require_once __DIR__ . '/diskCache.inc.php';
require_once __DIR__ . '/xPreview.inc.php';
require_once __DIR__ . '/heyUnfurl.inc.php';
require_once __DIR__ . '/embedUnfurl.inc.php';
require_once __DIR__ . '/unfurlChannels.inc.php';

const UNFURL_CACHE_TTL_SECONDS = 86400;
const UNFURL_MISSING_META_TTL_SECONDS = 300;
const UNFURL_UPSTREAM_TTL_SECONDS = 180;
const UNFURL_TIMEOUT_SECONDS = 4;
const UNFURL_MAX_URL_LENGTH = 2048;
/** @var list<string> */
const UNFURL_ALLOWED_SCHEMES = ['http', 'https'];
/**
 * Besides `utm_*`. Al Jazeera's feed adds `traffic_source`, and its robots.txt
 * closes the addresses that carry it, not the pages.
 *
 * @var list<string>
 */
const UNFURL_TRACKING_PARAMS = ['fbclid', 'gclid', 'traffic_source'];
const UNFURL_RATE_LIMIT_MAX = 180;
const UNFURL_RATE_LIMIT_WINDOW_SECONDS = 60;
/**
 * Anti-bot interstitials. A 200 challenge page has no usable preview, and
 * caching it as a hit would hide the real page for a day.
 *
 * @var list<string>
 */
const UNFURL_CHALLENGE_SIGNATURES = [
    'just a moment',
    'challenge-platform',
    'cf-chl',
    'attention required',
    'enable javascript and cookies to continue',
    '_incapsula_resource',
    'px-captcha',
    'captcha-delivery.com',
    'visitor anti-robot',
    'anti-robot validation',
    'imunify',
    'vercel security checkpoint',
    'bir dakika lütfen',
    'bir dakika lutfen',
    // Cloudflare Turnstile's title, localized to the crawler's language.
    // "İnsan" lowercases to i + combining dot, so match from the n on.
    'confirm you are human',
    'verify you are human',
    'verifying you are human',
    'access to this page has been denied',
    'challenge verification',
    'the request could not be satisfied',
    'nsan olduğunuzu doğrula',
    'nsan olduğunu doğrula'
];
/**
 * Whole titles of bot walls too generic to match inside a longer title
 * ("Inside the airport security check" is a story; "Security check" alone is
 * a wall). Ars Technica answers crawlers with "Human Verification".
 * Keep in sync with src/helpers/linkUnfurlChallenge.ts.
 *
 * @var list<string>
 */
const UNFURL_CHALLENGE_EXACT_TITLES = [
    'access denied',
    'are you a human',
    'are you a robot',
    // Google's cookie notice, served in place of the page in Europe.
    'before you continue',
    'checking your browser',
    'ddos-guard',
    'human verification',
    'just a second',
    'one more step',
    'please verify you are a human',
    'please wait',
    'robot or human',
    'security check'
];
/**
 * Homepage titles a host serves when the real resource was not read.
 * These are not a preview.
 *
 * @var list<string>
 */
const UNFURL_SHELL_TITLES = [
    'TikTok - Make Your Day',
    'document'
];
/**
 * YouTube's site-wide meta description, in the locales it is known to ship.
 * A video's own text does not start with these.
 *
 * @var list<string>
 */
const UNFURL_YOUTUBE_GENERIC_DESCRIPTIONS = [
    'auf youtube findest du',
    'enjoy the videos and music you love',
    "youtube'da sevdiğin",
    'profitez des vidéos et de la musique',
    'disfruta de los vídeos y la música',
    'disfruta de los videos y la música'
];

function unfurlResponseCacheControl(string $kind): string
{
    return match ($kind) {
        'ok' => 'public, max-age=300, s-maxage=86400, stale-while-revalidate=86400',
        'missing' => 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
        'held' => 'public, max-age=300, s-maxage=3600, stale-while-revalidate=300',
        'invalid' => 'public, max-age=300, s-maxage=86400',
        'wait' => 'no-store',
        default => 'public, max-age=60, s-maxage=180'
    };
}

/**
 * @param list<?string> $candidates
 */
function unfurlFirstNonEmpty(array $candidates): ?string
{
    foreach ($candidates as $candidate) {
        if ($candidate === null) {
            continue;
        }

        $trimmed = trim($candidate);

        if ($trimmed !== '') {
            return $trimmed;
        }
    }

    return null;
}

function unfurlDecodeText(?string $value): ?string
{
    if ($value === null) {
        return null;
    }

    $decoded = html_entity_decode($value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $trimmed = trim(preg_replace('/\s+/u', ' ', $decoded) ?? '');

    return $trimmed === '' ? null : $trimmed;
}

function unfurlClipText(?string $value, int $max): ?string
{
    if ($value === null) {
        return null;
    }

    if (function_exists('mb_strlen') && function_exists('mb_substr')) {
        if (mb_strlen($value) <= $max) {
            return $value;
        }

        return rtrim(mb_substr($value, 0, $max - 1)) . '…';
    }

    if (strlen($value) <= $max) {
        return $value;
    }

    return rtrim(substr($value, 0, $max - 1)) . '…';
}

function unfurlRedactDetail(string $detail): string
{
    $detail = preg_replace('/\b\d{1,3}(?:\.\d{1,3}){3}\b/', '', $detail) ?? $detail;
    $detail = preg_replace('/\b(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}\b/i', '', $detail) ?? $detail;
    $detail = trim(preg_replace('/\s+/', ' ', $detail) ?? '');

    if (strlen($detail) > 180) {
        return substr($detail, 0, 180);
    }

    return $detail;
}

function unfurlAbsoluteHttpUrl(?string $value, string $baseUrl): ?string
{
    if ($value === null) {
        return null;
    }

    $trimmed = trim($value);

    if ($trimmed === '') {
        return null;
    }

    $resolved = $trimmed;

    if (!preg_match('/^[a-z][a-z0-9+.-]*:/i', $trimmed)) {
        $resolved = unfurlResolveRelativeUrl($trimmed, $baseUrl);
    }

    return normalizeUnfurlTargetUrl($resolved);
}

function unfurlResolveRelativeUrl(string $value, string $baseUrl): string
{
    $base = parse_url($baseUrl);

    if (!is_array($base) || empty($base['scheme']) || empty($base['host'])) {
        return $value;
    }

    $scheme = strtolower((string) $base['scheme']);
    $origin = $scheme . '://' . strtolower((string) $base['host']);
    $port = $base['port'] ?? null;

    if (is_int($port) && !unfurlIsDefaultPort($scheme, $port)) {
        $origin .= ':' . $port;
    }

    if (str_starts_with($value, '//')) {
        return $scheme . ':' . $value;
    }

    if (str_starts_with($value, '/')) {
        return $origin . $value;
    }

    $basePath = (string) ($base['path'] ?? '/');
    $dir = str_contains($basePath, '/')
        ? substr($basePath, 0, (int) strrpos($basePath, '/') + 1)
        : '/';

    return $origin . $dir . $value;
}

function unfurlIsDefaultPort(string $scheme, int $port): bool
{
    return ($scheme === 'https' && $port === 443)
        || ($scheme === 'http' && $port === 80);
}

function unfurlStripTrackingQuery(string $query): string
{
    if ($query === '') {
        return '';
    }

    $kept = [];

    foreach (explode('&', $query) as $part) {
        if ($part === '') {
            continue;
        }

        $name = rawurldecode(explode('=', $part, 2)[0]);
        $lower = strtolower($name);

        if (str_starts_with($lower, 'utm_') || in_array($lower, UNFURL_TRACKING_PARAMS, true)) {
            continue;
        }

        $kept[] = $part;
    }

    sort($kept, SORT_STRING);

    return $kept === [] ? '' : '?' . implode('&', $kept);
}

function normalizeUnfurlTargetUrl(string $raw): ?string
{
    $trimmed = trim($raw);

    if ($trimmed === '' || strlen($trimmed) > UNFURL_MAX_URL_LENGTH) {
        return null;
    }

    $parts = parse_url($trimmed);

    if (!is_array($parts)) {
        return null;
    }

    $scheme = strtolower((string) ($parts['scheme'] ?? ''));

    if (!in_array($scheme, UNFURL_ALLOWED_SCHEMES, true)) {
        return null;
    }

    if (isset($parts['user']) || isset($parts['pass'])) {
        return null;
    }

    $host = strtolower(trim((string) ($parts['host'] ?? ''), '.'));

    if ($host === '') {
        return null;
    }

    $port = isset($parts['port']) ? (int) $parts['port'] : ($scheme === 'https' ? 443 : 80);

    if (!unfurlIsDefaultPort($scheme, $port)) {
        return null;
    }

    if (!isUnfurlHostAllowed($host)) {
        return null;
    }

    $path = (string) ($parts['path'] ?? '/');

    if ($path === '') {
        $path = '/';
    }

    $query = unfurlStripTrackingQuery((string) ($parts['query'] ?? ''));

    return $scheme . '://' . $host . $path . $query;
}

function isUnfurlHostAllowed(string $host): bool
{
    if ($host === 'localhost' || str_ends_with($host, '.localhost')) {
        return false;
    }

    if (str_ends_with($host, '.local') || str_ends_with($host, '.internal') || str_ends_with($host, '.lan')) {
        return false;
    }

    if (filter_var($host, FILTER_VALIDATE_IP)) {
        return isUnfurlPublicIp($host);
    }

    if (!preg_match('/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i', $host)) {
        return false;
    }

    return true;
}

function isUnfurlPublicIp(string $ip): bool
{
    $flags = FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE;

    if (!filter_var($ip, FILTER_VALIDATE_IP, $flags)) {
        return false;
    }

    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
        $octets = array_map('intval', explode('.', $ip));

        if (count($octets) !== 4) {
            return false;
        }

        if ($octets[0] === 100 && $octets[1] >= 64 && $octets[1] <= 127) {
            return false;
        }

        if ($octets[0] === 198 && ($octets[1] === 18 || $octets[1] === 19)) {
            return false;
        }
    }

    return true;
}

function unfurlClientIp(): string
{
    $candidates = [
        (string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? ''),
        (string) ($_SERVER['HTTP_TRUE_CLIENT_IP'] ?? ''),
        (string) ($_SERVER['REMOTE_ADDR'] ?? '')
    ];

    foreach ($candidates as $candidate) {
        $ip = trim($candidate);

        if ($ip !== '' && filter_var($ip, FILTER_VALIDATE_IP)) {
            return $ip;
        }
    }

    return '0.0.0.0';
}

function unfurlConsumeRateLimit(): bool
{
    return heyOgCacheConsumeRateLimit(
        'rate-unfurl',
        unfurlClientIp(),
        UNFURL_RATE_LIMIT_MAX,
        UNFURL_RATE_LIMIT_WINDOW_SECONDS
    );
}

/**
 * @return array{kind:string, payload:?array}|null
 */
function readUnfurlCache(string $url): ?array
{
    $cached = heyOgCacheReadUnfurl($url);

    // Known Hey subpages used to be cached with DEFAULT_OG_IMAGE instead of
    // their per-page OG card. Treat those stale rows as a miss so the real
    // card image is served immediately.
    if (
        is_array($cached)
        && ($cached['kind'] ?? '') === 'ok'
        && unfurlHostIsHey($url)
        && trim((string) (parse_url($url, PHP_URL_PATH) ?? ''), '/') !== ''
        && (($cached['payload']['thumbnail_url'] ?? '') === DEFAULT_OG_IMAGE)
    ) {
        return null;
    }

    return $cached;
}

function unfurlCacheTtlForKind(string $kind): int
{
    return match ($kind) {
        'ok' => UNFURL_CACHE_TTL_SECONDS,
        'missing' => UNFURL_MISSING_META_TTL_SECONDS,
        'held' => 3600,
        default => UNFURL_UPSTREAM_TTL_SECONDS
    };
}

/**
 * @param array<string, mixed>|null $payload
 */
function writeUnfurlCache(string $url, string $kind, ?array $payload): void
{
    heyOgCacheWriteUnfurl($url, $kind, $payload, unfurlCacheTtlForKind($kind));
}

/**
 * Maps a thrown block to HTTP. A synthetic block is a skipped follow-up, not
 * an invalid URL, so it must not take the one-day edge cache.
 *
 * @return array{body:array{detail:string, error:string, reason:string}, cache:bool, cacheKind:string, status:int}
 */
function unfurlMapBlocked(bool $syntheticBlock, string $detail): array
{
    if ($syntheticBlock) {
        return [
            'body' => [
                'detail' => $detail,
                'error' => 'Upstream fetch failed',
                'reason' => 'timeout'
            ],
            'cache' => true,
            'cacheKind' => 'timeout',
            'status' => 422
        ];
    }

    return [
        'body' => [
            'detail' => $detail,
            'error' => 'Invalid url',
            'reason' => 'invalid'
        ],
        'cache' => false,
        'cacheKind' => 'invalid',
        'status' => 400
    ];
}

/**
 * @return array{body:array{detail:string, error:string, reason:string}, cache:bool, cacheKind:string, status:int}
 */
function unfurlPresentFailure(string $kind, string $detail): array
{
    if ($kind === 'invalid') {
        return unfurlMapBlocked(false, $detail);
    }

    if ($kind === 'missing') {
        return [
            'body' => [
                'detail' => $detail,
                'error' => 'No metadata found',
                'reason' => 'no-metadata'
            ],
            'cache' => true,
            'cacheKind' => 'missing',
            'status' => 404
        ];
    }

    if ($kind === 'wait') {
        return [
            'body' => [
                'detail' => $detail,
                'error' => 'Upstream fetch failed',
                'reason' => 'timeout'
            ],
            'cache' => false,
            'cacheKind' => 'wait',
            'status' => 422
        ];
    }

    $reason = in_array($kind, ['lens', 'timeout', 'dns', 'network', 'blocked', 'wall', 'upstream'], true)
        ? ($kind === 'wall' ? 'blocked' : $kind)
        : 'upstream';

    return [
        'body' => [
            'detail' => $detail,
            'error' => 'Upstream fetch failed',
            'reason' => $reason
        ],
        'cache' => $kind !== 'wait',
        'cacheKind' => $kind === 'wait' ? 'wait' : $reason,
        'status' => 422
    ];
}

/**
 * @param callable():array{kind:string, payload:?array, reason?:string, detail?:string} $produce
 * @return array{kind:string, payload:?array, reason:string, detail:string}
 */
function unfurlSingleFlight(string $cacheUrl, callable $produce): array
{
    $cached = readUnfurlCache($cacheUrl);

    if (is_array($cached) && unfurlCachedPayloadIsUsable($cached)) {
        return unfurlCachedResult($cached);
    }

    $dir = heyOgDiskCacheDir() . '/unfurl-flight';

    if (!heyOgDiskCacheEnsureDir($dir)) {
        return $produce();
    }

    $path = $dir . '/' . sha1($cacheUrl) . '.lock';
    $handle = fopen($path, 'c');

    if ($handle === false) {
        return $produce();
    }

    $started = microtime(true);

    while (!flock($handle, LOCK_EX | LOCK_NB)) {
        $pending = readUnfurlCache($cacheUrl);

        if (is_array($pending) && unfurlCachedPayloadIsUsable($pending)) {
            fclose($handle);

            return unfurlCachedResult($pending);
        }

        if ((microtime(true) - $started) >= UNFURL_TIMEOUT_SECONDS) {
            fclose($handle);

            return [
                'detail' => 'in-flight',
                'kind' => 'wait',
                'payload' => null,
                'reason' => 'timeout'
            ];
        }

        usleep(50000);
    }

    try {
        $pending = readUnfurlCache($cacheUrl);

        if (is_array($pending) && unfurlCachedPayloadIsUsable($pending)) {
            return unfurlCachedResult($pending);
        }

        return $produce();
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

/**
 * True when a stored payload carries an anti-bot interstitial or a site-wide
 * shell title instead of the real page's metadata.
 *
 * @param mixed $payload
 */
function unfurlPayloadIsUnusable($payload): bool
{
    if (!is_array($payload)) {
        return false;
    }

    $title = isset($payload['title']) && is_string($payload['title']) ? $payload['title'] : null;

    return embedUnfurlTitleIsChallenge($title) || embedUnfurlTitleIsShell($title);
}

/**
 * @param array{kind:string, payload:?array} $cached
 * @return array{kind:string, payload:?array, reason:string, detail:string}
 */
function unfurlCachedPayloadIsUsable(array $cached): bool
{
    $kind = (string) ($cached['kind'] ?? 'missing');

    // A checkpoint stored as a hit (before its title was recognized) must be
    // fetched again. Serving it as a 404 would hide the page for the TTL.
    if (($kind === 'ok' || $kind === 'held') && unfurlPayloadIsUnusable($cached['payload'] ?? null)) {
        return false;
    }

    return true;
}

function unfurlCachedResult(array $cached): array
{
    $kind = (string) ($cached['kind'] ?? 'missing');

    return [
        'detail' => '',
        'kind' => $kind,
        'payload' => $cached['payload'] ?? null,
        'reason' => $kind
    ];
}

/**
 * @param array{kind:string, payload:?array, reason?:string, detail?:string} $result
 * @return array{kind:string, payload:?array, reason:string, detail:string}
 */
function unfurlStoreFresh(string $cacheUrl, array $result): array
{
    $kind = (string) ($result['kind'] ?? 'upstream');
    $reason = (string) ($result['reason'] ?? $kind);
    $detail = (string) ($result['detail'] ?? '');
    $payload = $result['payload'] ?? null;

    if ($kind !== 'invalid' && $kind !== 'wait') {
        writeUnfurlCache($cacheUrl, $kind, is_array($payload) ? $payload : null);
    }

    return [
        'detail' => $detail,
        'kind' => $kind,
        'payload' => is_array($payload) ? $payload : null,
        'reason' => $reason
    ];
}

function unfurlHostIsHey(string $url): bool
{
    $host = strtolower((string) (parse_url($url, PHP_URL_HOST) ?? ''));

    return $host === 'hey.xyz' || $host === 'www.hey.xyz';
}

/**
 * @return array{kind:string, payload:?array, reason:string, detail:string}
 */
function unfurlFetchFresh(string $url): array
{
    $route = heyUnfurlRoute($url);

    if ($route === null && unfurlHostIsHey($url)) {
        $knownPage = heyUnfurlKnownPage($url);

        if ($knownPage !== null) {
            return [
                'detail' => '',
                'kind' => 'ok',
                'payload' => $knownPage,
                'reason' => 'ok'
            ];
        }

        return [
            'detail' => '',
            'kind' => 'missing',
            'payload' => null,
            'reason' => 'no-metadata'
        ];
    }

    if ($route !== null) {
        $lens = heyUnfurlFetch($route);

        if (($lens['kind'] ?? '') === 'upstream') {
            return [
                'detail' => unfurlRedactDetail((string) ($lens['detail'] ?? '')),
                'kind' => 'lens',
                'payload' => null,
                'reason' => 'lens'
            ];
        }

        return [
            'detail' => '',
            'kind' => (string) ($lens['kind'] ?? 'missing'),
            'payload' => $lens['payload'] ?? null,
            'reason' => (string) ($lens['kind'] ?? 'missing')
        ];
    }

    // Before the page: that would only cost the wait for its refusal.
    $published = unfurlFromPublicSource($url);

    if ($published !== null) {
        return [
            'detail' => '',
            'kind' => 'ok',
            'payload' => $published,
            'reason' => 'ok'
        ];
    }

    return embedUnfurlFetch($url);
}

/**
 * @return array{kind:string, payload:?array, reason:string, detail:string}
 */
function resolveUnfurlResult(string $rawUrl): array
{
    $url = normalizeUnfurlTargetUrl($rawUrl);

    if ($url === null) {
        return [
            'detail' => 'url',
            'kind' => 'invalid',
            'payload' => null,
            'reason' => 'invalid'
        ];
    }

    if (parseXStatusUrl($url) !== null) {
        $cacheUrl = xPreviewCacheUrl($url);

        return unfurlSingleFlight($cacheUrl, static function () use ($url, $cacheUrl): array {
            $status = resolveXStatusUnfurl($url);

            if ($status === null) {
                return unfurlStoreFresh($cacheUrl, [
                    'detail' => '',
                    'kind' => 'missing',
                    'payload' => null,
                    'reason' => 'no-metadata'
                ]);
            }

            $kind = (string) ($status['kind'] ?? 'upstream');

            if ($kind === 'ok' || $kind === 'held') {
                return [
                    'detail' => '',
                    'kind' => $kind,
                    'payload' => $status['payload'] ?? null,
                    'reason' => $kind
                ];
            }

            return unfurlStoreFresh($cacheUrl, [
                'detail' => '',
                'kind' => 'upstream',
                'payload' => null,
                'reason' => 'upstream'
            ]);
        });
    }

    return unfurlSingleFlight($url, static function () use ($url): array {
        return unfurlStoreFresh($url, unfurlFetchFresh($url));
    });
}
