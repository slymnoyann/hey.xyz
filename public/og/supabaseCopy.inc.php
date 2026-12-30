<?php

declare(strict_types=1);

require_once __DIR__ . '/diskCache.inc.php';
require_once __DIR__ . '/httpPool.inc.php';

/**
 * A copy of what pages ask Supabase about a post and its author: the views of
 * a post, the earnings of an author, and the languages a text is stored in.
 *
 * Bots open some 150,000 pages a day, nearly all of them different, and every
 * page asked for its own post and its own author. In December 2026 that was
 * 660,000 requests and 150,000 function calls a day, most of them about rows
 * that do not exist. The copy takes in what changed, once every ten minutes for
 * the whole site, and it also knows what is not there.
 *
 * Until a table has been walked once, heyCopyRead() answers null and the page
 * asks for itself, as before.
 */
const HEY_COPY_INTERVAL_SECONDS = 600;
/** The first walk goes on this soon: 340,000 rows take 14 rounds. */
const HEY_COPY_FILL_INTERVAL_SECONDS = 20;
const HEY_COPY_FILL_PAGES = 25;
const HEY_COPY_CHANGE_PAGES = 10;
const HEY_COPY_PAGE_SIZE = 1000;
/** Nobody waits for a round, but it keeps one PHP process busy. */
const HEY_COPY_ROUND_SECONDS = 12;
const HEY_COPY_TIMEOUT_SECONDS = 6;
/** Two writers can finish in another order than they started. */
const HEY_COPY_OVERLAP_SECONDS = 120;
/** A copy nobody could refresh for this long is not trusted any more. */
const HEY_COPY_MAX_AGE_SECONDS = 86400;
const HEY_COPY_KINDS = ['earnings' => 1, 'texts' => 2, 'views' => 3];
const HEY_COPY_TABLES = [
    'earnings' => ['key' => 'payout_author_address', 'table' => 'author_payout_totals', 'value' => 'total_author_wei'],
    'views' => ['key' => 'post_id', 'table' => 'post_view_counts', 'value' => 'view_count']
];
/** One bit each, so a new language goes to the end. */
const HEY_COPY_LOCALES = ['de', 'en', 'es', 'fr', 'id', 'ja', 'ms', 'ru', 'ta', 'tr', 'uk', 'vi', 'zh'];
/** translationConstants.ts: translations stored under the hash of an older key. */
const HEY_COPY_LEGACY_TEXT_VERSIONS = ['structure-v7'];

/** The first 60 bits of the key's SHA-256: a small key, and for a text the start of its `content_hash`. */
function heyCopyId(string $key): int
{
    return (int) hexdec(substr(hash('sha256', $key), 0, 15));
}

/** @return array<string, string> */
function &heyCopyStateMemory(): array
{
    static $state = [];

    return $state;
}

/** Where each table was read up to, and when the next round is due. Read once per page. */
function heyCopyState(bool $again = false): array
{
    $state = &heyCopyStateMemory();

    if ($state !== [] && !$again) {
        return $state;
    }

    $state = ['read' => '1'];
    $pdo = heyOgDiskCachePdo('copy');

    if (!$pdo instanceof PDO) {
        return $state;
    }

    try {
        foreach ($pdo->query('SELECT name, value FROM state') as $row) {
            $state[(string) $row['name']] = (string) $row['value'];
        }
    } catch (Throwable $error) {
        heyOgDiskCacheQuarantine('copy', $error);
    }

    return $state;
}

/** @param array<string, string|int> $values */
function heyCopySetState(array $values): void
{
    $pdo = heyOgDiskCachePdo('copy');

    if (!$pdo instanceof PDO) {
        return;
    }

    $statement = $pdo->prepare(
        'INSERT INTO state (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value'
    );
    $state = &heyCopyStateMemory();

    foreach ($values as $name => $value) {
        $statement->execute([$name, (string) $value]);
        $state[$name] = (string) $value;
    }
}

function heyCopyIsDue(): bool
{
    return (int) (heyCopyState()['due'] ?? 0) <= heyOgDiskCacheNow();
}

/** Whether the copy can answer for this kind, also with "there is none". */
function heyCopyIsReady(string $kind): bool
{
    $state = heyCopyState();

    return ($state["whole:$kind"] ?? '') === '1'
        && (int) ($state["fresh:$kind"] ?? 0) + HEY_COPY_MAX_AGE_SECONDS >= heyOgDiskCacheNow();
}

/**
 * @param list<string> $keys
 * @return array<string, int|string>|null the keys that have a row; null when the page must ask for itself
 */
function heyCopyRead(string $kind, array $keys): ?array
{
    if (heyCopyIsDue()) {
        // Runs once the page has been sent (heyOgRunDeferredSidebarRefresh).
        $GLOBALS['HEY_COPY_ROUND'] = true;
    }

    if (!heyCopyIsReady($kind)) {
        return null;
    }

    $keyById = [];

    foreach ($keys as $key) {
        if ($key !== '') {
            $keyById[heyCopyId($key)] = $key;
        }
    }

    if ($keyById === []) {
        return [];
    }

    $out = [];

    try {
        $statement = heyOgDiskCachePdo('copy')?->prepare(
            'SELECT id, value FROM facts WHERE kind = ? AND id IN (' . implode(',', array_fill(0, count($keyById), '?')) . ')'
        );
        $statement?->execute([HEY_COPY_KINDS[$kind], ...array_keys($keyById)]);

        while (is_array($row = $statement?->fetch(PDO::FETCH_ASSOC))) {
            $out[$keyById[(int) $row['id']]] = $row['value'];
        }
    } catch (Throwable $error) {
        heyOgDiskCacheQuarantine('copy', $error);

        return null;
    }

    return $out;
}

/**
 * The languages this text is stored in.
 *
 * @param list<string> $locales
 * @return list<string>|null null when the copy cannot tell
 */
function heyCopyTextLocales(string $content, array $locales): ?array
{
    $content = trim($content);
    $keys = [$content, ...array_map(static fn (string $version): string => "$content|$version", HEY_COPY_LEGACY_TEXT_VERSIONS)];
    $rows = heyCopyRead('texts', $keys);

    if ($rows === null) {
        return null;
    }

    $bits = array_reduce($rows, static fn (int $all, int|string $value): int => $all | (int) $value, 0);

    return array_values(array_filter(
        $locales,
        static fn (string $locale): bool => ($bits & heyCopyLocaleBit($locale)) !== 0
    ));
}

function heyCopyLocaleBit(string $locale): int
{
    $index = array_search($locale, HEY_COPY_LOCALES, true);

    return $index === false ? 0 : 1 << $index;
}

/** @param array<int, int|string> $valueById */
function heyCopyStore(string $kind, array $valueById): void
{
    $pdo = heyOgDiskCachePdo('copy');

    if (!$pdo instanceof PDO || $valueById === []) {
        return;
    }

    // A text gains languages one at a time; the others are replaced.
    $statement = $pdo->prepare(
        'INSERT INTO facts (kind, id, value) VALUES (?, ?, ?) ON CONFLICT(kind, id) DO UPDATE SET value = '
        . ($kind === 'texts' ? 'value | excluded.value' : 'excluded.value')
    );
    $pdo->exec('BEGIN IMMEDIATE');

    foreach ($valueById as $id => $value) {
        $statement->bindValue(1, HEY_COPY_KINDS[$kind], PDO::PARAM_INT);
        $statement->bindValue(2, $id, PDO::PARAM_INT);
        $statement->bindValue(3, $value, is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR);
        $statement->execute();
    }

    $pdo->exec('COMMIT');
}

/** Rows of a public table, or a function's answer when `$body` is given. Null when Supabase does not answer. */
function heyCopyAsk(string $path, ?array $body = null, int $timeout = HEY_COPY_TIMEOUT_SECONDS): ?array
{
    $url = rtrim((string) heyPublicEnv('VITE_SUPABASE_URL'), '/');
    $key = (string) heyPublicEnv('VITE_SUPABASE_ANON_KEY');

    if ($url === '' || $key === '') {
        return null;
    }

    $request = [
        'headers' => ["apikey: $key", "Authorization: Bearer $key", 'Accept: application/json'],
        'timeout' => $timeout,
        'url' => $url . '/rest/v1/' . $path
    ];

    if ($body !== null) {
        $request['headers'][] = 'Content-Type: application/json';
        $request['body'] = (string) json_encode($body);
    }

    $decoded = json_decode((string) heyOgSideRead($request), true);

    return is_array($decoded) ? $decoded : null;
}

/**
 * @param array{key: string, table: string, value: string} $source
 * @param list<array<string, mixed>> $rows
 */
function heyCopyStoreRows(string $kind, array $source, array $rows): void
{
    $values = [];

    foreach ($rows as $row) {
        $key = $row[$source['key']] ?? null;
        $value = $row[$source['value']] ?? null;

        if (is_string($key) && (is_int($value) || is_string($value))) {
            $values[heyCopyId($key)] = $value;
        }
    }

    heyCopyStore($kind, $values);
}

/**
 * What changed since the last round, then the next part of the walk through the
 * whole table. After the first walk that part is one page a round: it mends
 * what a change without a new `updated_at` left behind.
 *
 * @param array{key: string, table: string, value: string} $source
 * @return string 'whole', 'more' (a walk is not done) or 'failed'
 */
function heyCopyTakeTable(string $kind, array $source, float $until, callable $ask): string
{
    ['key' => $key, 'table' => $table, 'value' => $value] = $source;
    $changed = heyCopyState()["changed:$kind"] ?? '';

    if ($changed === '') {
        // Read before the walk, so what changes during it is not missed.
        $rows = $ask("$table?select=updated_at&order=updated_at.desc&limit=1");

        if ($rows === null) {
            return 'failed';
        }

        heyCopySetState(["changed:$kind" => (string) ($rows[0]['updated_at'] ?? '2020-01-01T00:00:00Z')]);
    } else {
        $since = gmdate('Y-m-d\TH:i:s\Z', (int) strtotime($changed) - HEY_COPY_OVERLAP_SECONDS);

        for ($page = 0; $page < HEY_COPY_CHANGE_PAGES && microtime(true) < $until; $page++) {
            $rows = $ask(
                "$table?select=$key,$value,updated_at&updated_at=gte.$since&order=updated_at.asc,$key.asc&limit="
                . HEY_COPY_PAGE_SIZE . '&offset=' . $page * HEY_COPY_PAGE_SIZE
            );

            if ($rows === null) {
                return 'failed';
            }

            heyCopyStoreRows($kind, $source, $rows);

            if ($rows !== []) {
                heyCopySetState(["changed:$kind" => (string) ($rows[count($rows) - 1]['updated_at'] ?? $changed)]);
            }

            if (count($rows) < HEY_COPY_PAGE_SIZE) {
                break;
            }
        }

        // A change to the whole table at once. Taking it in by time could stand
        // still at one timestamp, so the table is walked again instead.
        if ($page === HEY_COPY_CHANGE_PAGES) {
            $rows = $ask("$table?select=updated_at&order=updated_at.desc&limit=1") ?? [];
            heyCopySetState([
                "again:$kind" => '1',
                "changed:$kind" => (string) ($rows[0]['updated_at'] ?? $changed),
                "walk:$kind" => ''
            ]);
        }
    }

    heyCopySetState(["fresh:$kind" => heyOgDiskCacheNow()]);
    $state = heyCopyState();
    $isWalking = ($state["whole:$kind"] ?? '') !== '1' || ($state["again:$kind"] ?? '') === '1';

    for ($page = 0; $page < ($isWalking ? HEY_COPY_FILL_PAGES : 1) && microtime(true) < $until; $page++) {
        $last = heyCopyState()["walk:$kind"] ?? '';
        $rows = $ask(
            "$table?select=$key,$value" . ($last === '' ? '' : "&$key=gt." . rawurlencode($last))
            . "&order=$key.asc&limit=" . HEY_COPY_PAGE_SIZE
        );

        if ($rows === null) {
            return 'failed';
        }

        heyCopyStoreRows($kind, $source, $rows);

        if (count($rows) < HEY_COPY_PAGE_SIZE) {
            heyCopySetState(["again:$kind" => '', "walk:$kind" => '', "whole:$kind" => '1']);

            return 'whole';
        }

        heyCopySetState(["walk:$kind" => (string) $rows[count($rows) - 1][$key]]);
    }

    return $isWalking ? 'more' : 'whole';
}

/** The languages of newly stored texts (`get_translated_texts`, which never hands out a full hash or a text). */
function heyCopyTakeTexts(float $until, callable $ask): string
{
    for ($page = 0; $page < HEY_COPY_FILL_PAGES && microtime(true) < $until; $page++) {
        $answer = $ask('rpc/get_translated_texts', ['p_after' => (int) (heyCopyState()['after:texts'] ?? 0)]);

        if (!is_int($answer['last'] ?? null) || !is_array($answer['texts'] ?? null)) {
            return 'failed';
        }

        $values = [];

        foreach ($answer['texts'] as $start => $locales) {
            $values[(int) hexdec((string) $start)] = array_sum(array_map(heyCopyLocaleBit(...), array_unique((array) $locales)));
        }

        heyCopyStore('texts', $values);
        heyCopySetState(['after:texts' => $answer['last'], 'fresh:texts' => heyOgDiskCacheNow()]);

        if (empty($answer['more'])) {
            heyCopySetState(['whole:texts' => '1']);

            return 'whole';
        }
    }

    return 'more';
}

/** One round, after a page has been sent. Whoever finds it due first does it for everybody. */
function heyCopyRound(?callable $ask = null): void
{
    $hold = heyOgFlockHold('supabase-copy');

    if ($hold === null) {
        return;
    }

    try {
        heyCopyState(true);

        if (!heyCopyIsDue() || !heyOgDiskCachePdo('copy') instanceof PDO) {
            return;
        }

        // Set first: a round that breaks off is not repeated by every next page.
        heyCopySetState(['due' => heyOgDiskCacheNow() + HEY_COPY_INTERVAL_SECONDS]);
        $until = microtime(true) + HEY_COPY_ROUND_SECONDS;
        $ask ??= heyCopyAsk(...);
        // The long table last: it uses up what is left of the round.
        $results = [
            heyCopyTakeTable('earnings', HEY_COPY_TABLES['earnings'], $until, $ask),
            heyCopyTakeTexts($until, $ask),
            heyCopyTakeTable('views', HEY_COPY_TABLES['views'], $until, $ask)
        ];

        if (in_array('more', $results, true)) {
            heyCopySetState(['due' => heyOgDiskCacheNow() + HEY_COPY_FILL_INTERVAL_SECONDS]);
        }
    } catch (Throwable $error) {
        heyOgDiskCacheQuarantine('copy', $error);
        error_log('[hey-copy] round failed: ' . $error->getMessage());
    } finally {
        heyOgFlockRelease($hold);
    }
}
