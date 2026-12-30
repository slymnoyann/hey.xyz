<?php

declare(strict_types=1);

$dir = sys_get_temp_dir() . '/hey-copy-' . bin2hex(random_bytes(6));
putenv('HEY_OG_CACHE_DIR=' . $dir);
putenv('HEY_OG_CACHE_NOW=1000000');
require_once __DIR__ . '/publicSidebar.inc.php';
require_once __DIR__ . '/supabaseCopy.inc.php';

$failures = 0;
$check = static function (string $label, bool $ok) use (&$failures): void {
    if (!$ok) {
        $failures++;
        fwrite(STDERR, "FAIL {$label}\n");
    }
};
/** Moves the clock and starts a new page: a page reads the state once. */
$at = static function (int $now): void {
    putenv('HEY_OG_CACHE_NOW=' . $now);
    unset($GLOBALS['HEY_COPY_ROUND']);
    heyCopyState(true);
};

// A stand-in for Supabase that understands the few filters the copy uses.
$tables = ['author_payout_totals' => [], 'post_view_counts' => []];
$texts = [];
$asked = [];
$isDown = false;
$hasTexts = true;
$ask = static function (string $path, ?array $body = null) use (&$asked, &$hasTexts, &$isDown, &$tables, &$texts): ?array {
    $asked[] = $path;

    if ($isDown) {
        return null;
    }

    if ($path === 'rpc/get_translated_texts') {
        if (!$hasTexts) {
            return null;
        }

        $new = array_slice(array_filter($texts, static fn (array $text): bool => $text['id'] > $body['p_after']), 0, 2);
        $out = [];

        foreach ($new as $text) {
            $out[substr($text['hash'], 0, 15)][] = $text['locale'];
        }

        $last = $new === [] ? $body['p_after'] : end($new)['id'];

        return ['last' => $last, 'more' => $last < (end($texts)['id'] ?? 0), 'texts' => $out];
    }

    [$table, $query] = explode('?', $path, 2);
    parse_str($query, $wanted);
    $key = $table === 'post_view_counts' ? 'post_id' : 'payout_author_address';
    $rows = $tables[$table];
    $from = (int) ($wanted['offset'] ?? 0);

    // The rows stand in the order of their key, as the real index does.
    if (str_starts_with($wanted['order'], 'updated_at')) {
        $since = substr($wanted['updated_at'] ?? 'gte.2000', 4);
        $rows = array_values(array_filter($rows, static fn (array $row): bool => $row['updated_at'] >= $since));
        usort($rows, static fn (array $a, array $b): int => strcmp($a['updated_at'], $b['updated_at']) ?: strcmp($a[$key], $b[$key]));
        $rows = str_contains($wanted['order'], '.desc') ? array_reverse($rows) : $rows;
    } elseif (isset($wanted[$key])) {
        $from = (int) substr($wanted[$key], -8);
    }

    return array_slice($rows, $from, (int) $wanted['limit']);
};
$post = static fn (int $number): string => '1' . str_pad((string) $number, 76, '0', STR_PAD_LEFT);
$view = static fn (int $number, int $count, string $time = '2026-11-01T00:00:00Z'): array => ['post_id' => $post($number), 'updated_at' => $time, 'view_count' => $count];
$author = '0x' . str_repeat('a', 40);
$tables['author_payout_totals'] = [['payout_author_address' => $author, 'total_author_wei' => '1200000000000000000000', 'updated_at' => '2026-12-01T00:00:00Z']];
$tables['post_view_counts'] = array_map(static fn (int $number): array => $view($number, $number % 50), range(1, 26000));
$tables['post_view_counts'][25999]['updated_at'] = '2026-12-01T00:00:00Z';
$texts = [
    ['hash' => hash('sha256', 'Good morning'), 'id' => 1, 'locale' => 'tr'],
    ['hash' => hash('sha256', 'Good morning'), 'id' => 2, 'locale' => 'es'],
    ['hash' => hash('sha256', 'An old one|structure-v7'), 'id' => 5, 'locale' => 'de'],
    ['hash' => hash('sha256', 'Good morning'), 'id' => 9, 'locale' => 'zh']
];

$at(1000000);
$check('an empty copy leaves the question to the page', heyCopyRead('views', [$post(1)]) === null);
$check('and asks for a round', !empty($GLOBALS['HEY_COPY_ROUND']));

heyCopyRound($ask);
$at(1000001);
$check('the short tables are whole after one round', heyCopyIsReady('earnings') && heyCopyIsReady('texts'));
$check('the long one is not', !heyCopyIsReady('views') && heyCopyRead('views', [$post(1)]) === null);
$check('no page has to start the next round yet', empty($GLOBALS['HEY_COPY_ROUND']));

$at(1000000 + HEY_COPY_FILL_INTERVAL_SECONDS);
heyCopyRound($ask);
$check('two rounds walk 26,000 rows', heyCopyIsReady('views'));
$check('views', heyCopyRead('views', [$post(1), $post(26000), $post(12349)]) == [$post(1) => 1, $post(26000) => 0, $post(12349) => 49]);
$check('a post nobody saw has no row, and that is an answer', heyCopyRead('views', [$post(99999)]) === []);
$check('earnings keep every digit', heyCopyRead('earnings', [$author]) === [$author => '1200000000000000000000']);
$check('an author without earnings', heyCopyRead('earnings', ['0x' . str_repeat('b', 40)]) === []);
$check('languages of a text, in the order asked', heyCopyTextLocales(" Good morning\n", ['zh', 'fr', 'tr', 'es']) === ['zh', 'tr', 'es']);
$check('a text stored under an older key', heyCopyTextLocales('An old one', ['de', 'tr']) === ['de']);
$check('a text without a translation', heyCopyTextLocales('Nobody translated this', ['de', 'tr']) === []);

// Later rounds: only what changed, plus one page of the walk.
$tables['post_view_counts'][0] = $view(1, 77, '2026-12-20T10:00:00Z');
$tables['post_view_counts'][] = $view(26001, 5, '2026-12-20T10:00:01Z');
$texts[] = ['hash' => hash('sha256', 'Good morning'), 'id' => 12, 'locale' => 'fr'];
$asked = [];
$at(1000620);
heyCopyRound($ask);
$check('one round is five requests, for the whole site', count($asked) === 5);
$check('a changed and a new row', heyCopyRead('views', [$post(1), $post(26001)]) == [$post(1) => 77, $post(26001) => 5]);
$check('a text gains a language and keeps the others', heyCopyTextLocales('Good morning', ['es', 'fr', 'tr', 'zh']) === ['es', 'fr', 'tr', 'zh']);

$asked = [];
heyCopyRound($ask);
$check('nobody repeats a round that is not due', $asked === []);

// A row that commits late carries an earlier time than one already read.
$tables['post_view_counts'][1] = $view(2, 500, '2026-12-20T09:59:30Z');
$at(1001300);
heyCopyRound($ask);
$check('a late commit is not missed', heyCopyRead('views', [$post(2)]) == [$post(2) => 500]);

// Somebody corrects the whole table in one go: 26,000 rows with one timestamp.
$tables['post_view_counts'] = array_map(static fn (int $number): array => $view($number, 1000 + $number, '2026-12-21T00:00:00Z'), range(1, 26001));
$at(1001910);
heyCopyRound($ask);
$tables['post_view_counts'][9] = $view(10, 9, '2026-12-21T00:10:00Z');
$at(1001910 + HEY_COPY_FILL_INTERVAL_SECONDS);
heyCopyRound($ask);
// The walk starts over until the changes have left that timestamp behind.
$at(1001910 + 2 * HEY_COPY_FILL_INTERVAL_SECONDS);
heyCopyRound($ask);
$check('the table is walked again', heyCopyRead('views', [$post(3), $post(26001)]) == [$post(3) => 1003, $post(26001) => 27001]);
$check('and later changes still arrive', heyCopyRead('views', [$post(10)]) == [$post(10) => 9]);

$isDown = true;
$asked = [];
$at(1003000);
heyCopyRound($ask);
$check('one question each while Supabase is away', count($asked) === 3);
$check('the copy still answers', heyCopyRead('views', [$post(1)]) == [$post(1) => 1001]);
$at(1003100);
$check('and pages do not press it', !heyCopyIsDue());
$at(1001950 + HEY_COPY_MAX_AGE_SECONDS + 1);
$check('a day later the pages ask for themselves again', heyCopyRead('views', [$post(1)]) === null);

// Before the migration: no list of texts, everything else works.
$isDown = false;
$hasTexts = false;
heyOgDiskCacheDropConnection('copy');
putenv('HEY_OG_CACHE_DIR=' . $dir . '-2');
$tables['post_view_counts'] = [$view(1, 3)];
$at(1000000);
heyCopyRound($ask);
$check('views work without the list of texts', heyCopyRead('views', [$post(1)]) == [$post(1) => 3]);
$check('texts wait for it', heyCopyTextLocales('Good morning', ['tr']) === null);
$check('without asking all the time', !heyCopyIsDue());

$check('the file is not swept away as a leftover', heyOgDiskCacheIsProtectedName('copy.sqlite') && heyOgDiskCacheIsProtectedName('copy.sqlite-wal'));

if ($failures > 0) {
    exit(1);
}

echo "supabase copy: OK\n";
