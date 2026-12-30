<?php

declare(strict_types=1);

/**
 * Discover's first page, embedded in the guest home document.
 *
 * The browser used to start ranking only after the HTML arrived: rank window
 * (0.4 s warm, 2 s cold), then hydrate, then the first image. The same two
 * requests are made here after a response has been sent, so a visitor receives
 * the finished list and never waits for it. The read path never calls out.
 *
 * Ranking mirrors `orderHighlightsRankPostIds` for a signed-out viewer;
 * src/helpers/discoverFeedParity.test.ts runs both on the same rows.
 */

const HEY_DISCOVER_TTL_SECONDS = 120;
/** Older than this is not shown: the visitor's browser ranks it itself. */
const HEY_DISCOVER_MAX_AGE_SECONDS = 1800;
const HEY_DISCOVER_CACHE_KEY = 'discover-v2';
const HEY_DISCOVER_FAIL_KEY = 'discover-v2-fail';
const HEY_DISCOVER_FAIL_TTL_SECONDS = 30;
const HEY_DISCOVER_WINDOW_SECONDS = 259200;
const HEY_DISCOVER_MIN_SCORE = 5;
const HEY_DISCOVER_AUTHOR_REPEAT_DECAY = 0.72;
const HEY_DISCOVER_MIN_AUTHOR_GAP = 3;
const HEY_DISCOVER_HYDRATE_COUNT = 10;
const HEY_DISCOVER_HEY_APP = '0x1efa8f82d9e919f6b6a5f1701131c9cb1a943baa';

/** @param mixed $stats */
function heyDiscoverScore(mixed $stats): float
{
    $weights = [
        'bookmarks' => 1.25,
        'comments' => 2,
        'downvotes' => -2,
        'quotes' => 2.5,
        'reposts' => 1.5,
        'tips' => 3,
        'upvotes' => 1
    ];
    $score = 0.0;

    foreach ($weights as $name => $weight) {
        $value = is_array($stats) ? ($stats[$name] ?? 0) : 0;
        $score += is_int($value) || is_float($value) ? max(0, $value) * $weight : 0;
    }

    return $score;
}

/**
 * Twin of `spaceRankedEntriesByAuthor`: other authors stand between two posts
 * of the same one while any are left.
 *
 * @param list<array{author: string, id: string}> $entries
 * @return list<array{author: string, id: string}>
 */
function heyDiscoverSpaceAuthors(array $entries): array
{
    $spaced = [];
    $lastSlot = [];

    while ($entries !== []) {
        $slot = count($spaced);
        $pick = null;
        $oldest = 0;

        foreach ($entries as $index => $entry) {
            $last = $lastSlot[$entry['author']] ?? null;

            if ($last === null || $slot - $last > HEY_DISCOVER_MIN_AUTHOR_GAP) {
                $pick = $index;
                break;
            }

            if ($last < ($lastSlot[$entries[$oldest]['author']] ?? -1)) {
                $oldest = $index;
            }
        }

        $entry = array_splice($entries, $pick ?? $oldest, 1)[0];
        $lastSlot[$entry['author']] = $slot;
        $spaced[] = $entry;
    }

    return $spaced;
}

/**
 * @param list<mixed> $posts
 * @return list<string>
 */
function heyDiscoverOrderIds(array $posts, int $cutoffSeconds): array
{
    $byAuthor = [];
    $index = 0;

    foreach ($posts as $post) {
        if (
            !is_array($post)
            || ($post['__typename'] ?? '') !== 'Post'
            || !empty($post['isDeleted'])
            || strtolower((string) ($post['app']['address'] ?? '')) !== HEY_DISCOVER_HEY_APP
        ) {
            continue;
        }

        $time = strtotime((string) ($post['timestamp'] ?? ''));
        $raw = heyDiscoverScore($post['stats'] ?? null);

        if ($time === false || $time < $cutoffSeconds || $raw < HEY_DISCOVER_MIN_SCORE) {
            continue;
        }

        $id = (string) ($post['id'] ?? '');
        $author = strtolower((string) ($post['author']['address'] ?? ''));
        $byAuthor[$author !== '' ? $author : 'post:' . $id][] = [
            'id' => $id,
            'index' => $index++,
            'score' => $raw
        ];
    }

    $compare = static fn (array $left, array $right): int =>
        [$right['score'], $left['index']] <=> [$left['score'], $right['index']];
    $scored = [];

    foreach ($byAuthor as $author => $group) {
        usort($group, $compare);

        foreach ($group as $position => $entry) {
            $entry['score'] *= HEY_DISCOVER_AUTHOR_REPEAT_DECAY ** $position;
            $entry['author'] = (string) $author;
            $scored[] = $entry;
        }
    }

    usort($scored, $compare);

    return array_values(array_unique(array_column(heyDiscoverSpaceAuthors($scored), 'id')));
}

/**
 * Endpoint and query come from the built shell's own bootstrap script, so the
 * server asks for exactly what the bundle would.
 *
 * @return array{hydrateQuery: string, rankUrl: string}|null
 */
function heyDiscoverSources(?string $shell): ?array
{
    if (
        !is_string($shell)
        || preg_match('/data-rank-url="([^"]+)"/', $shell, $rank) !== 1
        || preg_match('/var hydrateQuery = (".*");$/m', $shell, $query) !== 1
    ) {
        return null;
    }

    $hydrateQuery = json_decode($query[1]);

    return is_string($hydrateQuery)
        ? ['hydrateQuery' => $hydrateQuery, 'rankUrl' => html_entity_decode($rank[1])]
        : null;
}

/** @return array<string, mixed>|null */
function heyDiscoverFetch(): ?array
{
    $sources = heyDiscoverSources(loadSpaIndexHtml());

    if ($sources === null) {
        return null;
    }

    $headers = ['Accept: application/json', 'Content-Type: application/json'];
    $rankBody = heyPublicSidebarHttp($sources['rankUrl'], 'GET', $headers, null, 6);
    $scan = is_string($rankBody) ? json_decode($rankBody, true) : null;

    if (!is_array($scan) || ($scan['complete'] ?? null) !== true || !is_array($scan['rankItems'] ?? null)) {
        return null;
    }

    $ids = heyDiscoverOrderIds($scan['rankItems'], time() - HEY_DISCOVER_WINDOW_SECONDS);

    if ($ids === []) {
        return null;
    }

    $head = array_slice($ids, 0, HEY_DISCOVER_HYDRATE_COUNT);
    $body = heyPublicSidebarHttp(
        heyOgLensApiUrl(),
        'POST',
        $headers,
        (string) json_encode([
            'query' => $sources['hydrateQuery'],
            'variables' => ['request' => ['filter' => ['posts' => $head], 'pageSize' => 'TEN']]
        ]),
        6
    );
    $decoded = is_string($body) ? json_decode($body, true) : null;
    $byId = [];

    foreach ((array) ($decoded['data']['posts']['items'] ?? []) as $post) {
        if (is_array($post) && is_string($post['id'] ?? null)) {
            $byId[$post['id']] = $post;
        }
    }

    $posts = [];

    foreach ($head as $id) {
        if (isset($byId[$id])) {
            $posts[] = $byId[$id];
        }
    }

    return $posts === []
        ? null
        : ['fetchedAt' => (int) round(microtime(true) * 1000), 'hydratePosts' => $posts, 'orderedIds' => $ids];
}

/** Off the response path. */
function heyDiscoverRefresh(): void
{
    $hold = heyOgFlockHold('discover-refresh');

    if ($hold === null) {
        return;
    }

    try {
        $payload = heyDiscoverFetch();
        $now = heyOgDiskCacheNow();

        if ($payload === null) {
            heyOgCachePut('sidebar', HEY_DISCOVER_FAIL_KEY, '{"ok":false}', $now, $now + HEY_DISCOVER_FAIL_TTL_SECONDS);

            return;
        }

        heyOgCachePut(
            'sidebar',
            HEY_DISCOVER_CACHE_KEY,
            json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $now,
            $now + HEY_DISCOVER_MAX_AGE_SECONDS
        );
        // Kept by its own time too: a stored home layer is served with the
        // very list it was drawn from (heySvPinHomeFeed).
        heyOgCachePut(
            'sidebar',
            HEY_DISCOVER_CACHE_KEY . ':' . $payload['fetchedAt'],
            json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $now,
            $now + HEY_DISCOVER_MAX_AGE_SECONDS
        );
    } finally {
        heyOgFlockRelease($hold);
    }
}

/**
 * Read path: the stored list, or null. Asks for a refresh when it is old.
 *
 * @return array<string, mixed>|null
 */
function heyDiscoverPayload(): ?array
{
    $now = heyOgDiskCacheNow();
    $row = heyOgCacheGet('sidebar', HEY_DISCOVER_CACHE_KEY);
    $usable = is_array($row) && (int) $row['stored_at'] + HEY_DISCOVER_MAX_AGE_SECONDS >= $now;

    if (!$usable || (int) $row['stored_at'] + HEY_DISCOVER_TTL_SECONDS < $now) {
        $fail = heyOgCacheGet('sidebar', HEY_DISCOVER_FAIL_KEY);

        if (!is_array($fail) || (int) $fail['expires_at'] < $now) {
            $GLOBALS['HEY_OG_DISCOVER_REFRESH'] = true;
        }
    }

    if (is_array($GLOBALS['HEY_DISCOVER_PINNED'] ?? null)) {
        return $GLOBALS['HEY_DISCOVER_PINNED'];
    }

    $payload = $usable ? json_decode((string) $row['body'], true) : null;

    return is_array($payload) && is_array($payload['hydratePosts'] ?? null) ? $payload : null;
}

function heyOgIsGuestHomeDocument(): bool
{
    return !heyOgHasAuthCookie()
        && (string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) ?? '') === '/'
        && trim((string) ($_GET['text'] ?? '')) === '';
}

function heyOgAttachDiscoverFeed(string $html): string
{
    if (!heyOgIsGuestHomeDocument() || !str_contains($html, 'id="_hey_boot"')) {
        return $html;
    }

    try {
        $payload = heyDiscoverPayload();
    } catch (Throwable) {
        return $html;
    }

    header('X-Hey-Discover: ' . ($payload === null ? 'absent' : 'embedded'));

    if ($payload === null) {
        return $html;
    }

    try {
        $json = json_encode(
            $payload,
            JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_INVALID_UTF8_SUBSTITUTE
        );
    } catch (JsonException) {
        return $html;
    }

    // The flag is on <html> because the bootstrap script in <head> reads it
    // before the list, at the end of <body>, has been parsed.
    $html = preg_replace('/<html\b/i', '<html data-hey-discover', $html, 1) ?? $html;
    $html = heyOgReplaceBootSplash($html, heyBootPreviewFeed($payload['hydratePosts']), 'feed');
    $script = buildHtmlScriptTag($json, ['id' => '__HEY_DISCOVER_FEED__', 'type' => 'application/json']);
    $end = strripos($html, '</body>');

    return $end === false ? $html . $script : substr_replace($html, $script, $end, 0);
}
