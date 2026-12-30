<?php

declare(strict_types=1);

require_once __DIR__ . '/diskCache.inc.php';
require_once __DIR__ . '/httpPool.inc.php';
require_once __DIR__ . '/supabaseCopy.inc.php';
require_once __DIR__ . '/publicSidebar.inc.php';
require_once __DIR__ . '/bootPreview.inc.php';
require_once __DIR__ . '/serverView.inc.php';
require_once __DIR__ . '/serverViewPage.inc.php';
require_once __DIR__ . '/discoverFeed.inc.php';

const LENS_API_URL = 'https://api.lens.xyz/graphql';
const DEFAULT_OG_IMAGE = 'https://static.hey.xyz/images/og/cover.png';
const DEFAULT_AVATAR = 'https://static.hey.xyz/images/default.png';
const HEY_OG_LOGO_URL = 'https://hey.xyz/logo.png';
const HEY_TWITTER_SITE = '@heydotxyz';
const HEY_OG_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36';
const DEFAULT_OG_TITLE = 'Hey - Decentralized Social Media';
const DEFAULT_DESCRIPTION =
    'Hey is a decentralized social media app where users post, interact, and earn through social payments on a permissionless onchain social graph.';
/** Minimum plain-text length before a short greeting-style post is kept for SEO surfaces. */
const SEO_MIN_SUBSTANTIVE_CHARS = 40;
const LENS_MEDIA_SNAPSHOT_URL = 'https://ik.imagekit.io/lens';
const IPFS_GATEWAY = 'https://gw.ipfs-lens.dev/ipfs';
const STORAGE_NODE_URL = 'https://api.grove.storage';
const LENS_NAMESPACE = 'lens/';
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
const CRAWLER_BODY_MAX_CHARS = 18000;
const MAX_OG_IMAGES = 4;
const MAX_JSONLD_COMMENTS = 25;
const POST_OG_TITLE_MAX = 60;
const POST_OG_DESCRIPTION_MAX = 160;
const POLL_VOTE_ACTION_ADDRESS = '0x0B9507487800F0c385A240199fDf1d79131E8e25';
const MAX_POST_SEO_TAGS = 10;
const MAX_POST_SEO_MENTIONS = 10;
const HEY_CANONICAL_ORIGIN = 'https://hey.xyz';
const CSP_NONCE_PLACEHOLDER = '__HEY_CSP_NONCE__';
const TRANSFORM_OG_IMAGE = 'tr:w-1200,q-100';
const TRANSFORM_VISIBLE_CONTENT = 'tr:w-1000,f-auto,q-85';
const TRANSFORM_VISIBLE_CONTENT_MOBILE = 'tr:w-780,f-auto,q-85';
const LENS_MEDIA_THUMBNAIL_URL = 'https://media.orbapi.xyz';
// Keep in sync with src/data/constants.ts GROVE_THUMBNAIL_WIDTHS.
const GROVE_THUMBNAIL_WIDTHS = [128, 384, 512, 768];

require_once __DIR__ . '/markdownNegotiation.inc.php';
require_once __DIR__ . '/ogCard.inc.php';

// A hung Lens call must not pin a PHP worker. The curl budget is 4s and the
// render lock lives 8s; 10s lets the worker finish writing cache and release.
if (function_exists('set_time_limit')) {
    @set_time_limit(10);
}

/** Keep in sync with server/og/prerenderShell.mjs — SEO DOM for all UAs, never paints. */
const PRERENDER_INLINE_HIDE_STYLE =
    'display:none!important;position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;border:0!important;white-space:nowrap!important;pointer-events:none!important';

const PRERENDER_STYLE_BLOCK =
    '<style id="hey-prerender-style">'
    . '[data-hey-prerender]{display:none!important;position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;border:0!important;white-space:nowrap!important;pointer-events:none!important}'
    . '[data-hey-prerender] .hey-pr-sr,[data-hey-prerender] img{display:none!important}'
    . '#_hey_[data-hey-ui-ready]>[data-hey-prerender]{display:none!important;pointer-events:none!important}'
    . '[data-hey-watch-video]{display:block;box-sizing:border-box;width:min(100%,36.0625rem);margin:1.25rem auto 0;padding:0 .75rem}'
    . '[data-hey-watch-video] video{display:block;width:100%;height:auto;max-height:min(80vh,40rem);background:#000;border-radius:.75rem}'
    . '[data-hey-watch-video] p{margin:.5rem 0 0;font-size:.75rem;line-height:1.4;opacity:.72}'
    . '#_hey_[data-hey-ui-ready]>[data-hey-watch-video]{display:none!important}'
    . '#_hey_:has([data-hey-lcp-media])>[data-hey-watch-video]{display:none!important}'
    . '[data-hey-breadcrumbs]{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);clip-path:inset(50%);border:0;white-space:nowrap}'
    . '[data-hey-breadcrumbs] ol{margin:0;padding:0;list-style:none}'
    . '[data-hey-breadcrumbs] a{color:inherit}'
    . '#_hey_[data-hey-ui-ready]>[data-hey-breadcrumbs]{display:none!important}'
    . '[data-hey-content-image],[data-hey-cover-image]{display:none!important;position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;border:0!important;white-space:nowrap!important;pointer-events:none!important}'
    . 'html[data-hey-app-failed] [data-hey-prerender]{display:block!important;position:static!important;width:auto!important;height:auto!important;max-width:40rem!important;margin:0 auto!important;padding:1rem 1.25rem 4rem!important;overflow:visible!important;clip:auto!important;clip-path:none!important;white-space:normal!important;pointer-events:auto!important;font:15px/1.5 system-ui,-apple-system,sans-serif;overflow-wrap:anywhere}'
    . 'html[data-hey-app-failed] [data-hey-prerender] .hey-pr-sr{display:block!important}'
    . 'html[data-hey-app-failed] [data-hey-prerender] img{display:block!important;max-width:100%;height:auto;border-radius:.75rem}'
    . '</style>';

/**
 * Prerender wrapper: inject for every client, hide immediately via inline
 * style so paint cannot flash before the head style block applies.
 */
function wrapHeyPrerenderArticle(string $innerHtml, string $pageClass = ''): string
{
    $class = trim('hey-pr ' . $pageClass);

    return '<article data-hey-prerender class="'
        . escapeHtml($class)
        . '" style="'
        . PRERENDER_INLINE_HIDE_STYLE
        . '" aria-hidden="true"><div class="hey-pr-sr">'
        . $innerHtml
        . '</div></article>';
}

/** When a content LCP preload exists, stop the boot logo from stealing priority. */
function demoteBootLogoPriority(string $html): string
{
    $next = preg_replace(
        '/\s*<link\s+[^>]*href=["\']\/logo\.png["\'][^>]*rel=["\']preload["\'][^>]*>/i',
        '',
        $html
    );
    $next = is_string($next) ? $next : $html;
    $next = preg_replace(
        '/\s*<link\s+[^>]*rel=["\']preload["\'][^>]*href=["\']\/logo\.png["\'][^>]*>/i',
        '',
        $next
    );
    $next = is_string($next) ? $next : $html;

    $replaced = preg_replace_callback(
        '/<img\b([^>]*\bsrc=["\']\/logo(?:-boot)?\.(?:png|webp)["\'][^>]*)>/i',
        static function (array $matches): string {
            $attrs = $matches[1];
            if (preg_match('/fetchpriority=/i', $attrs) === 1) {
                $attrs = preg_replace(
                    '/fetchpriority=["\'][^"\']*["\']/i',
                    'fetchpriority="auto"',
                    $attrs
                ) ?? $attrs;
            } else {
                $attrs .= ' fetchpriority="auto"';
            }
            $attrs = preg_replace(
                '/decoding=["\']sync["\']/i',
                'decoding="async"',
                $attrs
            ) ?? $attrs;

            return '<img' . $attrs . '>';
        },
        $next
    );

    return is_string($replaced) ? $replaced : $next;
}

function isGraphqlNotFoundMessage(string $message): bool
{
    $normalized = strtolower($message);

    return str_contains($normalized, 'unknown post')
        || str_contains($normalized, 'unknown account')
        || str_contains($normalized, 'unknown group')
        || str_contains($normalized, 'not found');
}

function isSearchCrawler(?string $userAgent = null): bool
{
    $ua = $userAgent ?? (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
    if ($ua === '') {
        return false;
    }

    return stripos($ua, 'Googlebot') !== false
        || stripos($ua, 'Google-InspectionTool') !== false
        || stripos($ua, 'GoogleOther') !== false
        || stripos($ua, 'bingbot') !== false;
}

const HEY_OG_STALE_CACHE_CONTROL = 'private, no-cache';
/** Fresh HTML is served as-is. Older rows are rechecked; a Lens outage still uses them. */
const HEY_OG_HTML_REVALIDATE_SECONDS = 120;
const HEY_OG_BREAKER_FAILURES = 20;
const HEY_OG_BREAKER_WINDOW_SECONDS = 60;
const HEY_OG_BREAKER_OPEN_SECONDS = 45;
const HEY_OG_LOCK_TTL_SECONDS = 8;
const HEY_OG_FAIL_CACHE_SECONDS = 45;
const HEY_OG_CRAWLER_WAIT_SECONDS = 3;
/**
 * Browsers previously polled 0s and stampeded into private fail-open shells while
 * one worker held the render lock — CDN never saw a public hit. A short wait lets
 * the lock winner's cache land without blocking as long as crawlers do.
 */
const HEY_OG_BROWSER_WAIT_SECONDS = 2;
/**
 * Lock losers serve a stale document immediately. With nothing cached they wait
 * only this long for the winner's row, then send the default card. A multi-second
 * poll stacked on the winner's render and made every miss an ~11s response.
 */
const HEY_OG_LOCK_MISS_WAIT_SECONDS = 0.3;
/**
 * A crawler that loses the lock waits longer for the winner's row, then renders
 * itself. Never fall through to the 503 plan on lock contention alone: a search
 * hit that answers 503 drops out of the index and a share card stays wrong.
 */
const HEY_OG_CRAWLER_LOCK_WAIT_SECONDS = 2;
const HEY_OG_LENS_PROBE_LOCK = 'lens-probe';

function heyOgPositiveIntEnv(string $name, int $default): int
{
    $raw = getenv($name);

    if (!is_string($raw) || preg_match('/^\d+$/', $raw) !== 1) {
        return $default;
    }

    $value = (int) $raw;

    return $value > 0 ? $value : $default;
}

/** Like heyOgPositiveIntEnv, but 0 is a real value: "no cap". */
function heyOgNonNegativeIntEnv(string $name, int $default): int
{
    $raw = getenv($name);

    if (!is_string($raw) || preg_match('/^\d+$/', $raw) !== 1) {
        return $default;
    }

    return (int) $raw;
}

/**
 * Caps stay finite. Zero (via env) turns one off, but the defaults must not:
 * an uncapped Lens call holds the render lock and every other visitor waits
 * it out before the document even starts.
 *
 * @return array{connectTimeout:int, lowSpeedLimit:int, lowSpeedTime:int, maxTime:int}
 */
function heyOgGraphqlLimits(): array
{
    $lowSpeedTime = heyOgNonNegativeIntEnv('HEY_OG_LOW_SPEED_TIME', 3);

    return [
        'connectTimeout' => heyOgNonNegativeIntEnv('HEY_OG_CONNECT_TIMEOUT', 1),
        'lowSpeedLimit' => $lowSpeedTime > 0 ? 1 : 0,
        'lowSpeedTime' => $lowSpeedTime,
        'maxTime' => heyOgNonNegativeIntEnv('HEY_OG_MAX_TIME', 4)
    ];
}

/** Kept for the env knobs. Lock losers use HEY_OG_LOCK_MISS_WAIT_SECONDS. */
function heyOgPollSeconds(bool $searchCrawler): int
{
    $name = $searchCrawler ? 'HEY_OG_BOT_POLL_SECONDS' : 'HEY_OG_BROWSER_POLL_SECONDS';
    $default = $searchCrawler
        ? HEY_OG_CRAWLER_WAIT_SECONDS
        : HEY_OG_BROWSER_WAIT_SECONDS;

    return $searchCrawler
        ? heyOgPositiveIntEnv($name, $default)
        : heyOgNonNegativeIntEnv($name, $default);
}

/**
 * Share-card and search crawlers cache the HTML they receive for days.
 * A default shell handed to them sticks after our cache has recovered.
 * Browsers do not need the OG tags; the SPA paints the title itself.
 */
function heyOgWaitsForOgRender(?string $userAgent = null): bool
{
    if (isSearchCrawler($userAgent)) {
        return true;
    }

    $ua = $userAgent ?? (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');

    if ($ua === '') {
        return false;
    }

    foreach (['Twitterbot', 'facebookexternalhit', 'TelegramBot', 'Discordbot', 'WhatsApp'] as $bot) {
        if (stripos($ua, $bot) !== false) {
            return true;
        }
    }

    return false;
}

function heyOgFailCacheKey(string $cacheKey): string
{
    return $cacheKey . ':fail';
}

/**
 * connect = refused or unresolved. stall = no bytes for lowSpeedTime.
 * max-time = an explicit HEY_OG_MAX_TIME cap. http = origin 5xx. null = not transport.
 */
function heyOgClassifyCurlFailure(int $errno, string $error, int $httpStatus): ?string
{
    if ($httpStatus >= 500) {
        return 'http';
    }

    if ($httpStatus >= 400) {
        return null;
    }

    $lower = strtolower($error);
    $connectErrnos = [5, 6, 7];

    if (in_array($errno, $connectErrnos, true) || str_contains($lower, 'could not connect') || str_contains($lower, 'couldn\'t connect') || str_contains($lower, 'connection refused') || str_contains($lower, 'could not resolve')) {
        return 'connect';
    }

    if (str_contains($lower, 'too slow') || str_contains($lower, 'operation too slow')) {
        return 'stall';
    }

    if ($errno === 28 || str_contains($lower, 'timed out') || str_contains($lower, 'timeout')) {
        if (str_contains($lower, 'connect')) {
            return 'connect';
        }

        return 'max-time';
    }

    if ($errno !== 0) {
        return 'connect';
    }

    return null;
}

function heyOgThrowTransport(string $kind, string $detail): void
{
    error_log('[hey-og] ' . $kind . ' abort: ' . $detail);
    throw new RuntimeException('Lens transport ' . $kind . ': ' . $detail);
}

function isLensTransportFailure(Throwable $error): bool
{
    $message = $error->getMessage();

    return str_contains($message, 'Lens transport ')
        && !str_contains($message, 'Lens transport breaker:');
}

function &heyOgHoldingProbe(): bool
{
    static $holding = false;

    return $holding;
}

function heyOgLensBreakerIsOpen(): bool
{
    return heyOgMetaGet('lens_down_until') > heyOgDiskCacheNow();
}

function heyOgLensBreakerNoteSkipped(int $openUntil): void
{
    heyOgMetaAdd('lens_skipped_count');

    static $announcedUntil = 0;

    if ($announcedUntil === $openUntil) {
        return;
    }

    $announcedUntil = $openUntil;

    if (heyOgMetaClaimZero('lens_skip_logged')) {
        error_log('[hey-og] lens breaker skipped request');
    }
}

function heyOgLensBreakerBlocksFetch(): bool
{
    $holding = &heyOgHoldingProbe();

    if ($holding) {
        return false;
    }

    $until = heyOgMetaGet('lens_down_until');
    $now = heyOgDiskCacheNow();

    if ($until > $now) {
        heyOgLensBreakerNoteSkipped($until);

        return true;
    }

    if ($until > 0) {
        if (heyOgLockAcquire(HEY_OG_LENS_PROBE_LOCK, HEY_OG_LOCK_TTL_SECONDS)) {
            $holding = true;

            return false;
        }

        heyOgLensBreakerNoteSkipped($until);

        return true;
    }

    return false;
}

function heyOgLensBreakerRecordSuccess(): void
{
    $holding = &heyOgHoldingProbe();
    $holding = false;
    heyOgLockRelease(HEY_OG_LENS_PROBE_LOCK);
    $until = heyOgMetaGet('lens_down_until');

    if ($until > 0) {
        $skipped = heyOgMetaGet('lens_skipped_count');
        error_log('[hey-og] lens breaker closed, skipped ' . (string) $skipped . ' requests');
        heyOgMetaSet('lens_skipped_count', 0);
        heyOgMetaSet('lens_skip_logged', 0);
    }

    heyOgMetaSet('lens_down_until', 0);
    heyOgMetaSet('lens_fail_count', 0);
    heyOgMetaSet('lens_fail_window_start', 0);
}

function heyOgLensBreakerRecordTransportFailure(): void
{
    $holding = &heyOgHoldingProbe();
    $wasProbe = $holding;
    $holding = false;
    heyOgLockRelease(HEY_OG_LENS_PROBE_LOCK);

    $now = heyOgDiskCacheNow();
    $windowStart = heyOgMetaGet('lens_fail_window_start');
    $count = heyOgMetaGet('lens_fail_count');

    if ($windowStart === 0 || ($now - $windowStart) > HEY_OG_BREAKER_WINDOW_SECONDS) {
        $windowStart = $now;
        $count = 1;
    } else {
        $count++;
    }

    heyOgMetaSet('lens_fail_window_start', $windowStart);
    heyOgMetaSet('lens_fail_count', $count);

    if (!$wasProbe && $count < HEY_OG_BREAKER_FAILURES) {
        return;
    }

    $until = heyOgMetaGet('lens_down_until');
    $wasOpen = $until > $now;

    if ($until === 0) {
        heyOgMetaSet('lens_skipped_count', 0);
        heyOgMetaSet('lens_skip_logged', 0);
    } elseif (!$wasOpen) {
        heyOgMetaSet('lens_skip_logged', 0);
    }

    heyOgMetaSet('lens_down_until', $now + HEY_OG_BREAKER_OPEN_SECONDS);

    if ($wasOpen) {
        return;
    }

    $detail = $wasProbe
        ? 'a failed probe'
        : ((string) $count . ' transport failures');
    error_log(
        '[hey-og] lens breaker open for '
        . (string) HEY_OG_BREAKER_OPEN_SECONDS
        . 's after '
        . $detail
    );
}

function heyOgNoteGraphqlSuccess(): void
{
    heyOgLensBreakerRecordSuccess();
}

function heyOgNoteGraphqlFailure(Throwable $error): void
{
    if (str_contains($error->getMessage(), 'Lens transport breaker:')) {
        return;
    }

    if (isLensTransportFailure($error)) {
        heyOgLensBreakerRecordTransportFailure();

        return;
    }

    heyOgLensBreakerRecordSuccess();
}

function resolveGraphqlErrorStatus(Throwable $error): int
{
    $message = $error->getMessage();

    if (isGraphqlNotFoundMessage($message)) {
        return 404;
    }

    if (preg_match('/\bHTTP\s+(404|410)\b/i', $message, $matches) === 1) {
        return (int) $matches[1];
    }

    return 502;
}

/**
 * Readable community URLs (`/g/crypto`), from `group-slugs.json` at the site
 * root (written by script/generateGroupSlugs.mjs; slugs never move).
 *
 * @return array{bySlug: array<string, string>, byAddress: array<string, string>}
 */
function heyGroupSlugRegistry(): array
{
    static $registry = null;
    if ($registry !== null) {
        return $registry;
    }
    $registry = ['byAddress' => [], 'bySlug' => []];
    foreach ([dirname(__DIR__) . '/group-slugs.json', dirname(__DIR__, 2) . '/public/group-slugs.json'] as $path) {
        if (!is_readable($path)) {
            continue;
        }
        $decoded = json_decode((string) file_get_contents($path), true);
        if (!is_array($decoded)) {
            continue;
        }
        foreach ($decoded as $slug => $address) {
            if (is_string($slug) && is_string($address) && $slug !== '') {
                $registry['bySlug'][$slug] = strtolower($address);
                $registry['byAddress'][strtolower($address)] = $slug;
            }
        }
        break;
    }

    return $registry;
}

/** The slug of a community, or null when it keeps its address URL. */
function heyGroupSlugForAddress(string $address): ?string
{
    return heyGroupSlugRegistry()['byAddress'][strtolower(trim($address))] ?? null;
}

/** The lowercase address behind a slug, or null for an unknown slug. */
function heyGroupAddressForSlug(string $slug): ?string
{
    return heyGroupSlugRegistry()['bySlug'][strtolower(trim($slug))] ?? null;
}

/** `/g/{slug}` when the community has one, else `/g/{address}`. */
function heyGroupPath(string $address): string
{
    $address = trim($address);

    return '/g/' . (heyGroupSlugForAddress($address) ?? $address);
}

function resolveSiteUrl(): string
{
    $host = resolveRequestHost();

    if ($host === '' || $host === 'hey.xyz' || $host === 'www.hey.xyz') {
        return HEY_CANONICAL_ORIGIN;
    }

    if (!isAllowedSiteHost($host)) {
        return HEY_CANONICAL_ORIGIN;
    }

    $forwarded = strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    $https = $forwarded === 'https'
        || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');

    return ($https ? 'https' : 'http') . '://' . $host;
}

/** Origin Lens accepts from this host. Proxy/cPanel often report http://. */
function lensGraphqlSiteOrigin(): string
{
    return resolveSiteUrl();
}

function lensGraphqlHttpHeaders(?string $payload = null): array
{
    $origin = lensGraphqlSiteOrigin();
    $headers = [
        'Accept: application/json',
        'Content-Type: application/json',
        'Origin: ' . $origin,
        'Referer: ' . $origin . '/',
        'User-Agent: ' . HEY_OG_USER_AGENT
    ];

    if ($payload !== null) {
        $headers[] = 'Content-Length: ' . (string) strlen($payload);
    }

    return $headers;
}

function escapeHtml(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Extra hosts (comma-separated) that may appear in preview/staging URLs.
 * Production always pins to https://hey.xyz when Host is not allowlisted.
 */
function resolveAllowedPreviewHosts(): array
{
    $raw = getenv('HEY_SITE_HOSTS');
    if (!is_string($raw) || trim($raw) === '') {
        return [];
    }

    $hosts = [];
    foreach (explode(',', $raw) as $part) {
        $host = strtolower(trim($part));
        $host = preg_replace('/:\d+$/', '', $host) ?? $host;
        if ($host === '' || $host === 'hey.xyz' || $host === 'www.hey.xyz') {
            continue;
        }
        $hosts[] = $host;
    }

    return array_values(array_unique($hosts));
}

function resolveRequestHost(): string
{
    $host = strtolower(trim((string) ($_SERVER['HTTP_HOST'] ?? '')));

    return preg_replace('/:\d+$/', '', $host) ?? $host;
}

function isAllowedSiteHost(string $host): bool
{
    if ($host === 'hey.xyz' || $host === 'www.hey.xyz') {
        return true;
    }

    return in_array($host, resolveAllowedPreviewHosts(), true);
}

function resolveOembedAllowedHosts(): array
{
    return array_values(array_unique(array_merge(
        ['hey.xyz', 'www.hey.xyz'],
        resolveAllowedPreviewHosts()
    )));
}

function createCspNonce(): string
{
    return bin2hex(random_bytes(16));
}

function scriptNonceAttr(): string
{
    return ' nonce="' . CSP_NONCE_PLACEHOLDER . '"';
}

/**
 * @param array<string, bool|string> $attrs
 */
function buildHtmlScriptTag(string $body, array $attrs = []): string
{
    $parts = [scriptNonceAttr()];

    foreach ($attrs as $name => $value) {
        if ($value === true) {
            $parts[] = ' ' . $name;
            continue;
        }

        $parts[] = ' ' . $name . '="' . escapeHtml((string) $value) . '"';
    }

    return '<script' . implode('', $parts) . '>' . $body . '</script>';
}

function ensureScriptNoncePlaceholders(string $html): string
{
    $replaced = preg_replace_callback(
        '/<script\b([^>]*)>/i',
        static function (array $matches): string {
            $attrs = $matches[1];
            if (preg_match('/\bnonce\s*=/i', $attrs) === 1) {
                return $matches[0];
            }

            return '<script nonce="' . CSP_NONCE_PLACEHOLDER . '"' . $attrs . '>';
        },
        $html
    );

    return is_string($replaced) ? $replaced : $html;
}

function applyCspNonce(string $html, string $nonce): string
{
    return str_replace(CSP_NONCE_PLACEHOLDER, $nonce, $html);
}

function buildSharedCspDirectives(): string
{
    return implode('; ', [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "form-action 'self'",
        "img-src 'self' https: data: blob:",
        "media-src 'self' https: blob:",
        "font-src 'self' data:",
        "style-src 'self' 'unsafe-inline'",
        "worker-src 'self' blob:",
        "connect-src 'self' https://static.cloudflareinsights.com https://cloudflareinsights.com https://*.doubleclick.net https://www.googleadservices.com https://api.lens.xyz https://api.grove.storage https://rpc.lens.xyz https://*.supabase.co https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.google.com https://your-firebase-project.firebaseapp.com https://your-firebase-project.firebasestorage.app https://firebaseinstallations.googleapis.com https://fcmregistrations.googleapis.com https://firebase.googleapis.com https://firebase.google.com https://www.googleapis.com https://us-central1-your-firebase-project.cloudfunctions.net https://*.walletconnect.com https://*.walletconnect.org wss://*.walletconnect.com wss://*.walletconnect.org https://api.web3modal.org https://*.web3modal.com https://mainnet.base.org https://base.drpc.org https://gateway.tenderly.co https://base.public.blockpi.network https://base.api.onfinality.io https://base-mainnet.public.blastapi.io https://api.zan.top https://eth.drpc.org https://polygon.drpc.org https://56.rpc.thirdweb.com https://api.avax.network https://api.infra.mainnet.somnia.network https://api.roninchain.com https://arb1.arbitrum.io https://evm-rpc.sei-apis.com https://evm.cronos.org https://evm.donut.rpc.push.org https://evmrpc.0g.ai https://flare-api.flare.network https://forno.celo.org https://json-rpc.uno.sentry.testnet.v3.kiivalidator.com https://li.quest https://aggregator-api.kyberswap.com https://api.paraswap.io https://api.v4.aave.com https://liteforge.rpc.caldera.xyz https://maculatus-rpc.x1eco.com https://mainnet.boba.network https://mainnet.era.zksync.io https://mainnet.evm.nodes.onflow.org https://mainnet.megaeth.com https://mainnet.mode.network https://mainnet.optimism.io https://mainnet.unichain.org https://metis.drpc.org https://node.mainnet.etherlink.com https://nova.arbitrum.io https://opbnb-mainnet-rpc.bnbchain.org https://public-en.node.kaia.io https://public-node.rsk.co https://rpc-c.simplechain.com https://rpc-gel.inkonchain.com https://rpc.apechain.com https://lisk.drpc.org https://rpc.berachain.com https://rpc.drpc.mainnet.arc.io https://rpc.frax.com https://rpc.fuse.io https://rpc.gnosischain.com https://rpc.gobob.xyz https://rpc.gravity.xyz https://rpc.hemi.network https://rpc.hyperliquid.xyz https://rpc.immutable.com https://rpc.katana.network https://rpc.linea.build https://rpc.mainnet.chain.robinhood.com https://rpc.mantle.xyz https://rpc.monad.xyz https://rpc.morphl2.io https://rpc.pharos.xyz https://rpc.plasma.to https://rpc.plume.org https://rpc.plumenetwork.xyz https://rpc.tempo.xyz https://rpc.scroll.io https://rpc.soneium.org https://rpc.soniclabs.com https://rpc.stable.xyz https://rpc.telos.net https://rpc.testnet.arc.network https://rpc.testnet.chain.robinhood.com https://rpc.vana.org https://rpc.viction.xyz https://rpc.ankr.com https://rpc.elysium.kinetiq.xyz https://alpen.mainnet.alpen.org https://rpc.xlayer.tech https://rpctest.dachain.tech https://sentry.evm-rpc.injective.network https://sepolia-rpc.giwa.io https://testnet-rpc.iopn.tech https://testnet.riselabs.xyz https://testnet.rpc.neuraprotocol.io https://worldchain-mainnet.g.alchemy.com https://ik.imagekit.io https://static.hey.xyz https://gw.ipfs-lens.dev https://orbapi.xyz https://*.livepeer.studio https://livepeer.studio https://*.livepeer.com https://explorer.lens.xyz https://api.giphy.com https://www.youtube.com https://publish.x.com https://www.tiktok.com https://open.spotify.com",
        "frame-src 'self' https://www.youtube.com https://youtube.com https://*.youtube.com https://www.youtube-nocookie.com https://*.youtube-nocookie.com https://player.vimeo.com https://*.vimeo.com https://platform.twitter.com https://syndication.twitter.com https://*.twitter.com https://*.x.com https://open.spotify.com https://embed.spotify.com https://*.tiktok.com https://instagram.com https://*.instagram.com https://embed.reddit.com https://*.reddit.com https://*.redditmedia.com https://player.twitch.tv https://*.twitch.tv https://*.dailymotion.com https://*.soundcloud.com"
    ]);
}

function buildHtmlCsp(string $nonce, bool $allowEmbedAncestors = false): string
{
    // Inline script hashes remain for any tag that misses a nonce; no
    // unsafe-hashes — CSS deferral uses /boot-activate-css.js instead of onload.
    $scriptSrc =
        "script-src 'self' https://static.cloudflareinsights.com https://*.doubleclick.net https://www.googleadservices.com 'nonce-{$nonce}' 'sha256-V7XZVvbMPEbpzrHGWJd1/nA7LMbzpSqKgQMgCz5w7HQ=' 'sha256-7+Wb8p+VXGyCF6hNF/oXUQX5hA86+1o2fjO6H+vCiEA=' 'sha256-WuNDrDCUqFAPLg0khFR1hPGSMujuH3dgaomcZNioUJU=' 'sha256-YOHgzRZAYFOPyvD2cPoI79vbSzvLypm6P937JCzaTaI=' 'sha256-GiP6AhhklaYv2d4EFMEjXQ6rlSNn2lQO94O0cF4FhfM=' 'sha256-2Qpj5yhWE0p/j71oqKz2RCwBxEr+tZYvLJEbDwWrjwo=' 'sha256-XyvFAugMj8mBqz0KmiPINZZRb1bT4mMAyDLnTaHq0yM=' 'sha256-zNx21AWaaBOWPiFZ2hN1PKL6iyHXrWm/iiAEYth/4Sc=' 'sha256-Hh4Vz4EIPAPWbrdVNorArRIWQQGaTvI8Qf7jEl2G/zo=' 'sha256-1Y721J7tHQ1oQOrl1QXt7FcdaRLI3ZK6WVvkpkNeC2s=' 'sha256-4thXwWBiNgMJtty3aonPIMsNMwfP1n6zBwK0hbSJdLs=' 'sha256-XyDftjPW/M2bqMKPRMe3LpmLhCyqChRJWdjL3ftlYmY=' 'sha256-g1eNK7jDcQkit61QlMuP5THoGyoe33zzB7hWdKl6ukU=' 'sha256-/tv/EM+ztYV1pO3bdJoR4PZez72ul0MafbwL0i8ounA=' 'sha256-PJoKcSKWMCBHcfiEHIMwEGT7mwW8B8/VSfFMsAkJ4eo=' 'sha256-xNnJgkfIhbnszU2Y8AzjqrTldJzY0EzZB00joxV+y7o=' 'sha256-COLrqsY+jNcI7QV8Ndoq3Mff+XpMr6LnE/wYbdGtMJA=' 'sha256-yibBwAHV3dcxRfFmGtRxymgFR4Zmjyc44OH0mxqkKzI=' 'sha256-i6deexz426nNQ3G9KZGHEd5RyUKRCOCF6H2PLTKQhro=' 'sha256-ts7R+jGAMNUEx8CBD3rWODTo6+PXBputAPXIJrN7JZI=' 'sha256-BZ/4vrJuZynvFgtfdp4yKCaz8DcMdPquzGLLYBhm8i8=' 'sha256-H9w1ob5u+wFxJxMdgeEKcNXLxBM/7ZF/oefT8I3nI/A=' 'sha256-PGYXgPRJiLXKCe06tYJhXaoL44Vv2CI7zSR11qotQv8=' 'sha256-iNjJkOqkb55h7T0ob2Q4jmIQO1jLg+rzS1dwU1evZBE=' 'sha256-xzEckXuMSZDzKSWHmGSbk3/IFFuIaTA2bUvQaBOMGkU=' 'sha256-Sa8BCSQs89vfdV5XsvCRlMSEULeocyJG9TH5be4f3Kk=' 'sha256-RqeQ17O1PMdl5nG8v+ZyaTotu7hXEnrGTzJLUk8opNw=' 'sha256-N9XNlCqzHNwEDhcf/Ez5s1p7zbGy06Olq6xpBj9SUQs=' 'sha256-4KksJEcJeIRjhKJq9KPsYmtjMBgvjrAop5q0uqqsHA4=' 'sha256-ooX2uSQgiZmsbyBexAw0auJHbiZ0dm1U+K4fwiSk8a8=' 'sha256-0Fj2iwoIquKvU5YFXTS9wFoIzFiaok+wxsSRbbiLOfI=' 'sha256-Lg1tTJRqM3jZ3QDReAzQmgenTs9ug12xw7Q8pVHVKUk=' 'sha256-fDRk27lxtxewiSSOvFUgUgtAa73JI+RMtXpWGSkybog=' 'sha256-A85n+HXi60TNhQKNsMUwk74gvD8i+3lQ0M1aJFJvLik=' 'sha256-00q0GlrlFEKnuWhkwPpcxJMX4JoAdIKU0sislwbwczo=' 'sha256-HRcRIvx8dJluy51fXNaB5Q1c8X+rdz/n9xlZyuWYidA=' 'sha256-0dElUOTuwdx9eRf6Vf8tZMPzeYsLsnqkn416EBX658U=' 'sha256-lwZIB2TKmCuk2WWmv8q4AtAdqjKLBBFW4ZtA+oUfR8Q=' 'sha256-GKtB8/ZhkUrnXGgLvjDscuSgIh7y3K6Y7ML0OvRNEB8=' 'sha256-ltXR1BMbsfUzBMQS8A5UORuuy72VR1lrVsE+jzZduFQ=' 'sha256-9IXPF8J8x/New+1zkMVfJm3p8O0NY/Xgz1qc4d2Vl+0=' 'sha256-9gb3OdyuE9VyYSnmZdJPwShM04EN8zYUaHuCQAYU4lA=' 'sha256-AYf0YWXQrAGxAEErmsmm3GmvtzInqN+fO92zuD4lh+U=' 'sha256-/pK1gwZsrk1VJHO37iwkr6T5PAJWtxxiS5MG80jTWWs=' https://www.googletagmanager.com";
    $frameAncestors = $allowEmbedAncestors ? 'frame-ancestors *' : "frame-ancestors 'self'";

    return buildSharedCspDirectives() . '; ' . $scriptSrc . '; ' . $frameAncestors;
}

/**
 * CSP for a document that may sit in a shared cache. A nonce copied to every
 * reader of the cached page protects nobody, so each inline script is allowed
 * by the hash of its own text instead: nothing else can run.
 */
function buildSharedHtmlCsp(string $html, bool $allowEmbedAncestors = false): string
{
    preg_match_all('#<script\b([^>]*)>((?:[^<]++|<(?!/script\b))*+)</script>#i', $html, $scripts, PREG_SET_ORDER);
    $hashes = [];

    foreach ($scripts as $script) {
        // Data blocks never run, and files are allowed by their origin.
        if (preg_match('#\bsrc\s*=|\btype\s*=\s*["\']application/(?:ld\+)?json#i', $script[1]) === 1) {
            continue;
        }

        $hashes["'sha256-" . base64_encode(hash('sha256', $script[2], true)) . "'"] = true;
    }

    $policy = buildHtmlCsp('', $allowEmbedAncestors);
    $policy = preg_replace("#'nonce-[^']*' #", '', $policy) ?? $policy;

    return preg_replace(
        "#(?:'sha256-[A-Za-z0-9+/=]+' ?)+#",
        implode(' ', array_keys($hashes)) . ' ',
        $policy,
        1
    ) ?? $policy;
}

function sendDocumentSecurityHeaders(): void
{
    // Stage 2 HSTS (1 day). Raise further / add preload after a stable cooldown.
    header('Strict-Transport-Security: max-age=86400; includeSubDomains');
    header('Cross-Origin-Opener-Policy: same-origin-allow-popups');
}

function sendEnforcedCsp(string $policy): void
{
    header('Content-Security-Policy: ' . $policy);
    header("Content-Security-Policy-Report-Only: require-trusted-types-for 'script'; trusted-types default lit-html goog#html");
}

/**
 * Replace the first regex match without interpreting \, $n, or ${n} in the
 * replacement. PHP's preg_replace() treats those as backreferences, which
 * collapses JSON escapes (e.g. \\ → \) and corrupts JSON-LD for Google.
 */
function replaceFirstMatch(string $pattern, string $replacement, string $subject): string
{
    $result = preg_replace_callback(
        $pattern,
        static fn(): string => $replacement,
        $subject,
        1
    );

    return is_string($result) ? $result : $subject;
}

function sanitizeUnpairedSurrogates(string $value): string
{
    if ($value === '') {
        return $value;
    }

    $repaired = preg_replace_callback(
        '/\\\\u([dD][89ABab][0-9a-fA-F]{2})\\\\u([dD][C-Fc-f][0-9a-fA-F]{2})/',
        static function (array $matches): string {
            $high = hexdec($matches[1]);
            $low = hexdec($matches[2]);
            $codePoint = 0x10000 + (($high - 0xD800) << 10) + ($low - 0xDC00);
            $char = mb_chr($codePoint, 'UTF-8');

            return is_string($char) ? $char : '';
        },
        $value
    );
    $value = is_string($repaired) ? $repaired : $value;
    $stripped = preg_replace('/\\\\u[dD][89A-Fa-f][0-9a-fA-F]{2}/', '', $value);
    $value = is_string($stripped) ? $stripped : $value;
    $fffd = preg_replace("/\u{FFFD}\\\\?|\\\\\u{FFFD}/u", "", $value);
    $value = is_string($fffd) ? $fffd : $value;
    $vsEscape = preg_replace('/\\\\ufe0[ef]|\\\\u200d/i', '', $value);
    $value = is_string($vsEscape) ? $vsEscape : $value;
    $dangling = preg_replace('/\\\\u(?![0-9a-fA-F]{4})/', '', $value);
    $value = is_string($dangling) ? $dangling : $value;
    $vsSlash = preg_replace('/\\\\[\x{FE0E}\x{FE0F}]/u', '', $value);
    $value = is_string($vsSlash) ? $vsSlash : $value;
    $orphanVs = preg_replace('/[\x{FE0E}\x{FE0F}]+(?=\*{1,2}|#)/u', '', $value);
    $value = is_string($orphanVs) ? $orphanVs : $value;
    $slashBold = preg_replace('/\\\\(?=\*{2})/', '', $value);
    $value = is_string($slashBold) ? $slashBold : $value;
    $collapsed = preg_replace('/\*{2}[\s\\\\]*\*{2}/', '', $value);
    $value = is_string($collapsed) ? $collapsed : $value;
    $gluedTag = preg_replace('/([.!?…,;:])([#$][A-Za-z])/u', '$1 $2', $value);
    $value = is_string($gluedTag) ? $gluedTag : $value;

    if (!mb_check_encoding($value, 'UTF-8')) {
        $converted = mb_convert_encoding($value, 'UTF-8', 'UTF-8');
        $value = is_string($converted) ? $converted : $value;
    }

    return $value;
}

function sanitizeJsonLdValue(mixed $value): mixed
{
    if (is_string($value)) {
        return sanitizeUnpairedSurrogates($value);
    }

    if (is_array($value)) {
        $next = [];

        foreach ($value as $key => $entry) {
            $next[$key] = sanitizeJsonLdValue($entry);
        }

        return $next;
    }

    return $value;
}

function encodeJsonForHtml(array $value): string
{
    return json_encode(
        sanitizeJsonLdValue($value),
        JSON_UNESCAPED_SLASHES
            | JSON_UNESCAPED_UNICODE
            | JSON_HEX_TAG
            | JSON_INVALID_UTF8_SUBSTITUTE
            | JSON_THROW_ON_ERROR
    );
}

function decodeHtmlEntitiesForPlainText(string $value): string
{
    if (!str_contains($value, '&')) {
        return $value;
    }

    $decoded = html_entity_decode($value, ENT_QUOTES | ENT_HTML5, 'UTF-8');

    return is_string($decoded) ? $decoded : $value;
}

function stripCustomEmojiShortcodes(string $content): string
{
    if (
        !str_contains($content, ':')
        && !str_contains($content, "\u{FF1A}")
        && stripos($content, 'pink-blossom') === false
    ) {
        return $content;
    }

    $normalized = str_replace(["\\_", "\u{FF1A}"], ['_', ':'], $content);
    // Copying a rendered post pastes the sticker's alt text; it is the sticker.
    $normalized = preg_replace(
        '/(?<![\/\[\-_])pink-blossom(?!\.[a-z0-9]|[\]\-_\/])/i',
        ':pink_blossom:',
        $normalized
    ) ?? $normalized;
    $knownAliases = [
        'pink_blossom' => true,
        'pink_flower' => true,
        'blossom_pink' => true,
    ];

    return preg_replace_callback(
        '/:([a-z0-9_]+):/',
        static function (array $matches) use ($knownAliases): string {
            return isset($knownAliases[$matches[1]]) ? '' : $matches[0];
        },
        $normalized
    ) ?? $normalized;
}

function markdownToPlainText(?string $markdown): string
{
    if ($markdown === null || trim($markdown) === '') {
        return '';
    }

    $plain = decodeHtmlEntitiesForPlainText(sanitizeUnpairedSurrogates($markdown));
    // Before the emphasis passes: `:pink_blossom::pink_blossom:` holds `_…_`.
    $plain = stripCustomEmojiShortcodes($plain);
    $plain = preg_replace('/<(https?:\/\/[^>\s]+)>/i', '$1', $plain) ?? $plain;
    $plain = preg_replace('/!\[([^\]]*)\]\([^)]*\)/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/\[([^\]]+)\]\([^)]*\)/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/\*\*([^*]+)\*\*/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/\*([^*]+)\*/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/__([^_]+)__/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/_([^_]+)_/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/~~([^~]+)~~/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/`([^`]+)`/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/^#{1,6}\s+/m', '', $plain) ?? $plain;
    $plain = preg_replace('/^>\s+/m', '', $plain) ?? $plain;
    $plain = preg_replace('/^[-*+]\s+/m', '', $plain) ?? $plain;
    $plain = preg_replace('/^\d+\.\s+/m', '', $plain) ?? $plain;
    $plain = stripCustomEmojiShortcodes($plain);
    // CommonMark escapes leak from saved post bodies (`\#tag`, `\*text\*`).
    $plain = preg_replace('/\\\\([!-\/:-@\[-`{-~])/', '$1', $plain) ?? $plain;
    $plain = preg_replace('/\s+/u', ' ', $plain) ?? $plain;

    return trim($plain);
}

function truncatePlainText(string $text, int $maxLength = 200): string
{
    if ($text === '' || mb_strlen($text) <= $maxLength) {
        return $text;
    }

    return rtrim(mb_substr($text, 0, $maxLength - 1)) . '…';
}

/**
 * Thin ritual / spam-like captions (e.g. "gm") that hurt SEO index quality.
 * Empty text is not thin — media-only posts stay eligible.
 */
function isThinPostPlainText(string $plainText): bool
{
    $plain = preg_replace('/\s+/u', ' ', trim($plainText)) ?? '';
    if ($plain === '') {
        return false;
    }

    $normalized = mb_strtolower($plain);
    $normalized = preg_replace('/[^\p{L}\p{N}\s]+/u', '', $normalized) ?? $normalized;
    $normalized = trim(preg_replace('/\s+/u', ' ', $normalized) ?? $normalized);

    if ($normalized === '') {
        return true;
    }

    if (mb_strlen($normalized) >= SEO_MIN_SUBSTANTIVE_CHARS) {
        return false;
    }

    if (preg_match(
        '/^(gm+|gn+|gmgm+|gngn+|good morning|good night|hello|hi+|hey+|yo+|test|ok|gmgn)(\s.*)?$/u',
        $normalized
    ) === 1) {
        return true;
    }

    return mb_strlen($normalized) < 12;
}

function sanitizeDStorageUrl(?string $url): string
{
    if ($url === null || trim($url) === '') {
        return '';
    }

    $ipfsGateway = IPFS_GATEWAY . '/';

    if (preg_match('/^Qm[1-9A-Za-z]{44}/', $url) === 1) {
        return $ipfsGateway . $url;
    }

    return str_replace(
        ['https://ipfs.io/ipfs/', 'ipfs://ipfs/', 'ipfs://', 'lens://', 'ar://'],
        [$ipfsGateway, $ipfsGateway, $ipfsGateway, STORAGE_NODE_URL . '/', 'https://gateway.arweave.net/'],
        $url
    );
}

function imageKit(string $url, string $transform = 'tr:w-1200,q-100'): string
{
    if (!str_contains($url, LENS_MEDIA_SNAPSHOT_URL)) {
        return $url;
    }

    $segments = explode('/', $url);
    $lensIndex = array_search('lens', $segments, true);

    if ($lensIndex === false) {
        return $url;
    }

    $pathSegments = array_values(array_filter(array_slice($segments, $lensIndex + 1)));

    if ($pathSegments === []) {
        return $url;
    }

    $lastSegment = $pathSegments[count($pathSegments) - 1];
    $assetPath = str_starts_with($lastSegment, 'tr:')
        ? ($pathSegments[count($pathSegments) - 2] ?? $lastSegment)
        : $lastSegment;

    if ($assetPath === '') {
        return $url;
    }

    return LENS_MEDIA_SNAPSHOT_URL . '/' . $transform . '/' . $assetPath;
}

/**
 * Grove blobs are `<storage>/<64 hex>`. The thumbnail CDN answers anything with
 * a query string, an extension, or a trailing segment with a 302, so only the
 * bare blob path is converted.
 */
function isGroveBlobUrl(string $url): bool
{
    $prefix = STORAGE_NODE_URL . '/';

    if (!str_starts_with($url, $prefix)) {
        return false;
    }

    return preg_match('/^[0-9a-f]{64}$/i', substr($url, strlen($prefix))) === 1;
}

/** Mirror of src/helpers/imageKit.ts: smallest bucket that covers the width. */
function resolveGroveThumbnailWidth(string $transform): int
{
    $maxWidth = GROVE_THUMBNAIL_WIDTHS[count(GROVE_THUMBNAIL_WIDTHS) - 1];

    if (preg_match('/w-(\d+)/', $transform, $matches) !== 1) {
        return $maxWidth;
    }

    $requestedWidth = (int) $matches[1];

    foreach (GROVE_THUMBNAIL_WIDTHS as $width) {
        if ($width >= $requestedWidth) {
            return $width;
        }
    }

    return $maxWidth;
}

/**
 * Content image URL that the client will actually request.
 *
 * Plain `imageKit()` leaves Grove blobs untouched, so the SSR preload fetched
 * the original multi-megabyte upload while React painted a 768px thumbnail.
 * Preload and paint must share one URL or the image is downloaded twice.
 */
function contentImageUrl(string $url, string $transform): string
{
    if (isGroveBlobUrl($url)) {
        $width = resolveGroveThumbnailWidth($transform);

        return LENS_MEDIA_THUMBNAIL_URL . '/thumbnailDimension' . $width . '/' . $url;
    }

    return imageKit($url, $transform);
}

function toIso8601Duration(float|int $seconds): ?string
{
    if (!is_numeric($seconds) || (float) $seconds <= 0) {
        return null;
    }

    $totalSeconds = (int) round((float) $seconds);
    $hours = intdiv($totalSeconds, 3600);
    $minutes = intdiv($totalSeconds % 3600, 60);
    $remainingSeconds = $totalSeconds % 60;

    if ($hours > 0) {
        return 'PT' . $hours . 'H' . $minutes . 'M' . $remainingSeconds . 'S';
    }

    if ($minutes > 0) {
        return 'PT' . $minutes . 'M' . $remainingSeconds . 'S';
    }

    return 'PT' . $remainingSeconds . 'S';
}

/**
 * @return string|list<string>|null
 */
function isGifAttachmentUri(string $uri): bool
{
    return preg_match('/\.gif(?:$|[?#])/i', $uri) === 1
        || str_contains(strtolower($uri), 'giphy.com/media/');
}

/**
 * Display URL for a GIF, identical to the client's getFeedGifDisplayUri so the
 * SSR preload and the painted tile are one request. Lens snapshots get
 * ImageKit's shrink-only `c-at_max`: the plain `tr:w-1000` upscaled a 480 px
 * GIF to 1000 px (11.2 MB instead of 3.4 MB). The client receives the
 * snapshot with `tr:w-1000` already applied (preferTransform width 1000), so
 * a bare snapshot gets the same transform here.
 */
function heyGifDisplayUrl(string $url): string
{
    $prefix = LENS_MEDIA_SNAPSHOT_URL . '/';
    if (!str_starts_with($url, $prefix)) {
        return $url;
    }

    $segments = explode('/', substr($url, strlen($prefix)));
    foreach ($segments as $index => $segment) {
        if (str_starts_with($segment, 'tr:')) {
            if (preg_match('/(?:^tr:|,)c-at_max,q-60(?:,|$)/', $segment) !== 1) {
                $segments[$index] = preg_replace('/,c-at_max(?=,|$)/', '', $segment) . ',c-at_max,q-60';
            }

            return $prefix . implode('/', $segments);
        }
    }

    return $prefix . 'tr:w-1000,c-at_max,q-60/' . implode('/', $segments);
}

function buildImageCreditText(string $name, string $username = ''): string
{
    $trimmedName = trim($name);
    $trimmedUsername = ltrim(trim($username), '@');

    if ($trimmedUsername !== '') {
        return ($trimmedName !== '' ? $trimmedName : $trimmedUsername)
            . ' (@' . $trimmedUsername . ')';
    }

    return $trimmedName !== '' ? $trimmedName : 'Hey';
}

function buildVisibleContentImageUrl(string $uri): string
{
    $sanitized = sanitizeDStorageUrl($uri);
    if ($sanitized === '' || !preg_match('#^https?://#i', $sanitized)) {
        return '';
    }

    if (isGifAttachmentUri($sanitized)) {
        return heyGifDisplayUrl($sanitized);
    }

    return contentImageUrl($sanitized, TRANSFORM_VISIBLE_CONTENT);
}

function buildVideoThumbnailUrls(?string $thumbnailUrl): array|string|null
{
    if (
        !is_string($thumbnailUrl)
        || $thumbnailUrl === ''
        || $thumbnailUrl === DEFAULT_OG_IMAGE
        || $thumbnailUrl === DEFAULT_AVATAR
    ) {
        return null;
    }

    if (!preg_match('#^https?://#i', $thumbnailUrl)) {
        return null;
    }

    return $thumbnailUrl;
}

/**
 * @return array<string, mixed>|null
 */
function buildVideoObject(
    string $contentUrl,
    string $name,
    ?string $description,
    ?string $thumbnailUrl,
    ?string $uploadDate,
    float|int|null $durationSeconds = null,
    ?string $embedUrl = null,
    ?string $id = null,
    ?int $width = null,
    ?int $height = null
): ?array {
    if ($uploadDate === null || $uploadDate === '') {
        return null;
    }

    $thumbnails = buildVideoThumbnailUrls($thumbnailUrl);
    if ($thumbnails === null) {
        return null;
    }

    $duration = $durationSeconds !== null ? toIso8601Duration($durationSeconds) : null;
    $hasFrame = $width !== null && $height !== null && $width > 0 && $height > 0;
    $encodingFormat = str_contains(strtolower($contentUrl), '.m3u8')
        ? 'application/x-mpegURL'
        : 'video/mp4';

    return array_filter([
        '@id' => ($id !== null && $id !== '') ? $id : null,
        '@type' => 'VideoObject',
        'contentUrl' => $contentUrl,
        'description' => ($description !== null && $description !== '') ? $description : $name,
        'duration' => $duration,
        'embedUrl' => ($embedUrl !== null && $embedUrl !== '') ? $embedUrl : null,
        'encodingFormat' => $encodingFormat,
        'height' => $hasFrame ? $height : null,
        'isFamilyFriendly' => true,
        'name' => $name,
        'publisher' => [
            '@type' => 'Organization',
            'logo' => [
                '@type' => 'ImageObject',
                'url' => HEY_OG_LOGO_URL
            ],
            'name' => 'Hey'
        ],
        'thumbnailUrl' => $thumbnails,
        'uploadDate' => $uploadDate,
        'width' => $hasFrame ? $width : null
    ], static fn($value) => $value !== null && $value !== '');
}

function isPublicHttpUrl(string $url): bool
{
    return preg_match('#^https?://#i', $url) === 1;
}

function buildPostVideoEmbedUrl(string $siteUrl, string $slug): string
{
    $safeSlug = trim($slug);
    if ($safeSlug === '') {
        return '';
    }

    return rtrim($siteUrl, '/') . '/embed/posts/' . rawurlencode($safeSlug);
}

/**
 * Visible watch-page video for Google indexing. Must stay outside
 * [data-hey-prerender] — hidden videos fail "not on the watch page".
 */
function buildWatchPageVideoSnippet(
    string $contentUrl,
    ?string $posterUrl = null,
    string $name = '',
    string $creditText = ''
): string {
    if (!isPublicHttpUrl($contentUrl)) {
        return '';
    }

    $posterAttr = '';
    $safePoster = is_string($posterUrl) ? trim($posterUrl) : '';
    if (
        $safePoster !== ''
        && $safePoster !== DEFAULT_OG_IMAGE
        && $safePoster !== DEFAULT_AVATAR
        && isPublicHttpUrl($safePoster)
    ) {
        $posterAttr = ' poster="' . escapeHtml($safePoster) . '"';
    }

    $titleAttr = $name !== '' ? ' title="' . escapeHtml($name) . '"' : '';

    $caption = trim($creditText) !== ''
        ? '<p>' . escapeHtml($creditText) . '</p>'
        : '';

    return '<div class="hey-watch-video" data-hey-watch-video>'
        . '<video controls playsinline preload="' . ($posterAttr === '' ? 'metadata' : 'none') . '"'
        . $posterAttr
        . $titleAttr
        . ' src="' . escapeHtml($contentUrl) . '"></video>'
        . $caption
        . '</div>';
}

function breadcrumbListId(string $canonicalUrl): string
{
    return $canonicalUrl . '#breadcrumb';
}

/**
 * @param array<int, array{href: string, name: string, current?: bool}> $items
 */
function buildVisibleBreadcrumbNav(array $items): string
{
    $parts = [];
    foreach ($items as $item) {
        $name = trim((string) ($item['name'] ?? ''));
        $href = trim((string) ($item['href'] ?? ''));
        if ($name === '') {
            continue;
        }
        $parts[] = [
            'current' => !empty($item['current']),
            'href' => $href,
            'name' => $name
        ];
    }

    if (count($parts) < 2) {
        return '';
    }

    $listItems = [];
    foreach ($parts as $index => $item) {
        $label = escapeHtml($item['name']);
        $isCurrent = $item['current'] || $index === count($parts) - 1;
        $inner = $isCurrent || $item['href'] === ''
            ? '<span aria-current="page">' . $label . '</span>'
            : '<a href="' . escapeHtml($item['href']) . '">' . $label . '</a>';
        $sep = $index > 0 ? '<span aria-hidden="true">›</span>' : '';
        $listItems[] = '<li>' . $sep . $inner . '</li>';
    }

    return '<nav aria-label="Breadcrumb" data-hey-breadcrumbs><ol>'
        . implode('', $listItems)
        . '</ol></nav>';
}

function heyOgInferImageMime(string $url): ?string
{
    $lower = strtolower($url);
    $path = strtolower((string) (parse_url($url, PHP_URL_PATH) ?? ''));

    if (
        str_ends_with($path, '.gif')
        || str_contains($lower, 'giphy.com/')
        || str_contains($lower, 'tenor.com/')
    ) {
        return 'image/gif';
    }

    // stockCard.inc.php draws the one card that is a photograph of a chart.
    if (str_contains($lower, '/og-card?stock=')) {
        return 'image/jpeg';
    }

    if (str_ends_with($path, '.png') || str_contains($lower, '/og-card?') || str_contains($lower, '/og/cards/')) {
        return 'image/png';
    }

    if (str_ends_with($path, '.webp') || str_contains($lower, 'f-webp')) {
        return 'image/webp';
    }

    if (str_ends_with($path, '.jpg') || str_ends_with($path, '.jpeg')) {
        return 'image/jpeg';
    }

    return null;
}

/**
 * Google Images metadata: contentUrl + creator/credit/copyright + acquireLicensePage.
 *
 * @param array{name: string, personId?: string, url?: string, username?: string, caption?: string, width?: int, height?: int, encodingFormat?: string} $attribution
 * @return array<string, mixed>
 */
function buildAttributedImageObject(string $imageUrl, array $attribution): array
{
    $name = trim((string) ($attribution['name'] ?? ''));
    $username = trim((string) ($attribution['username'] ?? ''));
    $creditText = buildImageCreditText($name, $username);
    $caption = trim((string) ($attribution['caption'] ?? ''));
    $width = isset($attribution['width']) && is_int($attribution['width']) && $attribution['width'] > 0
        ? $attribution['width']
        : null;
    $height = isset($attribution['height']) && is_int($attribution['height']) && $attribution['height'] > 0
        ? $attribution['height']
        : null;
    $encodingFormat = trim((string) ($attribution['encodingFormat'] ?? '')) !== ''
        ? trim((string) $attribution['encodingFormat'])
        : heyOgInferImageMime($imageUrl);

    return array_filter([
        '@type' => 'ImageObject',
        'acquireLicensePage' => HEY_CANONICAL_ORIGIN . '/copyright',
        'caption' => $caption !== '' ? $caption : null,
        'contentUrl' => $imageUrl,
        'copyrightNotice' => $name !== '' ? $name : null,
        'creator' => $name !== ''
            ? array_filter([
                '@id' => isset($attribution['personId'])
                    ? trim((string) $attribution['personId'])
                    : null,
                '@type' => 'Person',
                'name' => $name,
                'url' => isset($attribution['url'])
                    ? trim((string) $attribution['url'])
                    : null
            ], static fn($value) => $value !== null && $value !== '')
            : null,
        'creditText' => $creditText,
        'encodingFormat' => $encodingFormat,
        'height' => $height,
        'license' => HEY_CANONICAL_ORIGIN . '/copyright',
        'url' => $imageUrl,
        'width' => $width
    ], static fn($value) => $value !== null && $value !== '');
}

function buildVisibleContentImageSnippet(string $imageUrl, string $creditText = ''): string
{
    if (!isPublicHttpUrl($imageUrl)) {
        return '';
    }

    $caption = trim($creditText) !== ''
        ? '<figcaption>' . escapeHtml($creditText) . '</figcaption>'
        : '';

    return '<figure data-hey-content-image style="'
        . PRERENDER_INLINE_HIDE_STYLE
        . '" aria-hidden="true">'
        . '<img src="' . escapeHtml($imageUrl) . '" alt="" width="1000" height="562">'
        . $caption
        . '</figure>';
}

function buildVisibleCoverImageSnippet(
    string $imageUrl,
    ?string $srcSet = null,
    ?string $sizes = null
): string {
    if (!isPublicHttpUrl($imageUrl)) {
        return '';
    }

    $srcSetAttr = is_string($srcSet) && $srcSet !== ''
        ? ' srcset="' . escapeHtml($srcSet) . '"'
        : '';
    $sizesAttr = is_string($sizes) && $sizes !== ''
        ? ' sizes="' . escapeHtml($sizes) . '"'
        : '';

    return '<figure data-hey-cover-image style="'
        . PRERENDER_INLINE_HIDE_STYLE
        . '" aria-hidden="true">'
        . '<img src="' . escapeHtml($imageUrl) . '" alt="" width="1350" height="400"'
        . $srcSetAttr
        . $sizesAttr
        . '>'
        . '</figure>';
}

/**
 * @param array<string, mixed> $stats
 * @return list<array<string, mixed>>
 */
function buildSocialPostInteractionStatistic(array $stats): array
{
    $counters = [];
    $shareCount = 0;
    $hasShareCount = false;
    foreach (['reposts', 'quotes'] as $shareKey) {
        if (!isset($stats[$shareKey]) || !is_numeric($stats[$shareKey])) {
            continue;
        }

        $hasShareCount = true;
        $shareCount += (int) $stats[$shareKey];
    }
    if ($hasShareCount && $shareCount > 0) {
        $stats['shares'] = $shareCount;
    }
    $rows = [
        ['upvotes', 'https://schema.org/LikeAction', null],
        ['shares', 'https://schema.org/ShareAction', 'Shares'],
        ['comments', 'https://schema.org/CommentAction', null],
        ['bookmarks', 'https://schema.org/BookmarkAction', null]
    ];

    foreach ($rows as [$key, $type, $name]) {
        if (!isset($stats[$key]) || !is_numeric($stats[$key])) {
            continue;
        }

        $count = (int) $stats[$key];
        if ($count <= 0) {
            continue;
        }

        $counter = [
            '@type' => 'InteractionCounter',
            'interactionType' => $type,
            'userInteractionCount' => $count
        ];
        if (is_string($name) && $name !== '') {
            $counter['name'] = $name;
        }
        $counters[] = $counter;
    }

    return $counters;
}

function buildActionEntryPoint(string $url): array
{
    return [
        '@type' => 'EntryPoint',
        'urlTemplate' => $url
    ];
}

/**
 * @return list<array<string, mixed>>
 */
function buildSocialPostPotentialActions(string $canonicalUrl, bool $hasPoll = false): array
{
    $target = buildActionEntryPoint($canonicalUrl);
    $actions = [
        ['@type' => 'CommentAction', 'target' => $target],
        ['@type' => 'LikeAction', 'target' => $target],
        ['@type' => 'ShareAction', 'name' => 'Repost', 'target' => $target]
    ];

    if ($hasPoll) {
        $actions[] = ['@type' => 'VoteAction', 'name' => 'Vote', 'target' => $target];
    }

    return $actions;
}

function normalizeOgTopicTag(string $value): ?string
{
    $trimmed = ltrim(trim($value), '#$');
    if ($trimmed === '' || strlen($trimmed) > 50) {
        return null;
    }

    if (preg_match('/^0x[a-fA-F0-9]{40}$/', $trimmed) === 1) {
        return null;
    }

    if (preg_match('/^[\dA-Za-z]\w{0,49}$/', $trimmed) !== 1) {
        return null;
    }

    return strtolower($trimmed);
}

/**
 * @param mixed $metadata
 * @return list<string>
 */
function readPostMetadataTags(mixed $metadata): array
{
    if (!is_array($metadata) || !isset($metadata['tags']) || !is_array($metadata['tags'])) {
        return [];
    }

    $tags = [];
    foreach ($metadata['tags'] as $tag) {
        if (is_string($tag) && $tag !== '') {
            $tags[] = $tag;
        }
    }

    return $tags;
}

/**
 * @param mixed $metadata
 * @return list<string>
 */
function resolvePostSeoKeywords(mixed $metadata, string $content): array
{
    $seen = [];
    $tags = [];
    $pushToken = static function (string $raw) use (&$seen, &$tags): void {
        if (count($tags) >= MAX_POST_SEO_TAGS) {
            return;
        }

        $token = normalizeOgTopicTag($raw);
        if ($token === null || isset($seen[$token])) {
            return;
        }

        $seen[$token] = true;
        $tags[] = $token;
    };

    foreach (readPostMetadataTags($metadata) as $tag) {
        $pushToken($tag);
    }

    if ($content !== '' && preg_match_all('/#(?!0x[a-fA-F0-9]{40}\b)([\dA-Za-z]\w{0,49})/', $content, $hashMatches)) {
        foreach ($hashMatches[1] as $tag) {
            $pushToken((string) $tag);
        }
    }

    if ($content !== '' && preg_match_all('/\$([A-Za-z][A-Za-z0-9]{0,49})/', $content, $cashMatches)) {
        foreach ($cashMatches[1] as $tag) {
            $pushToken((string) $tag);
        }
    }

    return $tags;
}

/**
 * @param list<string> $keywords
 * @return list<array<string, string>>
 */
function buildPostAboutTerms(array $keywords, string $siteUrl): array
{
    $terms = [];
    foreach ($keywords as $tag) {
        $terms[] = [
            '@type' => 'DefinedTerm',
            'name' => '#' . $tag,
            'url' => $siteUrl . '/search?q=' . rawurlencode('#' . $tag) . '&type=posts'
        ];
    }

    return $terms;
}

/**
 * @param mixed $mentions
 * @return list<array<string, mixed>>
 */
function buildPostMentionsJsonLd(mixed $mentions, string $siteUrl): array
{
    if (!is_array($mentions) || $mentions === []) {
        return [];
    }

    $nodes = [];
    $seen = [];

    foreach ($mentions as $mention) {
        if (count($nodes) >= MAX_POST_SEO_MENTIONS) {
            break;
        }

        if (!is_array($mention)) {
            continue;
        }

        $typename = (string) ($mention['__typename'] ?? '');
        if ($typename === 'GroupMention') {
            $address = trim((string) ($mention['group'] ?? ''));
            if ($address === '') {
                $from = trim((string) ($mention['replace']['from'] ?? ''));
                $address = ltrim($from, '#@');
            }
            if (preg_match('/^0x[a-fA-F0-9]{40}$/', $address) !== 1) {
                continue;
            }

            $key = 'g:' . strtolower($address);
            if (isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;
            $name = trim((string) ($mention['replace']['to'] ?? ''));
            $nodes[] = array_filter([
                '@type' => 'Organization',
                'identifier' => $address,
                'name' => $name !== '' ? $name : $address,
                'url' => $siteUrl . heyGroupPath($address)
            ], static fn($value) => $value !== null && $value !== '');
            continue;
        }

        if ($typename !== 'AccountMention' && !isset($mention['account'])) {
            continue;
        }

        $from = trim((string) ($mention['replace']['from'] ?? ''));
        $parts = array_values(array_filter(explode('/', ltrim($from, '@')), static fn($part) => $part !== ''));
        $handle = strtolower((string) (end($parts) ?: ''));
        if ($handle === '' || preg_match('/^[\dA-Za-z]\w{1,25}$/', $handle) !== 1) {
            continue;
        }

        $key = 'a:' . $handle;
        if (isset($seen[$key])) {
            continue;
        }
        $seen[$key] = true;
        $address = trim((string) ($mention['account'] ?? ''));
        $nodes[] = array_filter([
            '@type' => 'Person',
            'identifier' => preg_match('/^0x[a-fA-F0-9]{40}$/', $address) === 1 ? $address : null,
            'name' => '@' . $handle,
            'url' => $siteUrl . '/u/' . $handle
        ], static fn($value) => $value !== null && $value !== '');
    }

    return $nodes;
}

/**
 * @param mixed $post
 */
function postHasPollAction(mixed $post): bool
{
    if (!is_array($post) || !isset($post['actions']) || !is_array($post['actions'])) {
        return false;
    }

    $pollAddress = strtolower(POLL_VOTE_ACTION_ADDRESS);
    foreach ($post['actions'] as $action) {
        if (!is_array($action)) {
            continue;
        }

        if (($action['__typename'] ?? '') !== 'UnknownPostAction') {
            continue;
        }

        $address = strtolower(trim((string) ($action['address'] ?? '')));
        if ($address === $pollAddress) {
            return true;
        }
    }

    return false;
}

/**
 * @param array<string, mixed> $entity
 * @param mixed $post
 * @return array<string, mixed>
 */
function withPostSeoEntities(array $entity, mixed $post, string $content, string $siteUrl): array
{
    $metadata = is_array($post) && is_array($post['metadata'] ?? null)
        ? $post['metadata']
        : null;
    $keywords = resolvePostSeoKeywords($metadata, $content);
    if ($keywords !== []) {
        $entity['about'] = buildPostAboutTerms($keywords, $siteUrl);
        $entity['keywords'] = $keywords;
    }

    $mentions = buildPostMentionsJsonLd(
        is_array($post) && is_array($post['mentions'] ?? null) ? $post['mentions'] : null,
        $siteUrl
    );
    if ($mentions !== []) {
        $entity['mentions'] = $mentions;
    }

    return $entity;
}

/**
 * POST Lens GraphQL. cPanel PHP often lacks ext-curl and file_get_contents
 * fails TLS/HTTP; /usr/bin/curl still works. Try php-curl, then CLI curl, then stream.
 *
 * @return array<string, mixed>
 */
function graphqlFetch(string $query, array $variables): array
{
    if (heyOgLensBreakerBlocksFetch()) {
        throw new RuntimeException('Lens transport breaker: open');
    }

    try {
        $payload = json_encode(['query' => $query, 'variables' => $variables], JSON_THROW_ON_ERROR);
        $result = graphqlFetchOnce($payload);
        heyOgNoteGraphqlSuccess();

        return $result;
    } catch (Throwable $error) {
        heyOgNoteGraphqlFailure($error);
        throw $error;
    }
}

/**
 * Asks early what graphqlFetch() will ask with the same query and variables.
 * Not while the breaker is open or being tried again: that call decides alone.
 *
 * @param array<string, mixed> $variables
 */
function graphqlAhead(string $query, array $variables): void
{
    heyOgGraphqlStart(json_encode(['query' => $query, 'variables' => $variables]));
}

/**
 * Asks early what graphqlFetchAllSettled() will ask with the same list.
 *
 * @param list<array{query: string, variables: array<string, mixed>}> $requests
 */
function graphqlAheadAll(array $requests): void
{
    // One request is sent on its own there, not as a batch.
    if (count($requests) === 1) {
        graphqlAhead($requests[0]['query'], $requests[0]['variables']);

        return;
    }

    $payloads = array_map(
        static fn (array $request): string|false => json_encode(
            ['query' => $request['query'], 'variables' => $request['variables']]
        ),
        $requests
    );

    heyOgGraphqlStart(in_array(false, $payloads, true) ? false : graphqlBatchPayload($payloads));
}

function heyOgGraphqlStart(string|false $payload): void
{
    if ($payload === false || !heyOgHttpCanOverlap() || heyOgMetaGet('lens_down_until') > 0) {
        return;
    }

    $url = heyOgLensApiUrl();
    heyOgHttpStart(heyOgHttpKey($url, $payload), $url, heyOgGraphqlCurlOptions($url, $payload));
}

/** @param list<string> $payloads */
function graphqlBatchPayload(array $payloads): string
{
    return '[' . implode(',', $payloads) . ']';
}

/**
 * Independent GraphQL POSTs. Failures are null so one miss does not drop the rest.
 *
 * @param list<array{query: string, variables: array<string, mixed>}> $requests
 * @return list<array<string, mixed>|null>
 */
function graphqlFetchAllSettled(array $requests): array
{
    if ($requests === []) {
        return [];
    }

    if (heyOgLensBreakerBlocksFetch()) {
        throw new RuntimeException('Lens transport breaker: open');
    }

    $payloads = [];
    foreach ($requests as $request) {
        $payloads[] = json_encode(
            ['query' => $request['query'], 'variables' => $request['variables']],
            JSON_THROW_ON_ERROR
        );
    }

    if (
        count($payloads) > 1
        && function_exists('curl_multi_init')
        && function_exists('curl_init')
    ) {
        try {
            $settled = graphqlFetchAllSettledCurl($payloads);
            heyOgNoteGraphqlSuccess();

            return $settled;
        } catch (Throwable $error) {
            if (isLensTransportFailure($error)) {
                heyOgNoteGraphqlFailure($error);
                throw $error;
            }
        }
    }

    $results = [];
    foreach ($requests as $request) {
        try {
            $results[] = graphqlFetch($request['query'], $request['variables']);
        } catch (Throwable) {
            $results[] = null;
        }
    }

    return $results;
}

/**
 * One POST carrying a JSON array of operations. Lens answers with a matching
 * array, so N operations cost one connection instead of N. Entries that fail
 * become null (allSettled semantics). Throws only when the batch as a whole
 * fails, so graphqlFetchAllSettled() can retry each request individually.
 *
 * @param list<string> $payloads
 * @return list<array<string, mixed>|null>
 */
function graphqlFetchAllSettledCurl(array $payloads): array
{
    $body = heyOgCurlExec(heyOgLensApiUrl(), graphqlBatchPayload($payloads));

    if ($body === '') {
        throw new RuntimeException('empty response');
    }

    try {
        $decoded = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $jsonError) {
        throw new RuntimeException('invalid JSON (' . $jsonError->getMessage() . ')');
    }

    // A batched response is a list. Anything else means the endpoint answered
    // a single object (e.g. a global error) — let the caller fall back.
    if (!is_array($decoded) || !isset($decoded[0])) {
        throw new RuntimeException('expected batch array');
    }

    $results = [];

    foreach ($payloads as $index => $ignored) {
        $entry = $decoded[$index] ?? null;

        if (!is_array($entry)) {
            $results[$index] = null;
            continue;
        }

        try {
            $results[$index] = graphqlDecodeBatchEntry($entry);
        } catch (Throwable) {
            $results[$index] = null;
        }
    }

    ksort($results);

    return array_values($results);
}

/**
 * Decode a single entry of a batched GraphQL array response. Mirrors
 * graphqlDecodeResponse() semantics (throws when an entry has no payload).
 *
 * @param array<string, mixed> $entry
 * @return array<string, mixed>
 */
function graphqlDecodeBatchEntry(array $entry): array
{
    if (!empty($entry['errors']) && is_array($entry['errors'])) {
        $messages = array_map(
            static fn(array $error): string => (string) ($error['message'] ?? 'Unknown error'),
            $entry['errors']
        );
        $data = is_array($entry['data'] ?? null) ? $entry['data'] : [];
        $hasPayload = false;

        foreach ($data as $value) {
            if ($value !== null) {
                $hasPayload = true;
                break;
            }
        }

        if (!$hasPayload) {
            throw new RuntimeException(implode('; ', $messages));
        }

        error_log('[hey-og] Lens GraphQL partial errors: ' . implode('; ', $messages));

        return $data;
    }

    return is_array($entry['data'] ?? null) ? $entry['data'] : [];
}

/**
 * Transport options for every request to api.lens.xyz.
 *
 * CURL_IPRESOLVE_V4 makes libcurl resolve A records only, so a synchronous
 * getaddrinfo never waits out the AAAA timeout. The connect and transfer caps
 * start after that lookup; pinning the family is what removes the lookup wait.
 *
 * Curl treats a connect timeout of 0 as its built-in 300s, and a transfer
 * timeout of 0 as unlimited. Omit both unless a cap is set, and never install
 * the low-speed abort unless a window was asked for.
 *
 * @param array{connectTimeout?:int, lowSpeedLimit?:int, lowSpeedTime?:int, maxTime?:int} $limits
 * @return array<int, mixed>
 */
function heyLensCurlOptions(array $limits): array
{
    $options = [];

    if (defined('CURLOPT_ENCODING')) {
        $options[CURLOPT_ENCODING] = '';
    }

    if (defined('CURL_HTTP_VERSION_2TLS')) {
        $options[CURLOPT_HTTP_VERSION] = CURL_HTTP_VERSION_2TLS;
    } elseif (defined('CURL_HTTP_VERSION_1_1')) {
        $options[CURLOPT_HTTP_VERSION] = CURL_HTTP_VERSION_1_1;
    }

    if (defined('CURLPROTO_HTTPS')) {
        $options[CURLOPT_PROTOCOLS] = CURLPROTO_HTTPS;
        $options[CURLOPT_REDIR_PROTOCOLS] = CURLPROTO_HTTPS;
    }

    // cPanel's IPv6 route to api.lens.xyz blackholes. Linux retransmits the SYN
    // for about 8s and then curl gives up, so every post/profile render fell
    // through to the default title and cover.
    if (defined('CURLOPT_IPRESOLVE') && defined('CURL_IPRESOLVE_V4')) {
        $options[CURLOPT_IPRESOLVE] = CURL_IPRESOLVE_V4;
    }

    $connectTimeout = (int) ($limits['connectTimeout'] ?? 0);
    $maxTime = (int) ($limits['maxTime'] ?? 0);
    $lowSpeedTime = (int) ($limits['lowSpeedTime'] ?? 0);

    if ($connectTimeout > 0) {
        $options[CURLOPT_CONNECTTIMEOUT] = $connectTimeout;
    }

    if ($maxTime > 0) {
        $options[CURLOPT_TIMEOUT] = $maxTime;
    }

    if ($lowSpeedTime > 0) {
        $options[CURLOPT_LOW_SPEED_LIMIT] = (int) ($limits['lowSpeedLimit'] ?? 1);
        $options[CURLOPT_LOW_SPEED_TIME] = $lowSpeedTime;
    }

    return $options;
}

/**
 * @return array<int, mixed>
 */
function graphqlCurlOptions(string $payload): array
{
    return [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => lensGraphqlHttpHeaders($payload),
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_USERAGENT => HEY_OG_USER_AGENT
    ] + heyLensCurlOptions(heyOgGraphqlLimits());
}

/**
 * @return array<string, mixed>
 */
function graphqlFetchOnce(string $payload): array
{
    $errors = [];

    if (function_exists('curl_init')) {
        try {
            return graphqlDecodeResponse(graphqlFetchOnceCurl($payload));
        } catch (Throwable $error) {
            if (isGraphqlNotFoundMessage($error->getMessage()) || isLensTransportFailure($error)) {
                throw $error;
            }

            $errors[] = 'php-curl: ' . $error->getMessage();
        }
    }

    try {
        return graphqlDecodeResponse(graphqlFetchOnceCliCurl($payload));
    } catch (Throwable $error) {
        if (isGraphqlNotFoundMessage($error->getMessage()) || isLensTransportFailure($error)) {
            throw $error;
        }

        $errors[] = 'cli-curl: ' . $error->getMessage();
    }

    try {
        return graphqlDecodeResponse(graphqlFetchOnceStream($payload));
    } catch (Throwable $error) {
        $errors[] = 'stream: ' . $error->getMessage();
        throw new RuntimeException(
            'Lens GraphQL transport failed: ' . implode(' | ', $errors),
            0,
            $error
        );
    }
}

function graphqlCliCurlBinary(): ?string
{
    foreach (['/usr/bin/curl', '/usr/local/bin/curl', '/bin/curl'] as $path) {
        if (is_file($path) && is_executable($path)) {
            return $path;
        }
    }

    return null;
}

function graphqlFetchOnceCliCurl(string $payload): string
{
    $binary = graphqlCliCurlBinary();

    if ($binary === null) {
        throw new RuntimeException('curl binary missing');
    }

    if (!function_exists('proc_open')) {
        throw new RuntimeException('proc_open disabled');
    }

    $headerArgs = [];

    foreach (lensGraphqlHttpHeaders($payload) as $header) {
        $headerArgs[] = '-H';
        $headerArgs[] = $header;
    }

    $limits = heyOgGraphqlLimits();
    $limitArgs = [];

    if ($limits['connectTimeout'] > 0) {
        $limitArgs[] = '--connect-timeout';
        $limitArgs[] = (string) $limits['connectTimeout'];
    }

    if ($limits['maxTime'] > 0) {
        $limitArgs[] = '--max-time';
        $limitArgs[] = (string) $limits['maxTime'];
    }

    if ($limits['lowSpeedTime'] > 0) {
        $limitArgs[] = '--speed-limit';
        $limitArgs[] = (string) $limits['lowSpeedLimit'];
        $limitArgs[] = '--speed-time';
        $limitArgs[] = (string) $limits['lowSpeedTime'];
    }

    $command = array_merge(
        [
            $binary,
            '--silent',
            '--show-error',
            '--compressed',
            '--http1.1',
            '--ipv4'
        ],
        $limitArgs,
        [
            '-X',
            'POST',
            '-w',
            "\n__HEY_OG_HTTP__%{http_code}",
            LENS_API_URL
        ],
        $headerArgs,
        ['--data-binary', '@-']
    );

    $pipes = [];
    $process = proc_open(
        $command,
        [
            0 => ['pipe', 'r'],
            1 => ['pipe', 'w'],
            2 => ['pipe', 'w']
        ],
        $pipes,
        null,
        null,
        ['bypass_shell' => true]
    );

    if (!is_resource($process)) {
        throw new RuntimeException('proc_open failed');
    }

    fwrite($pipes[0], $payload);
    fclose($pipes[0]);
    $stdout = stream_get_contents($pipes[1]);
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $exitCode = proc_close($process);

    if (!is_string($stdout) || $stdout === '') {
        $detail = is_string($stderr) && $stderr !== '' ? trim($stderr) : 'empty stdout';
        $kind = heyOgClassifyCurlFailure($exitCode === 28 ? 28 : ($exitCode === 7 ? 7 : 0), $detail, 0);
        if ($kind !== null) {
            heyOgThrowTransport($kind, $detail . ' (exit ' . $exitCode . ')');
        }
        throw new RuntimeException($detail . ' (exit ' . $exitCode . ')');
    }

    $marker = "\n__HEY_OG_HTTP__";
    $markerAt = strrpos($stdout, $marker);

    if ($markerAt === false) {
        throw new RuntimeException('missing HTTP status in curl output');
    }

    $status = (int) substr($stdout, $markerAt + strlen($marker));
    $body = substr($stdout, 0, $markerAt);

    if ($status >= 500) {
        heyOgThrowTransport('http', 'HTTP ' . $status);
    }

    if ($status < 200 || $status >= 300) {
        throw new RuntimeException('HTTP ' . $status);
    }

    return $body;
}

function heyOgLensApiUrl(): string
{
    $override = getenv('HEY_OG_LENS_URL');

    if (is_string($override) && $override !== '') {
        return $override;
    }

    return LENS_API_URL;
}

/** @return array<int, mixed> */
function heyOgGraphqlCurlOptions(string $url, string $payload): array
{
    $options = graphqlCurlOptions($payload);
    if (str_starts_with($url, 'http://')) {
        unset($options[CURLOPT_PROTOCOLS], $options[CURLOPT_REDIR_PROTOCOLS]);
        if (defined('CURL_HTTP_VERSION_1_1')) {
            $options[CURLOPT_HTTP_VERSION] = CURL_HTTP_VERSION_1_1;
        }
    }

    return $options;
}

function heyOgCurlExec(string $url, string $payload): string
{
    heyOgSqliteReleaseAll();
    ['body' => $body, 'errno' => $errno, 'error' => $error, 'status' => $status] = heyOgHttpRead(
        heyOgHttpKey($url, $payload),
        $url,
        heyOgGraphqlCurlOptions($url, $payload)
    );

    if ($body === false || $errno !== 0) {
        $detail = $error !== '' ? $error : ('curl error ' . $errno);
        $kind = heyOgClassifyCurlFailure($errno, $detail, $status);
        if ($kind !== null) {
            heyOgThrowTransport($kind, $detail);
        }
        throw new RuntimeException($detail);
    }

    if ($status >= 500) {
        heyOgThrowTransport('http', 'HTTP ' . $status);
    }

    if ($status < 200 || $status >= 300) {
        throw new RuntimeException('HTTP ' . $status);
    }

    return is_string($body) ? $body : '';
}

function graphqlFetchOnceCurl(string $payload): string
{
    return heyOgCurlExec(heyOgLensApiUrl(), $payload);
}

function graphqlFetchOnceStream(string $payload): string
{
    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => implode("\r\n", lensGraphqlHttpHeaders($payload)) . "\r\n",
            'user_agent' => HEY_OG_USER_AGENT,
            'content' => $payload,
            'ignore_errors' => true,
            'protocol_version' => 1.1,
            'follow_location' => 0,
            // 0 would mean "use default_socket_timeout", which is 8s on some
            // hosts and is exactly how a render dies into the default cover.
            'timeout' => heyOgGraphqlLimits()['maxTime'] > 0
                ? heyOgGraphqlLimits()['maxTime']
                : 86400
        ],
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
            'SNI_enabled' => true,
            'peer_name' => 'api.lens.xyz'
        ],
        'socket' => [
            'bindto' => '0.0.0.0:0'
        ]
    ]);

    $response = @file_get_contents(heyOgLensApiUrl(), false, $context);

    if ($response === false) {
        $last = error_get_last();
        $detail = is_array($last) && isset($last['message'])
            ? (string) $last['message']
            : 'stream request failed';
        throw new RuntimeException($detail);
    }

    $headerLines = function_exists('http_get_last_response_headers')
        ? http_get_last_response_headers()
        : ($http_response_header ?? null);

    $status = 0;

    if (is_array($headerLines)) {
        foreach ($headerLines as $headerLine) {
            if (preg_match('/^HTTP\/\S+\s+(\d{3})/', (string) $headerLine, $matches) === 1) {
                $status = (int) $matches[1];
            }
        }
    }

    if ($status >= 500) {
        heyOgThrowTransport('http', 'HTTP ' . $status);
    }

    if ($status > 0 && ($status < 200 || $status >= 300)) {
        throw new RuntimeException('HTTP ' . $status);
    }

    return $response;
}

/**
 * @return array<string, mixed>
 */
function graphqlDecodeResponse(string $response): array
{
    if ($response === '') {
        throw new RuntimeException('Lens GraphQL transport failed: empty response');
    }

    try {
        $decoded = json_decode($response, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new RuntimeException(
            'Lens GraphQL transport failed: invalid JSON (' . $error->getMessage() . ')',
            0,
            $error
        );
    }

    if (!is_array($decoded)) {
        throw new RuntimeException('Lens GraphQL transport failed: invalid payload');
    }

    if (!empty($decoded['errors']) && is_array($decoded['errors'])) {
        $messages = array_map(
            static fn(array $error): string => (string) ($error['message'] ?? 'Unknown error'),
            $decoded['errors']
        );
        $data = is_array($decoded['data'] ?? null) ? $decoded['data'] : [];
        $hasPayload = false;
        foreach ($data as $value) {
            if ($value !== null) {
                $hasPayload = true;
                break;
            }
        }

        if (!$hasPayload) {
            throw new RuntimeException(implode('; ', $messages));
        }

        error_log('[hey-og] Lens GraphQL partial errors: ' . implode('; ', $messages));

        return $data;
    }

    return is_array($decoded['data'] ?? null) ? $decoded['data'] : [];
}

function loadSpaIndexHtml(): ?string
{
    $candidates = [
        __DIR__ . '/../index.html',
        __DIR__ . '/../../index.html',
        __DIR__ . '/../../dist/index.html'
    ];

    foreach ($candidates as $path) {
        if (!is_readable($path)) {
            continue;
        }

        $html = file_get_contents($path);

        if (is_string($html) && str_contains($html, 'id="_hey_"')) {
            return $html;
        }
    }

    return null;
}

/**
 * Non-sensitive boot cookies written by the client (theme / locale / signed-in
 * flag). Tokens are never stored here — only `hey_auth=1`.
 */
function heyOgHasAuthCookie(): bool
{
    return ($_COOKIE['hey_auth'] ?? '') === '1';
}

/**
 * Boot cookies change the HTML (language, theme, signed-in shell), and a CDN
 * cannot key on them. A response to a request carrying any of them must never
 * enter a shared cache; it keeps its short browser lifetime.
 */
function heyOgCookieSafeCacheControl(string $cacheControl): string
{
    if (preg_match('/(^|[\s,])public([\s,]|$)/i', $cacheControl) !== 1) {
        return $cacheControl;
    }

    foreach (['hey_auth', 'hey_locale', 'hey_theme', 'hey_ssr', 'hey_vw', 'hey_sv'] as $name) {
        if (isset($_COOKIE[$name])) {
            return 'private, max-age=60, stale-while-revalidate=3600';
        }
    }

    return $cacheControl;
}

/**
 * What Cloudflare may keep. Its cache key is the URL alone, while this HTML
 * also depends on the device and the language, so exactly one variant is
 * storable: the guest home on a phone in English. The Cache Rule in
 * docs/guest-html-cache.md lets only the same visitors read it; for anyone
 * else the answer here is no-store, so a wrong rule cannot mix variants up.
 */
function heyOgEdgeCacheControl(bool $isShared): string
{
    $accept = strtolower((string) ($_SERVER['HTTP_ACCEPT'] ?? ''));
    $agent = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
    $language = strtolower((string) ($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? ''));

    $isStorable = $isShared
        && ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET'
        && (string) ($_SERVER['REQUEST_URI'] ?? '') === '/'
        && !str_contains((string) ($_SERVER['HTTP_COOKIE'] ?? ''), 'hey_')
        && str_contains($accept, 'text/html')
        && !str_contains($accept, 'markdown')
        && str_contains($agent, 'Mobi')
        && preg_match('/iPad|Tablet|Kindle|Silk/i', $agent) !== 1
        && str_starts_with($language, 'en')
        && function_exists('heySvTier')
        && heySvTier() === 'mobile'
        && heySvLocale() === 'en';

    return $isStorable
        ? 'public, max-age=300, stale-while-revalidate=600, stale-if-error=3600'
        : 'no-store';
}

function heyOgBootLocale(): string
{
    $allowed = [
        'de' => true,
        'en' => true,
        'es' => true,
        'fr' => true,
        'id' => true,
        'ja' => true,
        'ms' => true,
        'ru' => true,
        'ta' => true,
        'tr' => true,
        'uk' => true,
        'vi' => true,
        'zh' => true
    ];
    $raw = strtolower((string) ($_COOKIE['hey_locale'] ?? ''));

    return isset($allowed[$raw]) ? $raw : 'en';
}

/** Resolved light/dark class for the first paint (system → light on the server). */
function heyOgBootThemeClass(): string
{
    $preference = (string) ($_COOKIE['hey_theme'] ?? 'system');

    if ($preference === 'dark') {
        return 'dark';
    }

    if ($preference === 'light') {
        return 'light';
    }

    return 'light';
}

/**
 * Apply boot cookies to the SPA shell and drop Discover early-feed work when
 * this request is not a guest home visit (logged-in or any non-home route).
 */
function heyOgApplyBootCookiesToSpaHtml(string $html, bool $isGuestHome): string
{
    $locale = heyOgBootLocale();
    $theme = heyOgBootThemeClass();
    $next = $html;

    if (preg_match('/<html\b[^>]*>/i', $next, $matches) === 1) {
        $tag = $matches[0];
        $tag = preg_replace('/\slang=(["\'])[^"\']*\1/i', '', $tag) ?? $tag;
        $tag = preg_replace('/\sclass=(["\'])[^"\']*\1/i', '', $tag) ?? $tag;
        $tag = preg_replace(
            '/\sstyle=(["\'])[^"\']*\1/i',
            '',
            $tag
        ) ?? $tag;
        $tag = rtrim(substr($tag, 0, -1))
            . ' lang="' . $locale . '"'
            . ' class="' . $theme . '"'
            . ' style="color-scheme: ' . $theme . '">';
        $next = preg_replace('/<html\b[^>]*>/i', $tag, $next, 1) ?? $next;
    }

    if ($isGuestHome) {
        return $next;
    }

    // Signed-in / non-home: do not download Discover early ranking.
    $next = preg_replace(
        '/<script\b[^>]*\bsrc=["\'][^"\']*earlyFeed[^"\']*["\'][^>]*><\/script>\s*/i',
        '',
        $next
    ) ?? $next;
    $next = preg_replace(
        '/<script\b[^>]*\bsrc=["\'][^"\']*early-feed[^"\']*["\'][^>]*><\/script>\s*/i',
        '',
        $next
    ) ?? $next;

    return $next;
}

function heyOgIsGuestHomeRequest(string $canonicalUrl): bool
{
    if (heyOgHasAuthCookie()) {
        return false;
    }

    $path = (string) (parse_url($canonicalUrl, PHP_URL_PATH) ?? '');

    return $path === '' || $path === '/';
}

/**
 * Hashed shell assets to advertise as preload hints.
 *
 * Cloudflare caches these Link headers on the document and replays them as a
 * 103 Early Hints response, so the browser starts fetching JS/CSS while PHP is
 * still blocked on Lens GraphQL. The URLs come from the same SPA shell PHP
 * already reads for SSR, so no hash is duplicated by hand.
 *
 * @return list<array{as: string, crossorigin: bool, href: string}>
 */
function resolveEarlyHintAssets(): array
{
    static $assets = null;

    if (is_array($assets)) {
        return $assets;
    }

    $assets = [];
    $html = loadSpaIndexHtml();

    if (!is_string($html)) {
        return $assets;
    }

    if (preg_match_all('/<link\b[^>]*\brel=["\']modulepreload["\'][^>]*>/i', $html, $modules) > 0) {
        foreach ($modules[0] as $tag) {
            if (preg_match('/\bhref=["\']([^"\']+)["\']/i', $tag, $matches) === 1) {
                $assets[] = ['as' => 'script', 'crossorigin' => true, 'href' => $matches[1]];
            }
        }
    }

    if (preg_match_all('/<link\b[^>]*\brel=["\']stylesheet["\'][^>]*>/i', $html, $styles) > 0) {
        foreach ($styles[0] as $tag) {
            if (preg_match('/\bhref=["\']([^"\']+)["\']/i', $tag, $matches) === 1) {
                /**
                 * The early hint has to carry the same credentials mode as the
                 * request it warms. Vite emits `<link rel="stylesheet" crossorigin>`,
                 * so a hint without `crossorigin` is discarded and the browser
                 * then fetches the stylesheet again — measured on production as
                 * two requests for the same CSS file plus a "preload is found but
                 * is not used because the request credentials mode does not match"
                 * console warning on every load.
                 *
                 * Read the attribute off the tag instead of assuming it, so a
                 * build that drops `crossorigin` keeps working either way.
                 */
                $assets[] = [
                    'as' => 'style',
                    'crossorigin' => preg_match('/\bcrossorigin\b/i', $tag) === 1,
                    'href' => $matches[1]
                ];
            }
        }
    }

    $seen = [];
    $unique = [];

    foreach ($assets as $asset) {
        if (isset($seen[$asset['href']])) {
            continue;
        }

        $seen[$asset['href']] = true;
        $unique[] = $asset;
    }

    $assets = $unique;

    return $assets;
}

/** Append preload Link headers (never replace the llms.txt Link header). */
function sendEarlyHintAssets(): void
{
    if (PHP_SAPI === 'cli') {
        return;
    }

    foreach (resolveEarlyHintAssets() as $asset) {
        $header = 'Link: <' . $asset['href'] . '>; rel=preload; as=' . $asset['as'];

        if ($asset['crossorigin']) {
            $header .= '; crossorigin';
        }

        header($header, false);
    }
}

function upsertMetaTag(string $html, string $attribute, string $key, string $content): string
{
    $safeKey = escapeHtml($key);
    $safeContent = escapeHtml($content);
    $tag = "<meta {$attribute}=\"{$safeKey}\" content=\"{$safeContent}\">";
    $pattern = '/<meta\s+[^>]*' . preg_quote($attribute, '/') . '=["\']' . preg_quote($key, '/') . '["\'][^>]*>/i';

    if (preg_match($pattern, $html) === 1) {
        return replaceFirstMatch($pattern, $tag, $html);
    }

    return replaceFirstMatch('/<\/head>/i', "    {$tag}\n  </head>", $html);
}

function upsertCanonicalLink(string $html, string $href): string
{
    $tag = '<link rel="canonical" href="' . escapeHtml($href) . '">';
    $pattern = '/<link\s+[^>]*rel=["\']canonical["\'][^>]*>/i';

    if (preg_match($pattern, $html) === 1) {
        return replaceFirstMatch($pattern, $tag, $html);
    }

    return replaceFirstMatch('/<\/title>/i', "</title>\n    {$tag}", $html);
}

function upsertAlternateLink(string $html, string $type, string $href): string
{
    $safeType = escapeHtml($type);
    $tag = '<link rel="alternate" type="' . $safeType . '" href="' . escapeHtml($href) . '">';
    $pattern = '/<link\s+[^>]*rel=["\']alternate["\'][^>]*type=["\']'
        . preg_quote($type, '/')
        . '["\'][^>]*>/i';

    if (preg_match($pattern, $html) === 1) {
        return replaceFirstMatch($pattern, $tag, $html);
    }

    return injectHeadSnippet($html, $tag);
}

function upsertDescribedByLink(string $html, string $href): string
{
    $tag = '<link rel="describedby" href="' . escapeHtml($href) . '">';
    $pattern = '/<link\s+[^>]*rel=["\']describedby["\'][^>]*>/i';

    if (preg_match($pattern, $html) === 1) {
        return replaceFirstMatch($pattern, $tag, $html);
    }

    return injectHeadSnippet($html, $tag);
}

function injectLlmsTxtDiscoveryLinks(string $html, string $canonicalUrl): string
{
    $next = upsertAlternateLink(
        $html,
        'text/markdown',
        markdownAbsoluteUrlFromCanonical($canonicalUrl)
    );

    return upsertDescribedByLink($next, rtrim(resolveSiteUrl(), '/') . '/llms.txt');
}

function heyOgReadDimension(mixed $value): ?int
{
    if (!is_numeric($value)) {
        return null;
    }

    $number = (int) round((float) $value);

    return $number > 0 ? $number : null;
}

function heyOgTruncateAlt(string $alt, int $max = 420): string
{
    if (mb_strlen($alt) <= $max) {
        return $alt;
    }

    return mb_substr($alt, 0, $max);
}

/**
 * ImageKit `tr:w-1200` keeps the ratio and upscales, so the declared width is 1200.
 *
 * @return array{height:int, width:int}|null
 */
function heyOgContentImageDimensions(?int $width, ?int $height): ?array
{
    if ($width === null || $height === null || $width <= 0 || $height <= 0) {
        return null;
    }

    return [
        'height' => max(1, (int) round(1200 * $height / $width)),
        'width' => 1200
    ];
}

/**
 * Share frames (X cards, LinkedIn, most chat clients) paint the image inside a
 * ~1.91:1 box and crop the overflow. A portrait screenshot loses more than
 * half of its height there and reads as an unwanted zoom, so those posts get a
 * card that shows the picture whole instead.
 */
function heyOgMediaNeedsContainCard(?int $width, ?int $height): bool
{
    if ($width === null || $height === null || $width <= 0 || $height <= 0) {
        return false;
    }

    $target = OG_CARD_WIDTH / OG_CARD_HEIGHT;
    $ratio = $width / $height;
    $retained = $ratio >= $target ? $target / $ratio : $ratio / $target;

    return $retained < 0.8;
}

const HEY_OG_PLAYER_MAX_EDGE = 1280;

/**
 * @return array{height:int, width:int}
 */
function heyOgFitPlayerDimensions(int $width, int $height): array
{
    $longEdge = max($width, $height);

    if ($longEdge <= HEY_OG_PLAYER_MAX_EDGE) {
        return ['height' => $height, 'width' => $width];
    }

    $scale = HEY_OG_PLAYER_MAX_EDGE / $longEdge;

    return [
        'height' => max(1, (int) round($height * $scale)),
        'width' => max(1, (int) round($width * $scale))
    ];
}

/**
 * @param list<string|array{alt?:string, height?:int|null, url?:string, width?:int|null}> $images
 * @return list<array{alt:string, height:?int, url:string, width:?int}>
 */
function heyOgExtraOgImageEntries(array $images): array
{
    $entries = [];

    foreach ($images as $image) {
        if (is_string($image)) {
            $url = trim($image);
            if ($url === '') {
                continue;
            }

            $entries[] = ['alt' => '', 'height' => null, 'url' => $url, 'width' => null];
            continue;
        }

        if (!is_array($image)) {
            continue;
        }

        $url = trim((string) ($image['url'] ?? ''));
        if ($url === '') {
            continue;
        }

        $width = heyOgReadDimension($image['width'] ?? null);
        $height = heyOgReadDimension($image['height'] ?? null);
        if ($width === null || $height === null) {
            $width = null;
            $height = null;
        }

        $entries[] = [
            'alt' => trim((string) ($image['alt'] ?? '')),
            'height' => $height,
            'url' => $url,
            'width' => $width
        ];
    }

    return $entries;
}

/**
 * @param list<string|array{alt?:string, height?:int|null, url?:string, width?:int|null}> $images
 */
function injectExtraOgImages(string $html, array $images): string
{
    $snippets = [];

    foreach (heyOgExtraOgImageEntries($images) as $entry) {
        $safe = escapeHtml($entry['url']);
        $snippets[] = '<meta property="og:image" content="' . $safe . '">';
        $snippets[] = '<meta name="twitter:image" content="' . $safe . '">';

        if ($entry['alt'] !== '') {
            $snippets[] = '<meta property="og:image:alt" content="' . escapeHtml($entry['alt']) . '">';
            $snippets[] = '<meta name="twitter:image:alt" content="'
                . escapeHtml(heyOgTruncateAlt($entry['alt']))
                . '">';
        }

        if ($entry['width'] !== null && $entry['height'] !== null) {
            $snippets[] = '<meta property="og:image:width" content="' . $entry['width'] . '">';
            $snippets[] = '<meta property="og:image:height" content="' . $entry['height'] . '">';
        }
    }

    if ($snippets === []) {
        return $html;
    }

    return injectHeadSnippet($html, implode("\n    ", $snippets));
}

function resolveTwitterCard(string $image, bool $hasContentMedia): string
{
    if (!$hasContentMedia) {
        return 'summary';
    }

    if ($image === DEFAULT_OG_IMAGE || $image === DEFAULT_AVATAR) {
        return 'summary';
    }

    return 'summary_large_image';
}

/**
 * @param list<array{label: string, value: string|int|float}> $entries
 * @return list<array{name: string, content: string}>
 */
function buildTwitterLabelMeta(array $entries): array
{
    $meta = [];
    $index = 1;

    foreach ($entries as $entry) {
        if ($index > 4) {
            break;
        }

        $label = trim((string) ($entry['label'] ?? ''));
        $value = trim((string) ($entry['value'] ?? ''));

        if ($label === '' || $value === '') {
            continue;
        }

        $meta[] = ['name' => 'twitter:label' . $index, 'content' => $label];
        $meta[] = ['name' => 'twitter:value' . $index, 'content' => $value];
        $index++;
    }

    return $meta;
}

/**
 * Adult and gambling names. Bio is not scanned.
 * Deployed PHP reads `public/og/` because `src/` is not on the origin.
 * `src/data/seoGoneProfiles.json` is the same list for the sitemap script.
 *
 * @return list<string>
 */
function heySeoGoneTerms(): array
{
    static $terms = null;

    if (is_array($terms)) {
        return $terms;
    }

    $decoded = heySeoReadJsonFile('seoGoneProfiles.json');
    $raw = is_array($decoded['terms'] ?? null) ? $decoded['terms'] : [];
    $terms = [];

    foreach ($raw as $term) {
        $normalized = heySeoNormalizeLabel((string) $term);
        if ($normalized !== '') {
            $terms[] = $normalized;
        }
    }

    return $terms;
}

/**
 * @return array{minAccountAgeDays:int, minFeedActions:int, minFollowers:int}
 */
function heySeoIndexPolicy(): array
{
    static $policy = null;

    if (is_array($policy)) {
        return $policy;
    }

    $decoded = heySeoReadJsonFile('seoIndexPolicy.json');
    $age = (int) ($decoded['minAccountAgeDays'] ?? 30);
    $actions = (int) ($decoded['minFeedActions'] ?? 3);
    $followers = (int) ($decoded['minFollowers'] ?? 5);
    $autoFollowers = (int) ($decoded['autoUsernameMaxFollowers'] ?? 50);

    $policy = [
        'autoUsernameMaxFollowers' => $autoFollowers > 0 ? $autoFollowers : 50,
        'minAccountAgeDays' => $age > 0 ? $age : 30,
        'minFeedActions' => $actions > 0 ? $actions : 3,
        'minFollowers' => $followers > 0 ? $followers : 5
    ];

    return $policy;
}

/**
 * @return array<string, mixed>
 */
function heySeoReadJsonFile(string $filename): array
{
    $path = __DIR__ . '/' . $filename;
    if (!is_file($path)) {
        return [];
    }

    $decoded = json_decode((string) file_get_contents($path), true);

    return is_array($decoded) ? $decoded : [];
}

function heySeoNormalizeLabel(string $value): string
{
    $lower = strtolower(trim($value));
    $stripped = preg_replace('/[^a-z0-9]+/', '', $lower);

    return is_string($stripped) ? $stripped : '';
}

function heySeoLabelMatchesGoneTerm(string $value): bool
{
    $normalized = heySeoNormalizeLabel($value);
    if ($normalized === '') {
        return false;
    }

    foreach (heySeoGoneTerms() as $term) {
        if (str_contains($normalized, $term)) {
            return true;
        }
    }

    return false;
}

function heySeoAccountIsGone(?array $account): bool
{
    if (!is_array($account)) {
        return false;
    }

    $localName = trim((string) ($account['username']['localName'] ?? ''));
    $displayName = trim((string) ($account['metadata']['name'] ?? ''));

    return heySeoLabelMatchesGoneTerm($localName)
        || heySeoLabelMatchesGoneTerm($displayName);
}

function heySeoMetadataIsAdult(?array $metadata): bool
{
    if (!is_array($metadata)) {
        return false;
    }

    return strtoupper(trim((string) ($metadata['contentWarning'] ?? ''))) === 'NSFW';
}

function heySeoPostIsGone(?array $post, ?array $author): bool
{
    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : null;

    return heySeoMetadataIsAdult($metadata) || heySeoAccountIsGone($author);
}

function heySeoAccountIsNew(?string $createdAt): bool
{
    $createdAt = trim((string) $createdAt);
    if ($createdAt === '') {
        return false;
    }

    try {
        $created = new DateTimeImmutable($createdAt);
    } catch (Throwable) {
        return false;
    }

    $ageDays = (time() - $created->getTimestamp()) / 86400;

    return $ageDays < heySeoIndexPolicy()['minAccountAgeDays'];
}

/**
 * Missing counts are not treated as low engagement. A stats outage must not
 * noindex every profile.
 */
function heySeoAccountIsLowEngagement(?int $followers, ?int $feedActions): bool
{
    if ($followers === null || $feedActions === null) {
        return false;
    }

    $policy = heySeoIndexPolicy();

    return $followers < $policy['minFollowers']
        && $feedActions < $policy['minFeedActions'];
}

/**
 * Handles that read as generated in bulk: all digits (`31110`) or digit,
 * letter, digits (`0o124`). Same rule as usernameLooksAutomated in
 * script/seoIndexPolicy.mjs.
 */
function heySeoUsernameLooksAutomated(?string $localName): bool
{
    $name = strtolower(trim((string) $localName));

    return $name !== ''
        && (preg_match('/^\d+$/', $name) === 1 || preg_match('/^\d[a-z]\d{2,5}$/', $name) === 1);
}

/**
 * Noindex for a profile (and the posts of its author) when Google would find
 * nothing there: a new account, one nobody follows and that rarely posts, one
 * with no post or bio of its own, or a bulk-made handle few follow. Unknown
 * values (null) never noindex, so a stats outage does not hide everyone.
 */
function heySeoShouldNoindexAccount(
    ?string $createdAt,
    ?int $followers,
    ?int $feedActions,
    ?int $originalPosts = null,
    ?string $bio = null,
    ?string $localName = null
): bool {
    if (heySeoAccountIsNew($createdAt) || heySeoAccountIsLowEngagement($followers, $feedActions)) {
        return true;
    }

    if ($originalPosts !== null && $bio !== null && $originalPosts <= 0 && trim($bio) === '') {
        return true;
    }

    return $followers !== null
        && $followers < heySeoIndexPolicy()['autoUsernameMaxFollowers']
        && heySeoUsernameLooksAutomated($localName);
}

/**
 * @param int|null $posts
 * @param int|null $comments
 * @param int|null $reposts
 * @param int|null $quotes
 */
function heySeoFeedActionCount(?int $posts, ?int $comments, ?int $reposts, ?int $quotes): ?int
{
    if ($posts === null || $comments === null || $reposts === null || $quotes === null) {
        return null;
    }

    return $posts + $comments + $reposts + $quotes;
}

function hasSensitiveContentWarning(?array $metadata): bool
{
    if (!is_array($metadata)) {
        return false;
    }

    $warning = strtoupper(trim((string) ($metadata['contentWarning'] ?? '')));

    return $warning === 'NSFW'
        || $warning === 'SENSITIVE'
        || $warning === 'SPOILER';
}

const HEY_SOCIAL_PAYMENT_POST_RULES = [
    '0xaf9f4b0586183ad2eeef22086835c83a455a2719',
    '0x4218b7165687efca2b6bdff543f18ee8e6d71cd8',
    '0x9060719480d5a431dd3ce865a1da97822288906e',
    '0xd95389272af8d8bacb81011b85e5ed651ecd0a45'
];

/** Followers-only and other non-payment gates stay out of logged-out SSR. */
function postHidesFromLoggedOut(?array $post): bool
{
    if (!is_array($post)) {
        return false;
    }

    $rules = [];
    foreach (['required', 'anyOf'] as $bucket) {
        $entries = $post['rules'][$bucket] ?? null;
        if (!is_array($entries)) {
            continue;
        }

        foreach ($entries as $rule) {
            if (is_array($rule)) {
                $rules[] = $rule;
            }
        }
    }

    foreach ($rules as $rule) {
        $type = strtoupper(trim((string) ($rule['type'] ?? '')));
        if ($type === 'FOLLOWERS_ONLY') {
            return true;
        }

        if ($type !== 'UNKNOWN') {
            continue;
        }

        $address = strtolower(trim((string) ($rule['address'] ?? '')));
        if (!in_array($address, HEY_SOCIAL_PAYMENT_POST_RULES, true)) {
            return true;
        }
    }

    return false;
}

function postIsSeoExcluded(?array $post): bool
{
    if (!is_array($post) || !empty($post['isDeleted']) || postHidesFromLoggedOut($post)) {
        return true;
    }

    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : null;

    return hasSensitiveContentWarning($metadata);
}

/**
 * Nested parentItem, root first is not required: each node points at its parent.
 * Stops at 10 ancestors. URL only, so a private ancestor's text is not copied.
 *
 * @param array<string, mixed>|null $commentOn
 * @return array<string, mixed>|null
 */
function buildCommentParentItemChain(?array $commentOn, string $siteUrl, int $depth = 0): ?array
{
    if ($depth >= 10 || !is_array($commentOn)) {
        return null;
    }

    if (postIsSeoExcluded($commentOn)) {
        return buildCommentParentItemChain(
            is_array($commentOn['commentOn'] ?? null) ? $commentOn['commentOn'] : null,
            $siteUrl,
            $depth + 1
        );
    }

    $slug = trim((string) ($commentOn['slug'] ?? ''));
    if ($slug === '') {
        return buildCommentParentItemChain(
            is_array($commentOn['commentOn'] ?? null) ? $commentOn['commentOn'] : null,
            $siteUrl,
            $depth + 1
        );
    }

    $url = $siteUrl . '/posts/' . $slug;
    $node = [
        '@id' => $url . '#post',
        '@type' => 'WebPage',
        'url' => $url
    ];
    $parent = buildCommentParentItemChain(
        is_array($commentOn['commentOn'] ?? null) ? $commentOn['commentOn'] : null,
        $siteUrl,
        $depth + 1
    );
    if ($parent !== null) {
        $node['parentItem'] = $parent;
    }

    return $node;
}

function heyOgCommentOnSelection(int $depth): string
{
    require_once __DIR__ . '/postMetadataSelection.inc.php';

    $leaf = 'slug isDeleted metadata { ' . OG_POST_CONTENT_WARNING_SELECTION
        . ' } rules { required { type address } anyOf { type address } }';
    $selection = $leaf;

    for ($i = 1; $i < $depth; $i++) {
        $selection = $leaf . ' commentOn { ' . $selection . ' }';
    }

    return $selection;
}

function heyOgProfileContentTab(string $raw): ?string
{
    $tab = strtolower(trim($raw));

    if (in_array($tab, ['media', 'replies', 'collects'], true)) {
        return $tab;
    }

    return null;
}

function heyOgClientIp(): string
{
    $forwarded = trim((string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? ''));
    if (filter_var($forwarded, FILTER_VALIDATE_IP) !== false) {
        return $forwarded;
    }

    $remote = trim((string) ($_SERVER['REMOTE_ADDR'] ?? ''));
    if (filter_var($remote, FILTER_VALIDATE_IP) !== false) {
        return $remote;
    }

    return '';
}

function heyOgMaybeRateLimitPublicRequest(): void
{
    if (PHP_SAPI === 'cli') {
        return;
    }

    $ip = heyOgClientIp();
    if ($ip === '' || heyOgConsumeRequestBudget($ip, microtime(true))) {
        return;
    }

    http_response_code(429);
    header('Retry-After: 1');
    header('X-Hey-OG-Reason: rate-limit');
    header('Cache-Control: private, no-store');
    header('Content-Type: text/plain; charset=utf-8');
    echo "Too Many Requests\n";
    exit;
}

function buildOembedUrl(string $siteUrl, string $canonicalUrl): string
{
    return $siteUrl . '/oembed?format=json&url=' . rawurlencode($canonicalUrl);
}

function upsertJsonLdBlock(string $html, ?array $jsonLd): string
{
    if ($jsonLd === null) {
        return $html;
    }

    $block = buildHtmlScriptTag(
        encodeJsonForHtml($jsonLd),
        [
            'data-hey-schema' => 'ssr',
            'type' => 'application/ld+json'
        ]
    );
    $pattern = '/<script\b[^>]*type=["\']application\/ld\+json["\'][^>]*>.*?<\/script>/is';

    if (preg_match($pattern, $html) === 1) {
        return replaceFirstMatch($pattern, $block, $html);
    }

    return replaceFirstMatch('/<\/head>/i', "    {$block}\n  </head>", $html);
}

function injectHeadSnippet(string $html, string $snippet): string
{
    return replaceFirstMatch('/<\/head>/i', "    {$snippet}\n  </head>", $html);
}

/**
 * Insert hidden prerender HTML as a sibling before #_hey_root so React can
 * mount without wiping SEO content (inject for all, never paint).
 */
function injectBodySnippet(string $html, string $snippet): string
{
    $next = $html;

    if (!str_contains($next, 'id="hey-prerender-style"') && !str_contains($next, "id='hey-prerender-style'")) {
        $next = injectHeadSnippet($next, PRERENDER_STYLE_BLOCK);
    }

    if ($snippet === '') {
        return $next;
    }

    $rootPattern = '/(<div[^>]*\bid=["\']_hey_root["\'][^>]*>)/i';

    if (preg_match($rootPattern, $next, $rootMatches) === 1) {
        return replaceFirstMatch($rootPattern, $snippet . $rootMatches[1], $next);
    }

    // Ensure a React mount node exists, then inject prerender before it.
    $mainOpenPattern = '/(<main[^>]*\bid=["\']_hey_["\'][^>]*>)/i';

    if (preg_match($mainOpenPattern, $next, $matches) === 1) {
        $mount = '<div id="_hey_root" class="flex h-full min-h-0 flex-1 flex-col"></div>';

        return replaceFirstMatch(
            $mainOpenPattern,
            $matches[1] . $snippet . $mount,
            $next
        );
    }

    return replaceFirstMatch('/<\/main>/i', $snippet . '</main>', $next);
}

function spaShellFingerprint(): string
{
    static $fingerprint = null;

    if (is_string($fingerprint)) {
        return $fingerprint;
    }

    $html = loadSpaIndexHtml();
    $fingerprint = is_string($html) ? hash('sha256', $html) : 'missing-shell';

    return $fingerprint;
}

/** Cache keys include shell fingerprint and must use canonical path only (no query). */
function buildOgCacheKey(string $logicalKey): string
{
    return spaShellFingerprint() . ':' . $logicalKey;
}

function readOgHtmlCache(
    string $cacheKey,
    int $ttlSeconds = 3600,
    bool $allowStale = false
): ?string {
    return heyOgCacheReadHtml($cacheKey, $ttlSeconds, $allowStale);
}

const HEY_OG_SUPPORTED_LOCALES = ['de', 'en', 'es', 'fr', 'id', 'ja', 'ms', 'ru', 'ta', 'tr', 'uk', 'vi', 'zh'];

/** Validated `?tl={locale}` query parameter for Reddit-style translated URLs. */
function heyOgRequestedTlLocale(): ?string
{
    $raw = strtolower(trim((string) ($_GET['tl'] ?? '')));

    return $raw !== '' && in_array($raw, HEY_OG_SUPPORTED_LOCALES, true) ? $raw : null;
}

/**
 * Build `hreflang:{code}|{href}` alternate link entries for `buildOgHtml()`.
 *
 * @param list<string> $locales
 * @return list<string>
 */
function heyOgHreflangLinks(string $baseUrl, array $locales): array
{
    $links = ['hreflang:x-default|' . $baseUrl, 'hreflang:en|' . $baseUrl];
    $seen = ['x-default' => true, 'en' => true];

    foreach ($locales as $loc) {
        $code = strtolower(trim($loc));
        if ($code === '' || isset($seen[$code]) || !in_array($code, HEY_OG_SUPPORTED_LOCALES, true)) {
            continue;
        }
        $seen[$code] = true;
        $links[] = 'hreflang:' . $code . '|' . $baseUrl . '?tl=' . $code;
    }

    return $links;
}

/**
 * Build a stable per-text translation cache key (content hash + target locale)
 * so reordering or adding/removing neighboring items never invalidates entries.
 */
function heyOgTranslationCacheKey(string $content, string $targetLocale): string
{
    return hash('sha256', $content) . ':' . strtolower(trim($targetLocale));
}

/** A text without a translation is asked about again after this long. */
const HEY_OG_TRANSLATION_MISS_SECONDS = 86400;
/** translationConstants.ts: what this pipeline stored passed every check before it was stored. */
const HEY_OG_TRANSLATION_PIPELINE = 'structure-v17';

/**
 * For a Chinese reader the function turns Traditional into Simplified before it
 * hashes a text, so only the function can find that one.
 *
 * @param array{content: string, targetLocale: string} $entry
 */
function heyOgIsConvertedChinese(array $entry): bool
{
    return $entry['targetLocale'] === 'zh' && preg_match('/\p{Han}/u', $entry['content']) === 1;
}

/**
 * Translations stored for texts in one language, read from the database
 * instead of through the `translate` function.
 *
 * @param array<string, array{content: string, id: string, targetLocale: string}> $entries
 * @return array{found: array<string, string>, unsure: list<string>}|null ids; `unsure` are rows
 *   of an older pipeline, which only the function can judge. Null when the database does not answer.
 */
function heyOgReadStoredTranslations(array $entries, string $locale): ?array
{
    $idsByHash = [];
    $unsure = [];

    foreach ($entries as $id => $entry) {
        if (heyOgIsConvertedChinese($entry)) {
            $unsure[$id] = $id;
            continue;
        }

        $idsByHash[hash('sha256', $entry['content'])][] = $id;

        foreach (HEY_COPY_LEGACY_TEXT_VERSIONS as $version) {
            $idsByHash[hash('sha256', $entry['content'] . '|' . $version)][] = $id;
        }
    }

    $rows = $idsByHash === [] ? [] : heyCopyAsk('rpc/get_post_translations', [
        'p_hashes' => array_map(strval(...), array_keys($idsByHash)),
        'p_locale' => $locale
    ], 2);

    if ($rows === null) {
        return null;
    }

    $found = [];

    foreach ($rows as $row) {
        $translated = trim((string) ($row['translated_content'] ?? ''));

        if ($translated === '' || !empty($row['is_noop'])) {
            continue;
        }

        foreach ($idsByHash[(string) ($row['content_hash'] ?? '')] ?? [] as $id) {
            if (($row['pipeline_version'] ?? null) === HEY_OG_TRANSLATION_PIPELINE) {
                $found[$id] = $translated;
            } else {
                $unsure[$id] = $id;
            }
        }
    }

    return ['found' => $found, 'unsure' => array_values(array_diff_key($unsure, $found))];
}

/**
 * Stored translations for these texts, never a new one. Asked for in this
 * order: this server's own cache, the copy of what is stored at all, the
 * database, and the `translate` function (`cacheOnly`) for what is left.
 *
 * @param list<array{id: string, content: string, targetLocale: string}> $items
 * @return array<string, string> id => translatedContent
 */
function heyOgFetchCachedTranslations(array $items, ?int $ttl = null, bool $onlyStart = false): array
{
    if ($items === [] || !function_exists('heyPublicEnv')) {
        return [];
    }

    $normalized = [];
    $keyById = [];
    $keysToLookup = [];

    foreach ($items as $item) {
        if (!is_array($item)) {
            continue;
        }

        $id = trim((string) ($item['id'] ?? ''));
        $content = trim((string) ($item['content'] ?? ''));
        $locale = strtolower(trim((string) ($item['targetLocale'] ?? '')));

        if ($id === '' || $content === '' || $locale === '') {
            continue;
        }

        $cacheKey = heyOgTranslationCacheKey($content, $locale);
        $keyById[$id] = $cacheKey;
        $keysToLookup[$cacheKey] = true;
        $normalized[$id] = [
            'content' => $content,
            'id' => $id,
            'targetLocale' => $locale
        ];
    }

    // Nothing to translate -> do not call API and do not touch cache.
    if ($normalized === []) {
        return [];
    }

    $effectiveTtl = ($ttl !== null && $ttl > 0) ? $ttl : heyOgCacheBucketTtl('translate');
    $now = heyOgDiskCacheNow();
    $cachedRows = heyOgCacheGetMany('translate', array_keys($keysToLookup));
    $out = [];
    $missing = [];
    $staleById = [];

    foreach ($normalized as $id => $entry) {
        $cacheKey = $keyById[$id];
        $row = $cachedRows[$cacheKey] ?? null;

        if (is_array($row)) {
            $env = heyOgCacheDecodeEnvelope($row['body']);

            if ($env !== null && $env['status'] === 'found' && is_string($env['value']) && $env['value'] !== '') {
                if ($row['expires_at'] >= $now) {
                    $out[$id] = $env['value'];
                    continue;
                }

                $staleById[$id] = $env['value'];
            } elseif ($env !== null && $env['status'] !== 'found' && $row['expires_at'] >= $now) {
                continue;
            }
        }

        if (!heyOgIsConvertedChinese($entry) && heyCopyTextLocales($entry['content'], [$entry['targetLocale']]) === []) {
            continue;
        }

        $missing[$id] = $entry;
    }

    if ($missing === []) {
        return $out;
    }

    $remember = static function (array $translatedById) use ($effectiveTtl, $keyById): void {
        $now = heyOgDiskCacheNow();
        $writes = [];

        foreach ($translatedById as $id => $translated) {
            $body = $translated === null ? heyOgCacheEncodeEmpty() : heyOgCacheEncodeFound($translated);

            if ($body !== null) {
                $writes[] = [
                    'body' => $body,
                    'expires_at' => $now + ($translated === null ? HEY_OG_TRANSLATION_MISS_SECONDS : $effectiveTtl),
                    'key' => $keyById[$id],
                    'stored_at' => $now
                ];
            }
        }

        if ($writes !== []) {
            heyOgCachePutMany('translate', $writes);
        }
    };
    $locales = array_values(array_unique(array_column($missing, 'targetLocale')));

    if (count($locales) === 1 && !$onlyStart) {
        $stored = heyOgReadStoredTranslations($missing, $locales[0]);

        if ($stored !== null) {
            $out += $stored['found'];
            $unsure = array_intersect_key($missing, array_flip($stored['unsure']));
            $remember($stored['found'] + array_fill_keys(array_keys(array_diff_key($missing, $unsure)), null));
            $missing = $unsure;

            if ($missing === []) {
                return $out;
            }
        }
    }

    $url = rtrim((string) heyPublicEnv('VITE_SUPABASE_URL'), '/');
    $key = (string) heyPublicEnv('VITE_SUPABASE_ANON_KEY');

    if ($url === '' || $key === '') {
        return $out + $staleById;
    }

    $payload = json_encode(['cacheOnly' => true, 'items' => array_values($missing)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (!is_string($payload)) {
        return $out + $staleById;
    }

    $request = [
        'body' => $payload,
        'headers' => [
            'Accept: application/json',
            "Authorization: Bearer {$key}",
            "apikey: {$key}",
            'Content-Type: application/json'
        ],
        'timeout' => 2,
        'url' => $url . '/functions/v1/translate'
    ];

    if ($onlyStart) {
        heyOgSideStart($request);

        return $out;
    }

    $raw = heyOgSideRead($request);

    if ($raw === null || trim($raw) === '') {
        return $out + $staleById;
    }

    $decoded = json_decode($raw, true);
    $rows = is_array($decoded['results'] ?? null) ? $decoded['results'] : [];

    if ($rows === []) {
        foreach (explode("\n", $raw) as $line) {
            $trimmed = trim($line);
            if ($trimmed === '') {
                continue;
            }
            $entry = json_decode($trimmed, true);
            if (is_array($entry)) {
                $rows[] = $entry;
            }
        }
    }

    // Empty result ([] or {}) -> never write to cache.
    if ($rows === []) {
        return $out + $staleById;
    }

    $answered = [];

    foreach ($rows as $row) {
        $id = is_array($row) ? (string) ($row['id'] ?? '') : '';

        // An error is not an answer: it is asked again the next time.
        if ($id === '' || !isset($missing[$id]) || !empty($row['error'])) {
            continue;
        }

        $translated = trim((string) ($row['translatedContent'] ?? ''));
        $answered[$id] = $translated === '' ? null : $translated;
    }

    $remember($answered);

    return $out + array_filter($answered, is_string(...)) + $staleById;
}

function writeOgHtmlCache(string $cacheKey, string $body, ?int $ttlSeconds = null): void
{
    heyOgCacheWriteHtml($cacheKey, $body, $ttlSeconds);
}

function forgetOgHtmlCache(string $cacheKey): void
{
    heyOgCacheDelete('html', $cacheKey);
}

/**
 * @param list<string> $extraOgImages Additional og:image / twitter:image URLs
 * @param list<string> $alternateLinks Absolute URLs for oEmbed / RSS alternate links as
 *   "type|href" pairs, e.g. "application/json+oembed|https://…"
 */
function injectOgMetaIntoSpaHtml(
    string $html,
    string $canonicalUrl,
    string $title,
    string $description,
    string $image,
    string $ogType,
    ?array $jsonLd,
    bool $noIndex,
    array $extraMeta,
    ?string $preloadImage = null,
    ?array $pageBootstrap = null,
    ?string $preloadImageSrcSet = null,
    ?string $preloadImageSizes = null,
    ?string $pageBootstrapId = null,
    ?string $bodySnippet = null,
    string $twitterCard = 'summary_large_image',
    array $extraOgImages = [],
    array $alternateLinks = []
): string {
    $html = heyOgApplyBootCookiesToSpaHtml(
        $html,
        heyOgIsGuestHomeRequest($canonicalUrl)
    );

    $next = replaceFirstMatch(
        '/<title>.*?<\/title>/is',
        '<title>' . escapeHtml($title) . '</title>',
        $html
    );

    $next = upsertMetaTag($next, 'name', 'description', $description);
    $next = upsertCanonicalLink($next, $canonicalUrl);
    $next = injectLlmsTxtDiscoveryLinks($next, $canonicalUrl);
    // noindex keeps `follow`: links out of a page left out of search still
    // lead crawlers to the pages that are in it.
    $next = upsertMetaTag(
        $next,
        'name',
        'robots',
        $noIndex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1'
    );
    $next = upsertMetaTag($next, 'property', 'og:type', $ogType);
    $next = upsertMetaTag($next, 'property', 'og:url', $canonicalUrl);
    $next = upsertMetaTag($next, 'property', 'og:title', $title);
    $next = upsertMetaTag($next, 'property', 'og:description', $description);
    $next = upsertMetaTag($next, 'property', 'og:image', $image);
    $next = upsertMetaTag($next, 'property', 'og:image:secure_url', $image);
    $next = upsertMetaTag($next, 'property', 'og:site_name', 'Hey');
    $next = upsertMetaTag($next, 'property', 'og:logo', HEY_OG_LOGO_URL);
    $next = upsertMetaTag($next, 'name', 'twitter:card', $twitterCard);
    $next = upsertMetaTag($next, 'name', 'twitter:site', HEY_TWITTER_SITE);
    $next = upsertMetaTag($next, 'name', 'twitter:url', $canonicalUrl);
    $next = upsertMetaTag($next, 'name', 'twitter:title', $title);
    $next = upsertMetaTag($next, 'name', 'twitter:description', $description);
    $next = upsertMetaTag($next, 'name', 'twitter:image', $image);

    if ($image !== DEFAULT_OG_IMAGE) {
        $strippedWidth = preg_replace('/\s*<meta\s+[^>]*property=["\']og:image:width["\'][^>]*>/i', '', $next);
        $next = is_string($strippedWidth) ? $strippedWidth : $next;
        $strippedHeight = preg_replace('/\s*<meta\s+[^>]*property=["\']og:image:height["\'][^>]*>/i', '', $next);
        $next = is_string($strippedHeight) ? $strippedHeight : $next;
    } else {
        $next = upsertMetaTag($next, 'property', 'og:image:width', '1200');
        $next = upsertMetaTag($next, 'property', 'og:image:height', '630');
    }

    $strippedAlt = preg_replace(
        '/\s*<meta\s+[^>]*(?:property|name)=["\'](?:og:image:alt|twitter:image:alt)["\'][^>]*>/i',
        '',
        $next
    );
    $next = is_string($strippedAlt) ? $strippedAlt : $next;

    $articleTags = [];
    foreach ($extraMeta as $meta) {
        $attribute = isset($meta['property']) ? 'property' : 'name';
        $key = (string) ($meta[$attribute] ?? '');
        $content = (string) ($meta['content'] ?? '');

        if ($key === '' || $content === '') {
            continue;
        }

        if ($attribute === 'property' && $key === 'article:tag') {
            $articleTags[] = $content;
            continue;
        }

        $next = upsertMetaTag($next, $attribute, $key, $content);
    }

    if ($articleTags !== []) {
        $tagSnippets = [];
        foreach ($articleTags as $tag) {
            $tagSnippets[] = '<meta property="article:tag" content="' . escapeHtml($tag) . '">';
        }
        $next = injectHeadSnippet($next, implode("\n    ", $tagSnippets));
    }

    $next = injectExtraOgImages($next, $extraOgImages);

    foreach ($alternateLinks as $alternate) {
        $parts = explode('|', $alternate, 2);
        if (count($parts) !== 2) {
            continue;
        }

        [$type, $href] = $parts;
        if ($type === '' || $href === '') {
            continue;
        }

        if (str_starts_with($type, 'hreflang:')) {
            $langCode = substr($type, 9);
            if ($langCode !== '') {
                $next = injectHeadSnippet(
                    $next,
                    '<link rel="alternate" hreflang="' . escapeHtml($langCode) . '" href="' . escapeHtml($href) . '">'
                );
            }
            continue;
        }

        $next = upsertAlternateLink($next, $type, $href);
    }

    if (is_string($preloadImage) && $preloadImage !== '') {
        $preloadAttributes = 'rel="preload" as="image" fetchpriority="high" href="'
            . escapeHtml($preloadImage)
            . '"';

        if (
            is_string($preloadImageSrcSet)
            && $preloadImageSrcSet !== ''
            && is_string($preloadImageSizes)
            && $preloadImageSizes !== ''
        ) {
            $preloadAttributes .= ' imagesrcset="'
                . escapeHtml($preloadImageSrcSet)
                . '" imagesizes="'
                . escapeHtml($preloadImageSizes)
                . '"';
        }

        $next = injectHeadSnippet(
            $next,
            '<link ' . $preloadAttributes . '>'
        );
        $next = demoteBootLogoPriority($next);
    }

    if (is_array($pageBootstrap) && $pageBootstrap !== []) {
        $bootstrapId = is_string($pageBootstrapId) && $pageBootstrapId !== ''
            ? $pageBootstrapId
            : '__HEY_PROFILE_BOOTSTRAP__';
        $next = injectHeadSnippet(
            $next,
            buildHtmlScriptTag(
                encodeJsonForHtml($pageBootstrap),
                [
                    'id' => $bootstrapId,
                    'type' => 'application/json'
                ]
            )
        );
    }

    $next = upsertJsonLdBlock($next, $jsonLd);

    return injectBodySnippet($next, is_string($bodySnippet) ? $bodySnippet : '');
}

/**
 * @param list<string> $extraOgImages
 * @param list<string> $alternateLinks "type|href" pairs
 */
function buildOgHtml(
    string $canonicalUrl,
    string $title,
    string $description,
    string $image,
    string $ogType = 'website',
    ?array $jsonLd = null,
    bool $noIndex = false,
    array $extraMeta = [],
    ?string $preloadImage = null,
    ?array $pageBootstrap = null,
    ?string $preloadImageSrcSet = null,
    ?string $preloadImageSizes = null,
    ?string $pageBootstrapId = null,
    ?string $bodySnippet = null,
    string $twitterCard = 'summary_large_image',
    array $extraOgImages = [],
    array $alternateLinks = []
): string {
    $spaHtml = loadSpaIndexHtml();

    if ($spaHtml !== null) {
        return injectOgMetaIntoSpaHtml(
            $spaHtml,
            $canonicalUrl,
            $title,
            $description,
            $image,
            $ogType,
            $jsonLd,
            $noIndex,
            $extraMeta,
            $preloadImage,
            $pageBootstrap,
            $preloadImageSrcSet,
            $preloadImageSizes,
            $pageBootstrapId,
            $bodySnippet,
            $twitterCard,
            $extraOgImages,
            $alternateLinks
        );
    }

    $safeTitle = escapeHtml($title);
    $safeDescription = escapeHtml($description);
    $safeImage = escapeHtml($image);
    $safeUrl = escapeHtml($canonicalUrl);
    $safeType = escapeHtml($ogType);
    $safeTwitterCard = escapeHtml($twitterCard);
    $safeTwitterSite = escapeHtml(HEY_TWITTER_SITE);
    $safeLogo = escapeHtml(HEY_OG_LOGO_URL);
    $robots = $noIndex
        ? 'noindex,follow'
        : 'index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1';

    $imageDimensions = $image === DEFAULT_OG_IMAGE
        ? "\n    <meta property=\"og:image:width\" content=\"1200\" />"
            . "\n    <meta property=\"og:image:height\" content=\"630\" />"
        : '';

    $extraMetaBlock = '';
    foreach ($extraMeta as $meta) {
        $attribute = isset($meta['property']) ? 'property' : 'name';
        $key = escapeHtml((string) ($meta[$attribute] ?? ''));
        $content = escapeHtml((string) ($meta['content'] ?? ''));

        if ($key === '' || $content === '') {
            continue;
        }

        $extraMetaBlock .= "\n    <meta {$attribute}=\"{$key}\" content=\"{$content}\" />";
    }

    foreach (heyOgExtraOgImageEntries($extraOgImages) as $extraImage) {
        $safeExtra = escapeHtml($extraImage['url']);
        $extraMetaBlock .= "\n    <meta property=\"og:image\" content=\"{$safeExtra}\" />";
        $extraMetaBlock .= "\n    <meta name=\"twitter:image\" content=\"{$safeExtra}\" />";
        if ($extraImage['alt'] !== '') {
            $safeAlt = escapeHtml($extraImage['alt']);
            $safeTwitterAlt = escapeHtml(heyOgTruncateAlt($extraImage['alt']));
            $extraMetaBlock .= "\n    <meta property=\"og:image:alt\" content=\"{$safeAlt}\" />";
            $extraMetaBlock .= "\n    <meta name=\"twitter:image:alt\" content=\"{$safeTwitterAlt}\" />";
        }
        if ($extraImage['width'] !== null && $extraImage['height'] !== null) {
            $extraMetaBlock .= "\n    <meta property=\"og:image:width\" content=\"{$extraImage['width']}\" />";
            $extraMetaBlock .= "\n    <meta property=\"og:image:height\" content=\"{$extraImage['height']}\" />";
        }
    }

    foreach ($alternateLinks as $alternate) {
        $parts = explode('|', $alternate, 2);
        if (count($parts) !== 2) {
            continue;
        }
        [$type, $href] = $parts;
        if ($type === '' || $href === '') {
            continue;
        }
        $extraMetaBlock .= "\n    <link rel=\"alternate\" type=\""
            . escapeHtml($type)
            . '" href="'
            . escapeHtml($href)
            . '" />';
    }

    $jsonLdBlock = '';
    if ($jsonLd !== null) {
        $jsonLdBlock = "\n    " . buildHtmlScriptTag(
            encodeJsonForHtml($jsonLd),
            [
                'data-hey-schema' => 'ssr',
                'type' => 'application/ld+json'
            ]
        );
    }

    $preloadBlock = '';
    if (is_string($preloadImage) && $preloadImage !== '') {
        $preloadBlock = "\n    <link rel=\"preload\" as=\"image\" fetchpriority=\"high\" href=\""
            . escapeHtml($preloadImage)
            . '"';
        if (
            is_string($preloadImageSrcSet)
            && $preloadImageSrcSet !== ''
            && is_string($preloadImageSizes)
            && $preloadImageSizes !== ''
        ) {
            $preloadBlock .= ' imagesrcset="'
                . escapeHtml($preloadImageSrcSet)
                . '" imagesizes="'
                . escapeHtml($preloadImageSizes)
                . '"';
        }
        $preloadBlock .= ' />';
    }

    $bootstrapBlock = '';
    if (is_array($pageBootstrap) && $pageBootstrap !== []) {
        $bootstrapId = is_string($pageBootstrapId) && $pageBootstrapId !== ''
            ? $pageBootstrapId
            : '__HEY_PROFILE_BOOTSTRAP__';
        $bootstrapBlock = "\n    " . buildHtmlScriptTag(
            encodeJsonForHtml($pageBootstrap),
            [
                'id' => $bootstrapId,
                'type' => 'application/json'
            ]
        );
    }

    $safeBodySnippet = is_string($bodySnippet) ? $bodySnippet : '';
    $safeMarkdownUrl = escapeHtml(markdownAbsoluteUrlFromCanonical($canonicalUrl));
    $safeLlmsUrl = escapeHtml(rtrim(resolveSiteUrl(), '/') . '/llms.txt');

    return <<<HTML
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{$safeTitle}</title>
    <meta name="description" content="{$safeDescription}" />
    <meta name="robots" content="{$robots}" />
    <link rel="canonical" href="{$safeUrl}" />
    <link rel="alternate" type="text/markdown" href="{$safeMarkdownUrl}" />
    <link rel="describedby" href="{$safeLlmsUrl}" />
    <meta property="og:type" content="{$safeType}" />
    <meta property="og:url" content="{$safeUrl}" />
    <meta property="og:title" content="{$safeTitle}" />
    <meta property="og:description" content="{$safeDescription}" />
    <meta property="og:image" content="{$safeImage}" />
    <meta property="og:image:secure_url" content="{$safeImage}" />{$imageDimensions}
    <meta property="og:site_name" content="Hey" />
    <meta property="og:logo" content="{$safeLogo}" />
    <meta name="twitter:card" content="{$safeTwitterCard}" />
    <meta name="twitter:site" content="{$safeTwitterSite}" />
    <meta name="twitter:url" content="{$safeUrl}" />
    <meta name="twitter:title" content="{$safeTitle}" />
    <meta name="twitter:description" content="{$safeDescription}" />
    <meta name="twitter:image" content="{$safeImage}" />{$extraMetaBlock}{$jsonLdBlock}{$preloadBlock}{$bootstrapBlock}
  </head>
  <body>
    <main id="_hey_">
      <h1>{$safeTitle}</h1>
      <p>{$safeDescription}</p>
      <p><a href="{$safeUrl}">{$safeTitle}</a></p>
      {$safeBodySnippet}
    </main>
  </body>
</html>
HTML;
}

/**
 * Flush the document, then refresh on shutdown. finish_request does not end
 * the process; the shutdown write still runs, and a lock winner finishes its
 * own render before the sidebar fetch.
 */
function heyOgRunDeferredSidebarRefresh(): void
{
    if (
        (
            empty($GLOBALS['HEY_OG_SIDEBAR_REFRESH'])
            && empty($GLOBALS['HEY_OG_DISCOVER_REFRESH'])
            && empty($GLOBALS['HEY_SV_LAYER_REFRESH'])
            && empty($GLOBALS['HEY_COPY_ROUND'])
        )
        || !empty($GLOBALS['HEY_OG_SIDEBAR_REFRESH_ARMED'])
    ) {
        return;
    }

    $GLOBALS['HEY_OG_SIDEBAR_REFRESH_ARMED'] = true;

    if (
        PHP_SAPI !== 'cli'
        && function_exists('fastcgi_finish_request')
        && empty($GLOBALS['HEY_OG_RESPONSE_FINISHED'])
    ) {
        fastcgi_finish_request();
        $GLOBALS['HEY_OG_RESPONSE_FINISHED'] = true;
    }

    register_shutdown_function(static function (): void {
        if (PHP_SAPI === 'cli' && getenv('HEY_OG_SIDEBAR_REFRESH') === '0') {
            return;
        }

        if (!empty($GLOBALS['HEY_OG_DISCOVER_REFRESH'])) {
            $GLOBALS['HEY_OG_DISCOVER_REFRESH'] = false;

            try {
                heyDiscoverRefresh();
            } catch (Throwable $error) {
                error_log('[hey-og] discover refresh failed: ' . $error->getMessage());
            }
        }

        // After the list: the new layer is drawn from the newest one.
        if (is_array($GLOBALS['HEY_SV_LAYER_REFRESH'] ?? null)) {
            $pending = $GLOBALS['HEY_SV_LAYER_REFRESH'];
            $GLOBALS['HEY_SV_LAYER_REFRESH'] = null;

            try {
                heySvRefreshLayer($pending);
            } catch (Throwable $error) {
                error_log('[hey-sv] layer refresh failed: ' . $error->getMessage());
            }
        }

        if (!empty($GLOBALS['HEY_OG_SIDEBAR_REFRESH'])) {
            $GLOBALS['HEY_OG_SIDEBAR_REFRESH'] = false;

            try {
                heyPublicSidebarRefresh();
            } catch (Throwable $error) {
                error_log(
                    '[hey-og] cache_set(sidebar) => false sqlite: '
                    . $error->getMessage()
                    . ' key='
                    . HEY_PUBLIC_SIDEBAR_CACHE_KEY
                );
            }
        }

        // Last: the first rounds take seconds.
        if (!empty($GLOBALS['HEY_COPY_ROUND'])) {
            $GLOBALS['HEY_COPY_ROUND'] = false;
            heyCopyRound();
        }
    });
}

function sendOgResponse(
    string $body,
    int $status = 200,
    bool $isErrorCard = false,
    ?string $cacheControl = null,
    string $ssrFlag = '1',
    string $cacheStatus = '',
    bool $continue = false
): void {
    if (!empty($GLOBALS['HEY_OG_RESPONSE_FINISHED'])) {
        exit;
    }
    if ($cacheStatus !== '') {
        header('X-Hey-OG-Cache: ' . $cacheStatus);
    }

    // Helps ops distinguish "lock stampede" from "SQLite/cache dir unwritable".
    if (function_exists('heyOgDiskCachePdo')) {
        $cacheBackend = heyOgDiskCachePdo() instanceof PDO ? 'sqlite' : 'none';
        header('X-Hey-OG-Cache-Backend: ' . $cacheBackend);
    }

    if (prefersMarkdownResponse()) {
        sendMarkdownResponse(
            buildAgentMarkdownFromOgHtml($body),
            $status,
            $isErrorCard,
            $cacheControl,
            $ssrFlag,
            estimateTokenCount($body),
            ogDocumentIsNoIndex($body)
        );
    }

    sendLlmsDiscoveryLinkHeader(true);

    if (!$isErrorCard && $status === 200) {
        // Only cacheable success documents negotiate on Accept. Error / no-cache
        // responses never reach a shared cache, so a Vary header there only
        // fragments the CDN key without changing what is served.
        header('Vary: Accept');
    }

    if (!$isErrorCard) {
        $body = heyOgAttachPublicSidebar($body);
    }

    if (!$isErrorCard && $status === 200) {
        heySvPinHomeFeed();
        $body = heyOgAttachDiscoverFeed($body);
    }

    if (!$isErrorCard && $status === 200) {
        // React's own markup, filled in PHP (serverViewPage.inc.php).
        // A server view failure must never cost the page itself.
        try {
            $body = heySvResponseAttach($body);
        } catch (Throwable $error) {
            error_log('[hey-sv] ' . $error->getMessage());
        }

        // With the page itself in the document, the app's files wait behind it
        // (heySvTakeAppScripts); announcing them here would undo that.
        if (!str_contains($body, 'id="_hey_sv"')) {
            sendEarlyHintAssets();
        }
    }

    $htmlCacheControl = is_string($cacheControl) && $cacheControl !== ''
        ? heyOgCookieSafeCacheControl($cacheControl)
        : (!$isErrorCard && $status === 200
            // SPA shell embeds hashed asset URLs; keep HTML cache short so deploys propagate.
            // Callers may pass a longer CDN edge policy (s-maxage) for hot public pages.
            ? heyOgCookieSafeCacheControl(
                'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
            )
            // Never let intermediaries cache error / fallback cards as the real page.
            : 'no-cache, must-revalidate');
    $isShared = preg_match('/(^|[\s,])public([\s,]|$)/i', $htmlCacheControl) === 1;
    $nonce = $isShared ? '' : createCspNonce();
    $body = $isShared
        ? str_replace(scriptNonceAttr(), '', $body)
        : applyCspNonce(ensureScriptNoncePlaceholders($body), $nonce);

    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    header('X-Hey-SSR: ' . $ssrFlag);
    $requestPath = (string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) ?? '');
    $allowEmbedAncestors = str_starts_with($requestPath, '/embed/posts/');
    sendDocumentSecurityHeaders();
    sendEnforcedCsp(
        $isShared
            ? buildSharedHtmlCsp($body, $allowEmbedAncestors)
            : buildHtmlCsp($nonce, $allowEmbedAncestors)
    );

    if (ogDocumentIsNoIndex($body)) {
        header('X-Robots-Tag: noindex');
    }

    header('Cache-Control: ' . $htmlCacheControl);
    header('Cloudflare-CDN-Cache-Control: ' . heyOgEdgeCacheControl($isShared && !$isErrorCard && $status === 200));

    echo $body;

    // Flush first, then refresh. fastcgi_finish_request keeps this process
    // alive, so the sidebar write still runs; it just no longer blocks TTFB.
    heyOgRunDeferredSidebarRefresh();

    if (
        $continue
        && function_exists('fastcgi_finish_request')
        && empty($GLOBALS['HEY_OG_RESPONSE_FINISHED'])
    ) {
        fastcgi_finish_request();
        $GLOBALS['HEY_OG_RESPONSE_FINISHED'] = true;

        return;
    }

    if ($continue && !empty($GLOBALS['HEY_OG_RESPONSE_FINISHED'])) {
        return;
    }

    exit;
}

function sendOgErrorResponse(
    string $canonicalUrl,
    string $siteUrl,
    int $logicalStatus,
    bool $noIndex = false
): void {
    $status = $logicalStatus >= 400 ? $logicalStatus : 404;
    sendOgResponse(buildNotFoundOgHtml($canonicalUrl, $siteUrl, true), $status, true);
}

function ogLogicalKeyFromCacheKey(string $cacheKey): string
{
    if (preg_match('/^[a-f0-9]{64}:(.+)$/', $cacheKey, $matches) === 1) {
        return $matches[1];
    }

    return $cacheKey;
}

function heyOgPublicRoot(): string
{
    $override = getenv('HEY_OG_PUBLIC_ROOT');

    if (is_string($override) && $override !== '') {
        return rtrim($override, '/');
    }

    return dirname(__DIR__);
}

function ogPreviousShellHtmlIsUsable(string $html): bool
{
    if (preg_match('/(?:src|href)="(\/assets\/[^"?#]+)"/', $html, $matches) !== 1) {
        return false;
    }

    $relative = $matches[1];

    if (!str_starts_with($relative, '/assets/')) {
        return false;
    }

    return is_file(heyOgPublicRoot() . $relative);
}

function readOgHtmlStale(string $cacheKey, int $ttlSeconds): ?string
{
    $current = readOgHtmlCache($cacheKey, $ttlSeconds, true);

    if (is_string($current) && $current !== '') {
        return $current;
    }

    $logicalKey = ogLogicalKeyFromCacheKey($cacheKey);
    $now = heyOgDiskCacheNow();

    foreach (heyOgCacheListHtmlForLogicalKey($logicalKey) as $row) {
        if ($row['cache_key'] === $cacheKey || $row['expires_at'] < $now) {
            continue;
        }

        if (ogPreviousShellHtmlIsUsable($row['body'])) {
            return $row['body'];
        }
    }

    return null;
}

/**
 * @return array{cacheControl:string, retryAfter:?int, status:int}
 */
function heyOgDegradedResponsePlan(bool $searchCrawler): array
{
    if ($searchCrawler) {
        return [
            'cacheControl' => 'private, no-store',
            'retryAfter' => HEY_OG_BREAKER_OPEN_SECONDS,
            'status' => 503
        ];
    }

    return [
        'cacheControl' => 'private, no-cache',
        'retryAfter' => null,
        'status' => 200
    ];
}

function sendOgDegradedResponse(
    string $canonicalUrl,
    string $siteUrl,
    string $cacheStatus,
    string $reason = '',
    ?string $html = null,
    bool $force503 = false
): void {
    $html ??= buildBrowserFailOpenOgHtml($canonicalUrl, $siteUrl);
    header('X-Hey-OG-Miss: upstream');
    $reason = trim(preg_replace('/[\r\n]+/', ' ', $reason) ?? '');

    if ($reason !== '') {
        header('X-Hey-OG-Reason: ' . substr($reason, 0, 180));
    }

    $plan = heyOgDegradedResponsePlan($force503 || isSearchCrawler());

    if ($plan['retryAfter'] !== null) {
        header('Retry-After: ' . (string) $plan['retryAfter']);
    }

    sendOgResponse($html, $plan['status'], true, $plan['cacheControl'], '1', $cacheStatus);
}

function heyOgServeStaleOrDegraded(
    string $cacheKey,
    int $ttlSeconds,
    string $canonicalUrl,
    string $siteUrl,
    string $cacheStatus,
    string $reason = '',
    ?string $successCacheControl = null,
    bool $force503OnMiss = false
): void {
    $freshHtml = readOgHtmlCache($cacheKey, $ttlSeconds, false);

    if (is_string($freshHtml) && $freshHtml !== '') {
        sendOgResponse($freshHtml, 200, false, $successCacheControl, '1', 'hit');
    }

    $staleHtml = readOgHtmlStale($cacheKey, $ttlSeconds);

    if (is_string($staleHtml) && $staleHtml !== '') {
        sendOgResponse($staleHtml, 200, false, HEY_OG_STALE_CACHE_CONTROL, '1', 'stale');
    }

    if (!$force503OnMiss && !isSearchCrawler()) {
        $failedHtml = readOgHtmlCache(heyOgFailCacheKey($cacheKey), HEY_OG_FAIL_CACHE_SECONDS, false);

        if (is_string($failedHtml) && $failedHtml !== '') {
            sendOgResponse($failedHtml, 200, true, HEY_OG_STALE_CACHE_CONTROL, '1', 'fail-cached');
        }
    }

    $html = buildBrowserFailOpenOgHtml($canonicalUrl, $siteUrl);
    // Separate key: a short-lived shell must not replace the last good document.
    writeOgHtmlCache(heyOgFailCacheKey($cacheKey), $html, HEY_OG_FAIL_CACHE_SECONDS);
    sendOgDegradedResponse($canonicalUrl, $siteUrl, $cacheStatus, $reason, $html, $force503OnMiss);
}

/**
 * Browser that owns the render sends a document now and keeps filling the
 * cache after the client has the bytes. Returns false when the SAPI cannot
 * finish the response early, so the caller renders synchronously.
 */
function heyOgHandOffToBrowser(
    string $cacheKey,
    int $ttlSeconds,
    string $canonicalUrl,
    string $siteUrl
): bool {
    if (PHP_SAPI === 'cli' || !function_exists('fastcgi_finish_request')) {
        return false;
    }

    $staleHtml = readOgHtmlStale($cacheKey, $ttlSeconds);

    if (is_string($staleHtml) && $staleHtml !== '') {
        sendOgResponse($staleHtml, 200, false, HEY_OG_STALE_CACHE_CONTROL, '1', 'stale', true);

        return !empty($GLOBALS['HEY_OG_RESPONSE_FINISHED']);
    }

    $failedHtml = readOgHtmlCache(heyOgFailCacheKey($cacheKey), HEY_OG_FAIL_CACHE_SECONDS, false);

    if (is_string($failedHtml) && $failedHtml !== '') {
        sendOgResponse($failedHtml, 200, true, HEY_OG_STALE_CACHE_CONTROL, '1', 'fail-cached', true);

        return !empty($GLOBALS['HEY_OG_RESPONSE_FINISHED']);
    }

    $shell = buildBrowserFailOpenOgHtml($canonicalUrl, $siteUrl);
    writeOgHtmlCache(heyOgFailCacheKey($cacheKey), $shell, HEY_OG_FAIL_CACHE_SECONDS);
    sendOgResponse($shell, 200, true, HEY_OG_STALE_CACHE_CONTROL, '1', 'shell', true);

    return !empty($GLOBALS['HEY_OG_RESPONSE_FINISHED']);
}

/**
 * Stale (or still-fresh) HTML a lock loser can send without waiting.
 * Null means there is nothing cached, so the caller may poll briefly.
 */
function heyOgLockMissDocument(string $cacheKey, int $ttlSeconds): ?string
{
    $html = readOgHtmlStale($cacheKey, $ttlSeconds);

    if (is_string($html) && $html !== '') {
        return $html;
    }

    return null;
}

/**
 * Cache miss gate. Returns true when this request owns the render lock.
 * Otherwise the response has already been sent.
 *
 * Losers send a cached document immediately. With nothing stored they wait
 * HEY_OG_LOCK_MISS_WAIT_SECONDS for the winner's row, then the default card.
 */
function heyOgClaimHtmlRender(
    string $cacheKey,
    int $ttlSeconds,
    string $canonicalUrl,
    string $siteUrl,
    ?string $successCacheControl
): bool {
    $waits = heyOgWaitsForOgRender();

    // Share cards are cached by the crawler for days. The 10s worker cap would
    // cut off a render that already spent its budget waiting on the lock.
    if ($waits && function_exists('set_time_limit')) {
        @set_time_limit(20);
    }

    if (heyOgLensBreakerIsOpen()) {
        heyOgServeStaleOrDegraded(
            $cacheKey,
            $ttlSeconds,
            $canonicalUrl,
            $siteUrl,
            'breaker',
            'lens breaker open',
            $successCacheControl
        );
    }

    $lockState = function_exists('heyOgLockAcquireState')
        ? heyOgLockAcquireState($cacheKey, HEY_OG_LOCK_TTL_SECONDS)
        : (heyOgLockAcquire($cacheKey, HEY_OG_LOCK_TTL_SECONDS) ? 'acquired' : 'held');

    if (!headers_sent()) {
        header('X-Hey-OG-Lock: ' . $lockState);
    }

    if ($lockState === 'unavailable') {
        // A broken lock store must not turn every share card into the site
        // default. Rendering without the lock costs a duplicate Lens call.
        error_log('[hey-og] lock store unavailable; rendering without it for ' . $canonicalUrl);
    } elseif ($lockState === 'held') {
        $immediate = heyOgLockMissDocument($cacheKey, $ttlSeconds);

        if (is_string($immediate)) {
            sendOgResponse($immediate, 200, false, HEY_OG_STALE_CACHE_CONTROL, '1', 'stale');
        }

        // Crawlers prefer the winner's fresh row for a little longer, then
        // render themselves. A 503 tells Google the post is gone, and a share
        // card is cached for days, so a duplicate Lens call is the cheaper cost.
        $budget = $waits
            ? HEY_OG_CRAWLER_LOCK_WAIT_SECONDS
            : HEY_OG_LOCK_MISS_WAIT_SECONDS;
        $deadline = microtime(true) + $budget;

        while (microtime(true) < $deadline) {
            $fresh = readOgHtmlCache($cacheKey, $ttlSeconds, false);

            if (is_string($fresh) && $fresh !== '') {
                sendOgResponse($fresh, 200, false, $successCacheControl, '1', 'hit');
            }

            $remaining = $deadline - microtime(true);

            if ($remaining <= 0) {
                break;
            }

            usleep((int) min(50000, (int) round($remaining * 1000000)));
        }

        if ($waits) {
            error_log('[hey-og] lock held; rendering without it for ' . $canonicalUrl);
        } else {
            heyOgServeStaleOrDegraded(
                $cacheKey,
                $ttlSeconds,
                $canonicalUrl,
                $siteUrl,
                'fail',
                'render lock unavailable',
                $successCacheControl
            );
        }
    }

    if (!$waits) {
        heyOgHandOffToBrowser($cacheKey, $ttlSeconds, $canonicalUrl, $siteUrl);
    }

    return true;
}
function heyOgFinishHtmlFlight(string $cacheKey): void
{
    heyOgLockRelease($cacheKey);
}

/**
 * GraphQL miss: prefer stale HTML. Search crawlers get 503; browsers get a shell.
 */
function sendOgGraphqlFailureResponse(
    string $cacheKey,
    int $ttlSeconds,
    string $canonicalUrl,
    string $siteUrl,
    Throwable $error,
    ?string $successCacheControl = null,
    bool $force503OnMiss = false
): void {
    unset($successCacheControl);

    if (isGraphqlNotFoundMessage($error->getMessage())) {
        forgetOgHtmlCache($cacheKey);
        sendOgErrorResponse($canonicalUrl, $siteUrl, 404);
    }

    $isPhpCodeError = $error instanceof Error;

    // Separate PHP runtime/type errors from GraphQL rejections so code bugs
    // never disguise themselves as upstream Lens rejections in error logs.
    if ($isPhpCodeError) {
        error_log(
            '[hey-og] PHP render error (' . get_class($error) . ') for ' . $canonicalUrl
            . ' at ' . basename($error->getFile()) . ':' . $error->getLine()
            . ': ' . $error->getMessage()
        );
    } elseif (!isLensTransportFailure($error) && !str_contains($error->getMessage(), 'Lens transport breaker:')) {
        error_log('[hey-og] GraphQL request rejected for ' . $canonicalUrl . ': ' . $error->getMessage());
    }

    if ($isPhpCodeError) {
        $cacheStatus = 'fail';
        $reason = 'php-error';
    } elseif (str_contains($error->getMessage(), 'Lens transport breaker:')) {
        $cacheStatus = 'breaker';
        $reason = 'lens-breaker';
    } elseif (isLensTransportFailure($error)) {
        $cacheStatus = 'fail';
        $reason = 'lens-transport';
    } else {
        $cacheStatus = 'fail';
        $reason = 'graphql-rejected';
    }
    heyOgServeStaleOrDegraded($cacheKey, $ttlSeconds, $canonicalUrl, $siteUrl, $cacheStatus, $reason, null, $force503OnMiss);
}

function resolveCanonicalPathFromRequest(): string
{
    return stripMarkdownExtensionFromPath(resolveRequestPathFromServer());
}

/**
 * Kill-switch: ?ssr=0 or cookie hey_ssr=0 serves the SPA shell.
 * Canonical stays clean (no query). Never cached as success content.
 */
function serveSsrKillSwitchIfRequested(): void
{
    if (PHP_SAPI === 'cli') {
        return;
    }

    $script = basename((string) ($_SERVER['SCRIPT_NAME'] ?? ''));

    if (in_array($script, ['profile-rss.php', 'oembed.php'], true)) {
        return;
    }

    $ssrQuery = $_GET['ssr'] ?? null;
    $ssrCookie = $_COOKIE['hey_ssr'] ?? null;

    if ($ssrQuery !== '0' && $ssrCookie !== '0') {
        return;
    }

    $siteUrl = resolveSiteUrl();
    $path = resolveCanonicalPathFromRequest();
    $canonicalUrl = $path === '/' ? $siteUrl : $siteUrl . $path;

    $html = buildOgHtml(
        $canonicalUrl,
        DEFAULT_OG_TITLE,
        DEFAULT_DESCRIPTION,
        DEFAULT_OG_IMAGE,
        'website',
        null,
        false
    );

    sendOgResponse($html, 200, true, null, '0');
}

/**
 * Hidden SEO article HTML (injected for all UAs; never paints).
 *
 * @param array{
 *   authorName: string,
 *   authorUrl: string,
 *   canonicalUrl: string,
 *   commentCount?: int|null,
 *   comments?: list<array{authorLabel: string, authorName: string, authorUrl: string, datePublished: string, text: string, url: string}>,
 *   contentImage?: string|null,
 *   datePublished?: string|null,
 *   groupName?: string|null,
 *   groupUrl?: string|null,
 *   headline: string,
 *   homeUrl: string,
 *   plainContent: string,
 *   topics?: list<string>,
 *   username: string
 * } $params
 */
function buildPostCrawlerBodySnippet(array $params): string
{
    $authorName = trim((string) ($params['authorName'] ?? ''));
    $authorUrl = trim((string) ($params['authorUrl'] ?? ''));
    $canonicalUrl = trim((string) ($params['canonicalUrl'] ?? ''));
    $homeUrl = trim((string) ($params['homeUrl'] ?? ''));
    $headline = trim((string) ($params['headline'] ?? ''));
    $username = trim((string) ($params['username'] ?? ''));
    $plainContent = trim((string) ($params['plainContent'] ?? ''));
    $datePublished = trim((string) ($params['datePublished'] ?? ''));
    $contentImage = trim((string) ($params['contentImage'] ?? ''));
    $groupName = trim((string) ($params['groupName'] ?? ''));
    $groupUrl = trim((string) ($params['groupUrl'] ?? ''));
    $commentCount = $params['commentCount'] ?? null;

    if (mb_strlen($plainContent) > CRAWLER_BODY_MAX_CHARS) {
        $plainContent = rtrim(mb_substr($plainContent, 0, CRAWLER_BODY_MAX_CHARS - 1)) . '…';
    }

    $displayHeadline = $headline !== '' ? $headline : truncatePlainText($plainContent, 110);
    if ($displayHeadline === '') {
        $displayHeadline = $authorName !== '' ? 'Post by ' . $authorName : 'Post on Hey';
    }

    $communityBlock = '';
    if ($groupUrl !== '' && $groupName !== '') {
        $communityBlock = '<p class="hey-prerender-community">Hey · <a href="'
            . escapeHtml($groupUrl)
            . '">'
            . escapeHtml($groupName)
            . '</a></p>';
    }

    $metaParts = [];
    if (is_numeric($commentCount)) {
        $metaParts[] = '<span>' . (int) $commentCount . '</span> comments';
    }
    if ($datePublished !== '') {
        $metaParts[] = '<time datetime="'
            . escapeHtml($datePublished)
            . '">'
            . escapeHtml($datePublished)
            . '</time>';
    }
    $metaBlock = $metaParts !== []
        ? '<p class="hey-prerender-meta">' . implode(' · ', $metaParts) . '</p>'
        : '';

    $authorLabel = $username !== '' ? '@' . ltrim($username, '@') : $authorName;
    $authorBlock = '';
    if ($authorUrl !== '' && $authorLabel !== '') {
        $authorBlock = '<p class="hey-prerender-author"><a href="'
            . escapeHtml($authorUrl)
            . '">'
            . escapeHtml($authorLabel)
            . '</a>'
            . ($authorName !== '' && $authorName !== $authorLabel
                ? ' <span>(' . escapeHtml($authorName) . ')</span>'
                : '')
            . '</p>';
    }

    $imageBlock = '';
    if ($contentImage !== '' && preg_match('#^https?://#i', $contentImage) === 1) {
        $imageBlock = '<p><img src="'
            . escapeHtml($contentImage)
            . '" alt="" loading="lazy" width="1200"></p>';
    }

    $bodyBlock = $plainContent !== ''
        ? '<div class="hey-prerender-content">'
            . nl2br(escapeHtml($plainContent), false)
            . '</div>'
        : '';

    $commentsBlock = buildPostCrawlerCommentsBlock(
        is_array($params['comments'] ?? null) ? $params['comments'] : []
    );

    // Links to the post's topics: how a crawler finds /topic pages, and what
    // ties a short post to the conversation it belongs to.
    $topicLinks = [];
    foreach (is_array($params['topics'] ?? null) ? $params['topics'] : [] as $topic) {
        $topic = strtolower(trim((string) $topic));
        if (preg_match('/^[0-9a-z]\w{0,49}$/', $topic) !== 1 || isset($topicLinks[$topic]) || count($topicLinks) >= 10) {
            continue;
        }
        $topicLinks[$topic] = '<a href="' . escapeHtml($homeUrl . '/topic/' . $topic) . '">#' . escapeHtml($topic) . '</a>';
    }
    $topicsBlock = $topicLinks !== []
        ? '<p class="hey-prerender-topics">' . implode(' ', $topicLinks) . '</p>'
        : '';

    $navParts = [];
    if ($groupUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($groupUrl) . '">Community</a>';
    }
    if ($authorUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($authorUrl) . '">Profile</a>';
    }
    if ($homeUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($homeUrl) . '">Hey</a>';
    }
    if ($canonicalUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($canonicalUrl) . '">Permalink</a>';
    }
    $navBlock = $navParts !== []
        ? '<nav aria-label="Hey">' . implode(' · ', $navParts) . '</nav>'
        : '';

    return wrapHeyPrerenderArticle(
        $communityBlock
        . '<h1>' . escapeHtml($displayHeadline) . '</h1>'
        . $metaBlock
        . $authorBlock
        . $imageBlock
        . $bodyBlock
        . $topicsBlock
        . $commentsBlock
        . $navBlock,
        'hey-pr--post'
    );
}

/** Longest reply printed in the crawler copy; the full text is on its own page. */
const CRAWLER_COMMENT_MAX_CHARS = 1200;

/**
 * The replies under a post as plain HTML: who answered, when, and what they
 * said, each linking to its own page. Mirrors the `comment` entries of the
 * post's structured data so both describe the same conversation.
 *
 * @param list<array<string, mixed>> $comments
 */
function buildPostCrawlerCommentsBlock(array $comments): string
{
    $items = [];
    foreach ($comments as $comment) {
        if (!is_array($comment)) {
            continue;
        }
        $text = trim((string) ($comment['text'] ?? ''));
        $url = trim((string) ($comment['url'] ?? ''));
        if ($text === '' || $url === '') {
            continue;
        }
        if (mb_strlen($text) > CRAWLER_COMMENT_MAX_CHARS) {
            $text = rtrim(mb_substr($text, 0, CRAWLER_COMMENT_MAX_CHARS - 1)) . '…';
        }
        $authorLabel = trim((string) ($comment['authorLabel'] ?? ''));
        $authorName = trim((string) ($comment['authorName'] ?? ''));
        $authorUrl = trim((string) ($comment['authorUrl'] ?? ''));
        $date = trim((string) ($comment['datePublished'] ?? ''));
        $handle = $authorLabel !== '' ? '@' . ltrim($authorLabel, '@') : $authorName;

        $byline = $authorUrl !== '' && $handle !== ''
            ? '<a href="' . escapeHtml($authorUrl) . '">' . escapeHtml($handle) . '</a>'
            : escapeHtml($handle);
        if ($authorName !== '' && $authorName !== $handle) {
            $byline .= ' <span>(' . escapeHtml($authorName) . ')</span>';
        }
        if ($date !== '') {
            $byline .= ' · <time datetime="' . escapeHtml($date) . '">' . escapeHtml($date) . '</time>';
        }

        $items[] = '<li><article><p>' . $byline . '</p><p>'
            . nl2br(escapeHtml($text), false)
            . '</p><p><a href="' . escapeHtml($url) . '">Reply</a></p></article></li>';
    }

    if ($items === []) {
        return '';
    }

    return '<section aria-label="Comments"><h2>Comments</h2><ol>' . implode('', $items) . '</ol></section>';
}

/**
 * Hidden SEO profile HTML (injected for all UAs; never paints).
 *
 * @param array{
 *   bio?: string,
 *   displayName: string,
 *   followers?: int|null,
 *   following?: int|null,
 *   homeUrl: string,
 *   posts?: int|null,
 *   postListItemsHtml?: string,
 *   profileUrl: string,
 *   usernameLabel: string
 * } $params
 */
function buildProfileCrawlerBodySnippet(array $params): string
{
    $displayName = trim((string) ($params['displayName'] ?? ''));
    $usernameLabel = trim((string) ($params['usernameLabel'] ?? ''));
    $bio = trim((string) ($params['bio'] ?? ''));
    $profileUrl = trim((string) ($params['profileUrl'] ?? ''));
    $homeUrl = trim((string) ($params['homeUrl'] ?? ''));
    $postListItemsHtml = (string) ($params['postListItemsHtml'] ?? '');
    $followers = $params['followers'] ?? null;
    $following = $params['following'] ?? null;
    $posts = $params['posts'] ?? null;

    $handle = $usernameLabel !== '' ? '@' . ltrim($usernameLabel, '@') : '';
    $title = $displayName !== '' ? $displayName : ($handle !== '' ? $handle : 'Profile');

    $statsParts = [];
    if (is_numeric($followers)) {
        $statsParts[] = '<span>' . (int) $followers . '</span> followers';
    }
    if (is_numeric($following)) {
        $statsParts[] = '<span>' . (int) $following . '</span> following';
    }
    if (is_numeric($posts)) {
        $statsParts[] = '<span>' . (int) $posts . '</span> posts';
    }
    $statsBlock = $statsParts !== []
        ? '<p class="hey-prerender-stats">' . implode(' · ', $statsParts) . '</p>'
        : '';

    $bioBlock = $bio !== ''
        ? '<p class="hey-prerender-bio">' . nl2br(escapeHtml($bio), false) . '</p>'
        : '';

    $postsNav = $postListItemsHtml !== ''
        ? '<nav aria-label="Posts"><h2>Posts</h2><ul>'
            . $postListItemsHtml
            . '</ul></nav>'
        : '';

    $navParts = [];
    if ($profileUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($profileUrl) . '">Profile</a>';
    }
    if ($homeUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($homeUrl) . '">Hey</a>';
    }
    $navBlock = $navParts !== []
        ? '<nav aria-label="Hey">' . implode(' · ', $navParts) . '</nav>'
        : '';

    return wrapHeyPrerenderArticle(
        '<h1>' . escapeHtml($title) . '</h1>'
        . ($handle !== '' ? '<p class="hey-prerender-handle">' . escapeHtml($handle) . '</p>' : '')
        . $statsBlock
        . $bioBlock
        . $postsNav
        . $navBlock,
        'hey-pr--profile'
    );
}

/**
 * Hidden SEO group hub HTML (injected for all UAs; never paints).
 *
 * @param array{
 *   description?: string,
 *   groupName: string,
 *   groupUrl: string,
 *   homeUrl: string,
 *   joinRules?: list<string>,
 *   members?: int|null,
 *   postListItemsHtml?: string,
 *   topPostListItemsHtml?: string
 * } $params
 */
function buildGroupCrawlerBodySnippet(array $params): string
{
    $groupName = trim((string) ($params['groupName'] ?? ''));
    $groupUrl = trim((string) ($params['groupUrl'] ?? ''));
    $homeUrl = trim((string) ($params['homeUrl'] ?? ''));
    $description = trim((string) ($params['description'] ?? ''));
    $postListItemsHtml = (string) ($params['postListItemsHtml'] ?? '');
    $topPostListItemsHtml = (string) ($params['topPostListItemsHtml'] ?? '');
    $joinRules = is_array($params['joinRules'] ?? null) ? $params['joinRules'] : [];
    $members = $params['members'] ?? null;

    $title = $groupName !== '' ? $groupName : 'Community';

    $statsBlock = is_numeric($members)
        ? '<p class="hey-prerender-stats"><span>'
            . (int) $members
            . '</span> members</p>'
        : '';

    $descriptionBlock = $description !== ''
        ? '<p class="hey-prerender-bio">'
            . nl2br(escapeHtml($description), false)
            . '</p>'
        : '';

    $rulesBlock = '';
    if ($joinRules !== []) {
        $ruleItems = '';
        foreach ($joinRules as $rule) {
            $ruleItems .= '<li>' . escapeHtml((string) $rule) . '</li>';
        }
        $rulesBlock = '<section aria-label="Rules"><h2>Who can join</h2><ul>' . $ruleItems . '</ul></section>';
    }

    $topPostsNav = $topPostListItemsHtml !== ''
        ? '<nav aria-label="Most discussed this week"><h2>Most discussed this week</h2><ol>'
            . $topPostListItemsHtml
            . '</ol></nav>'
        : '';

    $postsNav = $postListItemsHtml !== ''
        ? '<nav aria-label="Recent posts"><h2>Recent posts</h2><ul>'
            . $postListItemsHtml
            . '</ul></nav>'
        : '';

    $navParts = [];
    if ($groupUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($groupUrl) . '">Community</a>';
    }
    if ($homeUrl !== '') {
        $navParts[] = '<a href="' . escapeHtml($homeUrl) . '">Hey</a>';
    }
    $navBlock = $navParts !== []
        ? '<nav aria-label="Hey">' . implode(' · ', $navParts) . '</nav>'
        : '';

    return wrapHeyPrerenderArticle(
        '<p class="hey-prerender-community">Hey · '
        . ($groupUrl !== ''
            ? '<a href="' . escapeHtml($groupUrl) . '">' . escapeHtml($title) . '</a>'
            : escapeHtml($title))
        . '</p>'
        . '<h1>' . escapeHtml($title) . '</h1>'
        . $statsBlock
        . $descriptionBlock
        . $rulesBlock
        . $topPostsNav
        . $postsNav
        . $navBlock,
        'hey-pr--group'
    );
}

/**
 * Short quotes collection body (noindex pages).
 */
function buildQuotesCrawlerBodySnippet(
    string $username,
    string $parentPostUrl,
    string $authorUrl,
    string $homeUrl
): string {
    $handle = '@' . ltrim($username, '@');

    return wrapHeyPrerenderArticle(
        '<h1>Quotes of ' . escapeHtml($handle) . '</h1>'
        . '<p>Quotes of this post on Hey.</p>'
        . '<nav aria-label="Hey">'
        . '<a href="' . escapeHtml($parentPostUrl) . '">Original post</a>'
        . ($authorUrl !== '' ? ' · <a href="' . escapeHtml($authorUrl) . '">Profile</a>' : '')
        . ($homeUrl !== '' ? ' · <a href="' . escapeHtml($homeUrl) . '">Hey</a>' : '')
        . '</nav>',
        'hey-pr--quotes'
    );
}

/**
 * Missing/deleted page — same 404 body for every client.
 */
function buildNotFoundOgHtml(string $canonicalUrl, string $siteUrl, bool $noIndex = true): string
{
    $title = 'Page not found • Hey';
    $description = 'This page is unavailable on Hey.';
    $bodySnippet = wrapHeyPrerenderArticle(
        '<h1>Page not found</h1>'
        . '<p>' . escapeHtml($description) . '</p>'
        . '<nav aria-label="Hey"><a href="' . escapeHtml($siteUrl) . '">Hey</a></nav>',
        'hey-pr--not-found'
    );

    return buildOgHtml(
        $canonicalUrl,
        $title,
        $description,
        DEFAULT_OG_IMAGE,
        'website',
        null,
        $noIndex,
        [],
        null,
        null,
        null,
        null,
        null,
        $bodySnippet,
        'summary'
    );
}

/** Upstream miss: SPA shell. Same HTML for every client. */
function buildBrowserFailOpenOgHtml(string $canonicalUrl, string $siteUrl): string
{
    return buildOgHtml(
        $canonicalUrl,
        DEFAULT_OG_TITLE,
        DEFAULT_DESCRIPTION,
        DEFAULT_OG_IMAGE,
        'website',
        null,
        false
    );
}

function ogDocumentIsNoIndex(string $html): bool
{
    return preg_match(
        '/<meta\s+[^>]*name=["\']robots["\'][^>]*content=["\'][^"\']*\bnoindex\b/i',
        $html
    ) === 1;
}

function heyRedirectWwwToApex(): void
{
    if (PHP_SAPI === 'cli' || headers_sent()) {
        return;
    }

    if (resolveRequestHost() !== 'www.hey.xyz') {
        return;
    }

    $uri = (string) ($_SERVER['REQUEST_URI'] ?? '/');
    if ($uri === '' || !str_starts_with($uri, '/')) {
        $uri = '/';
    }

    header('Cache-Control: public, max-age=86400');
    header('Location: https://hey.xyz' . $uri, true, 301);
    exit;
}

heyRedirectWwwToApex();
heyOgMaybeRateLimitPublicRequest();
serveSsrKillSwitchIfRequested();

function resolveAccountUsername(?array $author): string
{
    $localName = trim((string) ($author['username']['localName'] ?? ''));

    if ($localName !== '') {
        return $localName;
    }

    $address = trim((string) ($author['address'] ?? ''));

    if ($address === '') {
        return 'unknown';
    }

    return substr($address, 0, 6) . '…' . substr($address, -4);
}

function resolveAccountDisplayName(?array $author): string
{
    $name = trim(preg_replace('/\s+/u', ' ', (string) ($author['metadata']['name'] ?? '')) ?? '');

    if ($name !== '') {
        return $name;
    }

    return resolveAccountUsername($author);
}

/** X-style share title: `Hey News (@heynews) on Hey`. */
function buildPostShareTitle(?array $author): string
{
    $handle = resolveAccountUsername($author);
    $name = resolveAccountDisplayName($author);
    $suffix = ' (@' . $handle . ') on Hey';
    $full = $name . $suffix;

    if (mb_strlen($full) <= POST_OG_TITLE_MAX) {
        return $full;
    }

    $nameBudget = POST_OG_TITLE_MAX - mb_strlen($suffix);

    if ($nameBudget < 2) {
        return truncatePlainText('@' . $handle . ' on Hey', POST_OG_TITLE_MAX);
    }

    return truncatePlainText($name, $nameBudget) . $suffix;
}

/** Word-boundary cut, same as `truncatePlainTextForShare()` in the SPA. */
function truncatePlainTextAtWord(string $text, int $maxLength): string
{
    if (mb_strlen($text) <= $maxLength) {
        return $text;
    }

    $slice = mb_substr($text, 0, $maxLength);
    $lastSpace = mb_strrpos($slice, ' ');
    if ($lastSpace !== false && $lastSpace > $maxLength * 0.6) {
        $slice = mb_substr($slice, 0, $lastSpace);
    }

    return trim($slice) . '…';
}

/**
 * X-style post title that quotes the post: `Hey News on Hey: "Bitcoin…"`.
 *
 * Every post of an author used to share the profile's title, so search showed
 * thousands of identical results. Null when there is too little text to quote;
 * the caller then keeps `buildPostShareTitle()`. Pass '' for a post a guest
 * cannot read or one behind a content warning. Mirrors
 * `buildPostContentTitle()` in `src/helpers/buildPostDocumentTitle.ts`.
 */
function buildPostContentTitle(?array $author, string $plainText, string $groupName = ''): ?string
{
    $text = trim(preg_replace('/\s+/u', ' ', $plainText) ?? '');
    if ($text === '') {
        return null;
    }

    // Topic-first title (Reddit style): put the post's question/keywords at
    // character 0 and move community / author + brand to the suffix.
    $cleanGroup = trim(preg_replace('/\s+/u', ' ', $groupName) ?? '');
    if ($cleanGroup !== '') {
        if (mb_strlen($cleanGroup) > 18) {
            $cleanGroup = truncatePlainTextAtWord($cleanGroup, 17);
        }
        $suffix = ' — ' . $cleanGroup . ' | Hey';
    } else {
        $name = resolveAccountDisplayName($author);
        if (mb_strlen($name) > 20) {
            $name = truncatePlainTextAtWord($name, 19);
        }
        $suffix = ' · ' . $name . ' | Hey';
    }

    $budget = POST_OG_TITLE_MAX - mb_strlen($suffix);
    if ($budget < 12) {
        return null;
    }

    $excerpt = mb_strlen($text) <= $budget ? $text : truncatePlainTextAtWord($text, $budget - 1);

    return $excerpt . $suffix;
}

function resolveAvatarUrl(?array $author): string
{
    $raw = trim((string) ($author['metadata']['picture'] ?? ''));
    $sanitized = sanitizeDStorageUrl($raw);

    if ($sanitized === '' || !preg_match('/^https?:\/\//', $sanitized)) {
        return DEFAULT_AVATAR;
    }

    return imageKit($sanitized, 'tr:w-1200,h-630,q-100');
}

function resolveCoverUrl(?array $account): string
{
    $raw = trim((string) ($account['metadata']['coverPicture'] ?? ''));
    $sanitized = sanitizeDStorageUrl($raw);

    if ($sanitized === '' || !preg_match('/^https?:\/\//', $sanitized)) {
        return '';
    }

    // Grove covers paint through the thumbnail CDN (imageKit.ts). Preloading the
    // stored upload fetched ~890 KB at high priority that nothing painted.
    return contentImageUrl($sanitized, 'tr:w-1350,h-400,f-webp,q-80');
}

function resolveCoverUrlMobile(?array $account): string
{
    $raw = trim((string) ($account['metadata']['coverPicture'] ?? ''));
    $sanitized = sanitizeDStorageUrl($raw);

    if ($sanitized === '' || !preg_match('/^https?:\/\//', $sanitized)) {
        return '';
    }

    return contentImageUrl($sanitized, 'tr:w-780,h-231,f-webp,q-80');
}

function resolveProfileCoverOgImage(?array $account): string
{
    $raw = trim((string) ($account['metadata']['coverPicture'] ?? ''));
    $sanitized = sanitizeDStorageUrl($raw);

    if ($sanitized === '' || preg_match('/^https?:\/\//', $sanitized) !== 1) {
        return '';
    }

    return imageKit($sanitized, 'tr:w-1200,h-630,q-100');
}

function resolveProfileOgImage(?array $account): string
{
    $raw = trim((string) ($account['metadata']['picture'] ?? ''));
    $sanitized = sanitizeDStorageUrl($raw);

    if ($sanitized === '' || preg_match('/^https?:\/\//', $sanitized) !== 1) {
        return DEFAULT_AVATAR;
    }

    return imageKit($sanitized, 'tr:w-1000,h-1000,q-100');
}

/**
 * Thumbnail CDN URLs are resized copies. Peel them back to the stored file.
 */
function heyOgUnwrapThumbnailUrl(string $url): string
{
    $pattern = '#^'
        . preg_quote(LENS_MEDIA_THUMBNAIL_URL, '#')
        . '/thumbnailDimension\d+/(https?://.+)$#i';
    $current = $url;

    for ($depth = 0; $depth < 3; $depth++) {
        if (preg_match($pattern, $current, $matches) !== 1) {
            return $current;
        }

        $current = $matches[1];
    }

    return $current;
}

/**
 * Largest avatar suitable for link previews. Lens snapshots are requested at
 * 1000×1000; Grove and other hosts keep the original file instead of a
 * thumbnailDimension variant. Empty when the account has no real photo.
 */
function heyOgLargestAvatarUrl(string $url): string
{
    $unwrapped = heyOgUnwrapThumbnailUrl(trim($url));

    if (
        $unwrapped === ''
        || $unwrapped === DEFAULT_AVATAR
        || $unwrapped === DEFAULT_OG_IMAGE
        || preg_match('/^https?:\/\//', $unwrapped) !== 1
    ) {
        return '';
    }

    if (str_contains($unwrapped, LENS_MEDIA_SNAPSHOT_URL)) {
        return imageKit($unwrapped, 'tr:w-1000,h-1000,q-100');
    }

    return $unwrapped;
}

/**
 * Pixel size only when this URL is a raster we render ourselves.
 * ImageKit `w` and `h` keep the source ratio, so those numbers are not the
 * file size and must not be announced.
 *
 * @return array{height:int, width:int}|null
 */
function heyOgKnownRasterSize(string $url): ?array
{
    if (str_contains($url, '/og-card?') || str_contains($url, '/og/cards/')) {
        return ['height' => OG_CARD_HEIGHT, 'width' => OG_CARD_WIDTH];
    }

    return null;
}

/**
 * Profile link-preview image. A real avatar wins over the cover; the generated
 * card is only used when both are missing.
 *
 * @return array{
 *   alt: string,
 *   height: int|null,
 *   image: string,
 *   kind: 'avatar'|'cover'|'card',
 *   twitterCard: 'summary'|'summary_large_image',
 *   width: int|null
 * }
 */
function resolveProfileShareImage(
    ?array $account,
    string $bio,
    string $title,
    string $username,
    string $siteUrl
): array {
    $avatar = heyOgLargestAvatarUrl(resolveProfileOgImage($account));
    if ($avatar === '') {
        $avatar = heyOgLargestAvatarUrl(resolveAvatarUrl($account));
    }

    if ($avatar !== '') {
        $size = heyOgKnownRasterSize($avatar);

        return [
            'alt' => resolveAccountDisplayName($account)
                . ' (@'
                . resolveAccountUsername($account)
                . ') profile photo',
            'height' => $size['height'] ?? null,
            'image' => $avatar,
            'kind' => 'avatar',
            'twitterCard' => 'summary',
            'width' => $size['width'] ?? null
        ];
    }

    $cover = resolveProfileCoverOgImage($account);
    if ($cover !== '') {
        $size = heyOgKnownRasterSize($cover);

        return [
            'alt' => '',
            'height' => $size['height'] ?? null,
            'image' => $cover,
            'kind' => 'cover',
            'twitterCard' => 'summary_large_image',
            'width' => $size['width'] ?? null
        ];
    }

    $image = heyOgCardUrl([
        'title' => resolveAccountDisplayName($account),
        'description' => $bio !== '' ? $bio : $title,
        'kicker' => 'Profile',
        'subtitle' => $username !== '' ? '@' . $username . ' · hey.xyz' : 'hey.xyz',
        'fallbackTitle' => $username !== '' ? '@' . $username : 'Profile on Hey',
        'fallbackDescription' => $username !== ''
            ? 'View @' . $username . ' on Hey. Posts, replies, and collects.'
            : 'Profile on Hey.'
    ], $siteUrl);
    $size = heyOgKnownRasterSize($image);

    return [
        'alt' => '',
        'height' => $size['height'] ?? null,
        'image' => $image,
        'kind' => 'card',
        'twitterCard' => $size !== null ? 'summary_large_image' : 'summary',
        'width' => $size['width'] ?? null
    ];
}

/**
 * og:image:width and og:image:height are included only with a known raster size.
 *
 * @param array{alt?:string, height?:int|null, image?:string, kind?:string, width?:int|null} $share
 * @return list<array{property?:string, name?:string, content:string}>
 */
function buildProfileShareImageMeta(array $share, string $pageTitle): array
{
    $meta = [];
    $alt = trim((string) ($share['alt'] ?? ''));
    if ($alt !== '' && ($share['kind'] ?? '') === 'avatar') {
        $meta[] = ['property' => 'og:image:alt', 'content' => $alt];
    }

    $image = (string) ($share['image'] ?? '');
    $cardMeta = heyOgCardImageMeta($image, $pageTitle);
    $cardDeclaresSize = false;
    foreach ($cardMeta as $entry) {
        if (($entry['property'] ?? '') === 'og:image:width') {
            $cardDeclaresSize = true;
            break;
        }
    }

    $width = $share['width'] ?? null;
    $height = $share['height'] ?? null;
    if (
        !$cardDeclaresSize
        && is_int($width)
        && is_int($height)
        && $width > 0
        && $height > 0
    ) {
        $meta[] = ['property' => 'og:image:width', 'content' => (string) $width];
        $meta[] = ['property' => 'og:image:height', 'content' => (string) $height];
    }

    foreach ($cardMeta as $entry) {
        $meta[] = $entry;
    }

    return $meta;
}

function resolveGroupOgImage(?array $group): string
{
    $cover = sanitizeDStorageUrl((string) ($group['metadata']['coverPicture'] ?? ''));

    if ($cover !== '' && preg_match('/^https?:\/\//', $cover) === 1) {
        return imageKit($cover, 'tr:w-1200,h-630,q-100');
    }

    $icon = sanitizeDStorageUrl((string) ($group['metadata']['icon'] ?? ''));

    if ($icon !== '' && preg_match('/^https?:\/\//', $icon) === 1) {
        return imageKit($icon, 'tr:w-1200,h-630,q-100');
    }

    return DEFAULT_OG_IMAGE;
}

function isDeletedAccount(?array $account): bool
{
    $owner = strtolower(trim((string) ($account['owner'] ?? '')));

    return $owner === strtolower(ZERO_ADDRESS);
}

function resolveAccountInfo(?array $account): array
{
    if ($account === null || isDeletedAccount($account)) {
        return [
            'canonicalPath' => '/',
            'displayName' => 'Deleted account',
            'usernameLabel' => 'deleted'
        ];
    }

    $username = $account['username'] ?? null;
    $usernameValue = trim((string) ($username['value'] ?? ''));
    $localName = trim((string) ($username['localName'] ?? ''));
    $address = trim((string) ($account['address'] ?? ''));
    $hasUsername = $username !== null && $usernameValue !== '';

    $usernameValueOrAddress = $hasUsername
        ? (str_contains($usernameValue, LENS_NAMESPACE) ? $localName : $usernameValue)
        : ($address !== '' ? substr($address, 0, 6) . '…' . substr($address, -4) : 'unknown');

    $usernamePrefix = $hasUsername ? '' : '#';
    $usernameLabel = $usernamePrefix . $usernameValueOrAddress;

    $canonicalPath = $hasUsername && str_contains($usernameValue, LENS_NAMESPACE)
        ? '/u/' . rawurlencode($localName)
        : '/account/' . $address;

    $displayName = trim(preg_replace('/\s+/u', ' ', (string) ($account['metadata']['name'] ?? '')) ?? '');
    if ($displayName === '') {
        $displayName = $usernameValueOrAddress;
    }

    return [
        'canonicalPath' => $canonicalPath,
        'displayName' => $displayName,
        'usernameLabel' => $usernameLabel
    ];
}

/**
 * @return list<string>
 */
function readAttachmentImageUris(?array $attachments): array
{
    if (!is_array($attachments)) {
        return [];
    }

    $urls = [];

    foreach ($attachments as $attachment) {
        if (!is_array($attachment)) {
            continue;
        }

        $candidate = null;
        if (($attachment['__typename'] ?? '') === 'MediaImage' && !empty($attachment['item'])) {
            $candidate = sanitizeDStorageUrl((string) $attachment['item']);
        } elseif (($attachment['__typename'] ?? '') === 'MediaVideo' && !empty($attachment['cover'])) {
            $candidate = sanitizeDStorageUrl((string) $attachment['cover']);
        }

        if (
            is_string($candidate)
            && $candidate !== ''
            && preg_match('/^https?:\/\//', $candidate) === 1
        ) {
            $urls[] = $candidate;
        }
    }

    return $urls;
}

function readAttachmentImageUri(?array $attachments): ?string
{
    $urls = readAttachmentImageUris($attachments);

    return $urls[0] ?? null;
}

function resolvePostData(?array $metadata): ?array
{
    if (!is_array($metadata) || empty($metadata['__typename'])) {
        return null;
    }

    $typename = (string) $metadata['__typename'];

    $articleTitle = $typename === 'ArticleMetadata'
        ? (string) ($metadata['title'] ?? '')
        : '';

    if ($typename === 'ImageMetadata') {
        return [
            'assetUri' => sanitizeDStorageUrl((string) ($metadata['image']['item'] ?? '')),
            'attachmentUri' => readAttachmentImageUri($metadata['attachments'] ?? null),
            'content' => $metadata['content'] ?? null,
            'kind' => 'image',
            'title' => null,
            'videoUri' => null
        ];
    }

    if ($typename === 'VideoMetadata') {
        $durationSeconds = null;
        if (isset($metadata['video']['durationSeconds']) && is_numeric($metadata['video']['durationSeconds']) && (float) $metadata['video']['durationSeconds'] > 0) {
            $durationSeconds = (float) $metadata['video']['durationSeconds'];
        } elseif (isset($metadata['video']['duration']) && is_numeric($metadata['video']['duration']) && (float) $metadata['video']['duration'] > 0) {
            $durationSeconds = (float) $metadata['video']['duration'];
        }

        return [
            'assetUri' => sanitizeDStorageUrl((string) ($metadata['video']['cover'] ?? '')),
            'attachmentUri' => readAttachmentImageUri($metadata['attachments'] ?? null),
            'content' => $metadata['content'] ?? null,
            'durationSeconds' => $durationSeconds,
            'kind' => 'video',
            'title' => null,
            'videoUri' => sanitizeDStorageUrl((string) ($metadata['video']['item'] ?? ''))
        ];
    }

    if ($typename === 'AudioMetadata') {
        return [
            'assetUri' => sanitizeDStorageUrl((string) ($metadata['audio']['cover'] ?? '')),
            'attachmentUri' => readAttachmentImageUri($metadata['attachments'] ?? null),
            'content' => $metadata['content'] ?? null,
            'kind' => 'audio',
            'title' => null,
            'videoUri' => null
        ];
    }

    return [
        'assetUri' => null,
        'attachmentUri' => readAttachmentImageUri($metadata['attachments'] ?? null),
        'content' => $metadata['content'] ?? null,
        'kind' => $typename === 'ArticleMetadata' ? 'article' : 'text',
        'title' => $articleTitle !== '' ? $articleTitle : null,
        'videoUri' => null
    ];
}

/**
 * @return array{
 *   image: string,
 *   images: list<string>,
 *   kind: string,
 *   video: ?string,
 *   contentImage: ?string,
 *   visibleContentImage: ?string,
 *   durationSeconds: ?float,
 *   hasContentMedia: bool,
 *   isSensitive: bool
 * }
 */
function resolvePostOgMedia(?array $post, ?array $author): array
{
    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : null;
    $isSensitive = hasSensitiveContentWarning($metadata);
    $postData = resolvePostData($metadata);
    $kind = (string) ($postData['kind'] ?? 'text');
    $sources = heyOgCollectOgImageSources($metadata, $postData);
    $images = [];
    $imageTags = [];
    $visibleImages = [];

    foreach ($sources as $source) {
        $url = imageKit($source['uri'], TRANSFORM_OG_IMAGE);
        $images[] = $url;
        $visible = buildVisibleContentImageUrl($source['uri']);
        if ($visible !== '') {
            $visibleImages[] = $visible;
        }

        $size = heyOgContentImageDimensions($source['width'], $source['height']);
        $tag = ['url' => $url];
        if ($source['alt'] !== '') {
            $tag['alt'] = $source['alt'];
        }
        if ($size !== null) {
            $tag['height'] = $size['height'];
            $tag['width'] = $size['width'];
        }
        $imageTags[] = $tag;
    }

    $contentImage = $images[0] ?? null;
    $visibleContentImage = $visibleImages[0] ?? null;

    if ($isSensitive) {
        return [
            'contentImage' => null,
            'durationSeconds' => null,
            'hasContentMedia' => false,
            'image' => DEFAULT_OG_IMAGE,
            'imageTags' => [],
            'images' => [],
            'isSensitive' => true,
            'kind' => 'text',
            'shareCard' => false,
            'video' => null,
            'videoHeight' => null,
            'videoWidth' => null,
            'visibleContentImage' => null
        ];
    }

    $image = $contentImage ?? resolveProfileOgImage($author);
    $shareCard = false;
    $primarySource = is_array($sources[0] ?? null) ? $sources[0] : null;

    if (
        $contentImage !== null
        && is_array($primarySource)
        && heyOgMediaNeedsContainCard($primarySource['width'], $primarySource['height'])
    ) {
        $cardMedia = contentImageUrl($primarySource['uri'], 'tr:w-1200,h-1200,c-at_max,q-80,f-jpg');

        if (heyOgCardImageAllowed($cardMedia)) {
            // The title is not painted on a picture-first card, but it must be
            // non-empty: names that the bundled font cannot draw fall back to
            // the generic label instead of dropping the card entirely.
            $cardTitle = heyOgCardText(resolveAccountDisplayName($author), OG_CARD_TITLE_MAX);
            $cardImage = heyOgCardUrl([
                'title' => $cardTitle !== '' ? $cardTitle : 'Post on Hey',
                'kicker' => 'Post on Hey',
                'media' => $cardMedia
            ]);

            if ($cardImage !== DEFAULT_OG_IMAGE) {
                $image = $cardImage;
                $shareCard = true;
            }
        }
    }

    if ($contentImage === null && $kind !== 'video' && $kind !== 'audio') {
        $kind = 'text';
    }

    $video = null;
    $videoCandidate = (string) ($postData['videoUri'] ?? '');

    if ($kind === 'video' && $videoCandidate !== '' && preg_match('/^https?:\/\//', $videoCandidate) === 1) {
        $video = $videoCandidate;
    }

    $durationSeconds = null;
    if (isset($postData['durationSeconds']) && is_numeric($postData['durationSeconds'])) {
        $durationSeconds = (float) $postData['durationSeconds'];
    }

    $hasContentMedia = $contentImage !== null || $video !== null;
    $videoWidth = null;
    $videoHeight = null;

    if ($video !== null && is_array($metadata['video'] ?? null)) {
        $videoWidth = heyOgReadDimension($metadata['video']['width'] ?? null);
        $videoHeight = heyOgReadDimension($metadata['video']['height'] ?? null);
        if ($videoWidth === null || $videoHeight === null) {
            $videoWidth = null;
            $videoHeight = null;
        }
    }

    return [
        'contentImage' => $contentImage,
        'durationSeconds' => $durationSeconds,
        'hasContentMedia' => $hasContentMedia,
        'image' => $image,
        'imageTags' => $imageTags,
        'images' => $images,
        'isSensitive' => false,
        'kind' => $kind,
        'shareCard' => $shareCard,
        'video' => $video,
        'videoHeight' => $videoHeight,
        'videoWidth' => $videoWidth,
        'visibleContentImage' => $visibleContentImage
    ];
}

/**
 * @param array<string, mixed>|null $metadata
 * @param array<string, mixed>|null $postData
 * @return list<array{alt:string, height:?int, uri:string, width:?int}>
 */
function heyOgCollectOgImageSources(?array $metadata, ?array $postData): array
{
    $sources = [];
    $metadata = is_array($metadata) ? $metadata : [];
    $postData = is_array($postData) ? $postData : [];

    $push = static function (
        ?string $uri,
        mixed $width,
        mixed $height,
        mixed $alt
    ) use (&$sources): void {
        $sanitized = sanitizeDStorageUrl((string) $uri);

        if ($sanitized === '' || preg_match('/^https?:\/\//', $sanitized) !== 1) {
            return;
        }

        foreach ($sources as $existing) {
            if ($existing['uri'] === $sanitized) {
                return;
            }
        }

        if (count($sources) >= MAX_OG_IMAGES) {
            return;
        }

        $sources[] = [
            'alt' => trim((string) $alt),
            'height' => heyOgReadDimension($height),
            'uri' => $sanitized,
            'width' => heyOgReadDimension($width)
        ];
    };

    $push(
        is_string($postData['assetUri'] ?? null) ? $postData['assetUri'] : null,
        null,
        null,
        null
    );

    if (
        ($metadata['__typename'] ?? '') === 'ImageMetadata'
        && is_array($metadata['image'] ?? null)
    ) {
        $imageUri = sanitizeDStorageUrl((string) ($metadata['image']['item'] ?? ''));

        foreach ($sources as $index => $source) {
            if ($source['uri'] !== $imageUri) {
                continue;
            }

            $sources[$index]['alt'] = trim((string) ($metadata['image']['altTag'] ?? ''));
            $sources[$index]['height'] = heyOgReadDimension($metadata['image']['height'] ?? null);
            $sources[$index]['width'] = heyOgReadDimension($metadata['image']['width'] ?? null);
            break;
        }
    }

    $attachments = is_array($metadata['attachments'] ?? null) ? $metadata['attachments'] : [];

    foreach ($attachments as $attachment) {
        if (!is_array($attachment)) {
            continue;
        }

        if (($attachment['__typename'] ?? '') === 'MediaImage') {
            $push(
                is_string($attachment['item'] ?? null) ? $attachment['item'] : null,
                $attachment['width'] ?? null,
                $attachment['height'] ?? null,
                $attachment['altTag'] ?? null
            );
            continue;
        }

        if (($attachment['__typename'] ?? '') === 'MediaVideo') {
            $push(
                is_string($attachment['cover'] ?? null) ? $attachment['cover'] : null,
                null,
                null,
                null
            );
        }
    }

    return $sources;
}

function resolvePostOgImage(?array $post, ?array $author): string
{
    return resolvePostOgMedia($post, $author)['image'];
}

function resolveTargetPost(?array $post): ?array
{
    if (!is_array($post)) {
        return null;
    }

    if (($post['__typename'] ?? '') === 'Repost') {
        return is_array($post['repostOf'] ?? null) ? $post['repostOf'] : null;
    }

    if (($post['__typename'] ?? '') === 'Post') {
        return $post;
    }

    return null;
}
