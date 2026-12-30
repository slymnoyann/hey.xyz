<?php

declare(strict_types=1);

$cacheDir = sys_get_temp_dir() . '/hey-og-cache-' . getmypid();
putenv('HEY_OG_CACHE_DIR=' . $cacheDir);
putenv('HEY_OG_CACHE_NOW=100000');

require __DIR__ . '/diskCache.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

heyOgCacheWriteHtml('profile:v30:u:ada', '<html>ada</html>');
heyOgCacheWriteHtml('profile:v30:u:ada', '<html>ada-2</html>');

$htmlFiles = glob($cacheDir . '/*.html');
$assert($htmlFiles === [] || $htmlFiles === false, 'html writes do not add a file per page');
$assert(is_file($cacheDir . '/html.sqlite'), 'html cache lives in html.sqlite');
$assert(!is_file($cacheDir . '/store.sqlite'), 'html writes do not open the unfurl store');
$assert(
    heyOgCacheReadHtml('profile:v30:u:ada', 7200, false) === '<html>ada-2</html>',
    'fresh html is served inside the caller ttl'
);

putenv('HEY_OG_CACHE_NOW=107201');
$assert(
    heyOgCacheReadHtml('profile:v30:u:ada', 7200, false) === null,
    'html past the caller ttl is not served as fresh'
);
$assert(
    heyOgCacheReadHtml('profile:v30:u:ada', 7200, true) === '<html>ada-2</html>',
    'stale html remains available for a graphql outage'
);

putenv('HEY_OG_CACHE_NOW=100000');
heyOgCacheWriteUnfurl(
    'https://example.com/a',
    'ok',
    ['description' => null, 'provider_name' => null, 'thumbnail_url' => null, 'title' => 'Example'],
    60
);
putenv('HEY_OG_CACHE_NOW=100030');
$cachedUnfurl = heyOgCacheReadUnfurl('https://example.com/a');
$assert(($cachedUnfurl['payload']['title'] ?? null) === 'Example', 'unfurl hit stays inside its ttl');
putenv('HEY_OG_CACHE_NOW=100061');
$assert(heyOgCacheReadUnfurl('https://example.com/a') === null, 'expired unfurl is a miss');

putenv('HEY_OG_CACHE_NOW=100000');
heyOgCacheWriteStock('catalog', ['symbols' => ['A' => 1], 'tokens' => []], 15);
heyOgCacheWriteStock('latest:0xabc', ['answerHex' => '0x1'], 15);
putenv('HEY_OG_CACHE_NOW=100100');
heyOgDiskCacheMaintain(true);
$staleCatalog = heyOgCacheReadStock('catalog', true);
$assert(is_array($staleCatalog) && ($staleCatalog['symbols']['A'] ?? null) === 1, 'expired catalog is kept for an empty upstream');
$assert(heyOgCacheReadStock('latest:0xabc', true) === null, 'other expired stock rows are purged');

// The market's list as it is today, and at almost twice its size.
foreach ([570, 1000] as $count) {
    $market = ['symbols' => [], 'tokens' => []];

    for ($index = 0; $index < $count; $index++) {
        $token = [
            'contractAddress' => '0xb2' . sha1('contract' . $index),
            'iconUrl' => 'https://api.coinbase.com/v1/tokenized-stocks/images/T' . $index . 'c.png',
            'isin' => substr(sha1('isin' . $index), 0, 12),
            'name' => 'Ünlü Company ' . sha1('name' . $index),
            'navPrice' => crc32((string) $index) / 1000,
            'navPriceUpdatedAt' => '2026-12-24T17:55:33.000Z',
            'symbol' => 'T' . $index . 'c',
            'tickerAliases' => []
        ];
        $market['tokens'][] = $token;
        $market['symbols']['T' . $index . 'C'] = $token;
    }

    $assert(strlen((string) json_encode($market)) > HEY_OG_CACHE_MAX_VALUE_BYTES, "{$count} stocks are more than a row may hold");
    heyOgCacheWriteStock('catalog', $market, 15);
    $assert(heyOgCacheReadStock('catalog', false) === $market, "{$count} stocks are stored all the same, unchanged");
}

heyOgCacheWriteStock('small', ['a' => 1], 15);
$assert((heyOgCacheGet('stock', 'small')['body'] ?? '') === '{"a":1}', 'a small value stays readable as it is');
heyOgCachePut('stock', 'broken', HEY_OG_CACHE_PACKED_MARK . 'not packed at all', heyOgDiskCacheNow(), heyOgDiskCacheNow() + 60);
$assert(heyOgCacheReadStock('broken', true) === null, 'a broken packed value is a miss, not an error');

file_put_contents($cacheDir . '/orphan.html', '<html>old</html>');
mkdir($cacheDir . '/unfurl');
file_put_contents($cacheDir . '/unfurl/orphan.json', '{}');
heyOgDiskCacheMaintain(true);
$assert(!is_file($cacheDir . '/orphan.html'), 'legacy html files are deleted');
$assert(!is_file($cacheDir . '/unfurl/orphan.json'), 'legacy unfurl files are deleted');
$assert(is_file($cacheDir . '/store.sqlite'), 'sqlite store is not deleted');
$assert(is_file($cacheDir . '/html.sqlite'), 'html sqlite is not deleted');
$htmlDb = heyOgDiskCachePdo('html');
$journal = $htmlDb instanceof PDO ? $htmlDb->query('PRAGMA journal_mode') : false;
$journalMode = $journal instanceof PDOStatement ? $journal->fetchColumn() : '';
if ($journal instanceof PDOStatement) {
    $journal->closeCursor();
}
$assert($journalMode === 'wal', 'html cache journal mode is wal');
$journalLimit = $htmlDb instanceof PDO ? $htmlDb->query('PRAGMA journal_size_limit') : false;
$journalLimitValue = $journalLimit instanceof PDOStatement ? $journalLimit->fetchColumn() : 0;
if ($journalLimit instanceof PDOStatement) {
    $journalLimit->closeCursor();
}
$assert((int) $journalLimitValue === 67108864, 'wal is capped at 64MB after checkpoint');
$lockKey = 'probe:state';
$assert(heyOgLockAcquireState($lockKey, 30) === 'acquired', 'the first request owns the render');
$assert(heyOgLockAcquireState($lockKey, 30) === 'held', 'a peer sees the lock as held, not broken');
heyOgLockRelease($lockKey);
$assert(heyOgLockAcquireState($lockKey, 30) === 'acquired', 'the next request can render again');
heyOgLockRelease($lockKey);
$refreshHold = heyOgFlockHold('sidebar-refresh');
$assert(is_resource($refreshHold), 'one sidebar refresh can hold the lock');
$assert(heyOgFlockHold('sidebar-refresh') === null, 'a second sidebar refresh does not start');
heyOgFlockRelease($refreshHold);
$assert(
    heyOgCacheReadHtml('profile:v30:u:ada', 7200, true) === '<html>ada-2</html>',
    'maintenance keeps the stale html row'
);

$allowed = 0;
putenv('HEY_OG_CACHE_NOW=200000');
for ($i = 0; $i < 3; $i++) {
    if (heyOgCacheConsumeRateLimit('rate-unfurl', '203.0.113.5', 2, 60)) {
        $allowed++;
    }
}
$assert($allowed === 2, 'rate limit blocks the third hit in the window');
putenv('HEY_OG_CACHE_NOW=200060');
$assert(
    heyOgCacheConsumeRateLimit('rate-unfurl', '203.0.113.5', 2, 60) === true,
    'rate limit window resets'
);

$actor = 'budget:203.0.113.9';
$accepted = 0;
for ($i = 0; $i < 31; $i++) {
    if (heyOgConsumeRequestBudget($actor, 1000.0, 30, 10)) {
        $accepted++;
    }
}
$assert($accepted === 30, 'request budget allows a burst of 30');
$assert(
    heyOgConsumeRequestBudget($actor, 1000.05, 30, 10) === false,
    'request budget stays empty inside the refill interval'
);
$assert(
    heyOgConsumeRequestBudget($actor, 1001.0, 30, 10) === true,
    'request budget refills at 10 per second'
);

putenv('HEY_OG_CACHE_NOW=300000');
heyOgCacheWriteHtml('fail:shell', '<html>shell</html>', 45);
putenv('HEY_OG_CACHE_NOW=300046');
$assert(
    heyOgCacheReadHtml('fail:shell', 86400, true) === null,
    'a fail shell expires after its short ttl'
);

$storePath = $cacheDir . '/store.sqlite';
$storeWal = $storePath . '-wal';
$storeShm = $storePath . '-shm';
heyOgDiskCacheDropConnection('store');
file_put_contents($storeWal, 'wal');
file_put_contents($storeShm, 'shm');
clearstatcache(true, $storePath);
$liveInode = fileinode($storePath);
$corrupt = new PDOException('database disk image is malformed');
$corrupt->errorInfo = ['HY000', 11, 'database disk image is malformed'];
$notDb = new PDOException('file is not a database');
$notDb->errorInfo = ['HY000', 26, 'file is not a database'];
$locked = new PDOException('database is locked');
$locked->errorInfo = ['HY000', 5, 'database is locked'];
$assert(heyOgSqliteIsCorrupt($corrupt), 'sqlite code 11 is corrupt');
$assert(heyOgSqliteIsCorrupt($notDb), 'sqlite code 26 is corrupt');
$assert(!heyOgSqliteIsCorrupt($locked), 'sqlite code 5 is not corrupt');
$assert(heyOgDiskCacheQuarantine('store', $locked) === false, 'a lock does not quarantine');
$assert(is_file($storePath), 'a locked store file stays in place');
$quarantineLog = $cacheDir . '/quarantine.log';
ini_set('error_log', $quarantineLog);
$assert(
    heyOgDiskCacheQuarantine('store', $corrupt) === true,
    'a corrupt store is quarantined'
);
$assert(!is_file($storePath), 'quarantine moves the store database');
$assert(!is_file($storeWal) && !is_file($storeShm), 'quarantine moves wal and shm with the database');
$badStore = glob($cacheDir . '/store.sqlite*');
$badStore = is_array($badStore)
    ? array_values(array_filter(
        $badStore,
        static fn (string $path): bool => str_contains($path, '.bad-')
    ))
    : [];
$assert(count($badStore) >= 3, 'database, wal, and shm are kept aside');
$quarantineText = is_file($quarantineLog) ? (string) file_get_contents($quarantineLog) : '';
$assert(
    str_contains($quarantineText, '[hey-og] cache quarantine store: malformed'),
    'store quarantine is logged'
);
file_put_contents($storePath, 'not-a-database');
clearstatcache(true, $storePath);
$assert(
    heyOgDiskCacheQuarantine('store', $corrupt, is_int($liveInode) ? $liveInode : 1) === false,
    'a changed inode is not quarantined'
);
$assert(is_file($storePath), 'the replacement store file stays');
$htmlLog = $cacheDir . '/html-quarantine.log';
ini_set('error_log', $htmlLog);
$assert(heyOgDiskCacheQuarantine('html', $corrupt) === true, 'a corrupt html cache is quarantined');
$htmlText = is_file($htmlLog) ? (string) file_get_contents($htmlLog) : '';
$assert(
    str_contains($htmlText, '[hey-og] cache quarantine html ALERT: corrupt'),
    'html quarantine is logged as an alert'
);
heyOgCacheWriteUnfurl(
    'https://example.com/recovered',
    'ok',
    ['description' => null, 'provider_name' => null, 'thumbnail_url' => null, 'title' => 'Recovered'],
    60
);
$assert(is_file($storePath), 'a write opens a fresh store after a corrupt file');
$recovered = heyOgCacheReadUnfurl('https://example.com/recovered');
$assert(($recovered['payload']['title'] ?? null) === 'Recovered', 'the fresh store accepts a write');

$oldBad = $cacheDir . '/sidebar.sqlite.bad-old';
$midBad = $cacheDir . '/sidebar.sqlite.bad-mid';
$newBad = $cacheDir . '/sidebar.sqlite.bad-new';
file_put_contents($oldBad, 'old');
file_put_contents($midBad, 'mid');
file_put_contents($newBad, 'new');
touch($oldBad, 1000);
touch($midBad, 2000);
touch($newBad, 3000);
heyOgDiskCacheMaintain(true);
$assert(!is_file($oldBad), 'maintenance deletes the oldest quarantined file');
$assert(is_file($midBad) && is_file($newBad), 'maintenance keeps the two newest quarantined files');

heyOgMetaSet('lens_skipped_count', 0);
$lockedDb = new PDO('sqlite:' . $cacheDir . '/locks.sqlite', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_TIMEOUT => 1
]);
$lockedDb->exec('BEGIN EXCLUSIVE');
$skipStarted = microtime(true);
heyOgMetaAdd('lens_skipped_count');
$skipElapsed = microtime(true) - $skipStarted;
$lockedDb->exec('ROLLBACK');
$lockedDb = null;
$assert($skipElapsed < 0.4, 'a locked skip counter does not stall the request');

// --- 1. Static guard: no raw file_put_contents / sys_get_temp_dir / tempnam outside gateway & allowlist ---
$allowedFileIoFiles = [
    // Rendered PNG share cards written atomically to disk so Apache/PHP can serve binaries directly.
    'ogCard.inc.php' => 'atomic PNG share-card cache file',
];
$forbiddenPattern = '/\b(sys_get_temp_dir|tempnam|file_put_contents)\s*\(/';
$phpFiles = glob(__DIR__ . '/*.php') ?: [];
foreach ($phpFiles as $phpFile) {
    $base = basename($phpFile);
    if (
        $base === 'diskCache.inc.php'
        || str_ends_with($base, '.test.php')
        || str_starts_with($base, 'cli-')
        || str_starts_with($base, 'cron-')
        || isset($allowedFileIoFiles[$base])
    ) {
        continue;
    }
    $source = (string) file_get_contents($phpFile);
    $hasForbidden = preg_match($forbiddenPattern, $source, $match) === 1;
    $assert(
        !$hasForbidden,
        "forbidden raw file/temp cache call in {$base}" . ($hasForbidden ? " ({$match[1]})" : '')
    );
}

// --- 2. Success writes are not logged (errors only) ---
$writeLog = $cacheDir . '/write-silence.log';
ini_set('error_log', $writeLog);
putenv('HEY_OG_CACHE_NOW=400000');
heyOgCacheWriteHtml('html:silent', '<html>quiet</html>');
heyOgCachePut('sv_pin', '0x' . str_repeat('a', 40), '{"_v":1,"s":"found","d":"1"}', 400000, 400120);
$writeLogText = is_file($writeLog) ? (string) file_get_contents($writeLog) : '';
$assert(!str_contains($writeLogText, '=> ok'), 'successful cache writes do not emit error_log entries');

// --- 3. Address & tracking param normalization ---
$assert(
    heyOgCacheNormalizeAddress('  0xAbCdEf0123456789AbCdEf0123456789AbCdEf01  ')
        === '0xabcdef0123456789abcdef0123456789abcdef01',
    'address normalization trims and lowercases'
);
$assert(heyOgCacheNormalizeAddress('not-an-address') === null, 'invalid address is rejected');
$assert(heyOgCacheNormalizeAddress('0x1234') === null, 'short hex address is rejected');
$assert(
    heyOgCacheStripTrackingParams('https://hey.xyz/u/ada?utm_source=x&fbclid=123&tab=media')
        === 'https://hey.xyz/u/ada?tab=media',
    'tracking params are stripped while meaningful query params stay'
);

// --- 4. heyOgCacheRemember: error never writes (serves stale), empty uses 600s TTL, half-TTL skip, >256KB skip ---
putenv('HEY_OG_CACHE_NOW=500000');
$errCalls = 0;
$errRes = heyOgCacheRemember('sv_pin', 'err-cold', 120, static function () use (&$errCalls): array {
    $errCalls++;
    return ['status' => 'error'];
});
$assert($errRes === null && $errCalls === 1, 'error on cold key returns null');
$assert(heyOgCacheGet('sv_pin', 'err-cold') === null, 'error result is never written to cache');

$emptyCalls = 0;
$emptyRes = heyOgCacheRemember('sv_pin', 'empty-key', 120, static function () use (&$emptyCalls): array {
    $emptyCalls++;
    return ['status' => 'empty'];
});
$emptyRow = heyOgCacheGet('sv_pin', 'empty-key');
$assert($emptyRes === null && $emptyCalls === 1, 'empty result returns null');
$assert(
    is_array($emptyRow) && ($emptyRow['expires_at'] - $emptyRow['stored_at']) === HEY_OG_CACHE_EMPTY_TTL_SECONDS,
    'empty result is stored with 10-minute (600s) short TTL'
);
putenv('HEY_OG_CACHE_NOW=500500');
heyOgCacheRemember('sv_pin', 'empty-key', 120, static function () use (&$emptyCalls): array {
    $emptyCalls++;
    return ['status' => 'found', 'value' => 'should-not-run'];
});
$assert($emptyCalls === 1, 'cached empty entry avoids refetch within 600s');

putenv('HEY_OG_CACHE_NOW=500000');
$txDuringFetch = true;
$foundVal = heyOgCacheRemember('sv_earnings', 'addr-1', 300, static function () use (&$txDuringFetch): array {
    $pdo = heyOgDiskCachePdo('store');
    $txDuringFetch = $pdo instanceof PDO && $pdo->inTransaction();
    return ['status' => 'found', 'value' => '1000'];
});
$assert($foundVal === '1000', 'found value is returned');
$assert($txDuringFetch === false, 'no open SQLite transaction while $fetch runs');
$storedRow1 = heyOgCacheGet('sv_earnings', 'addr-1');
$assert(is_array($storedRow1) && $storedRow1['stored_at'] === 500000, 'found value is written');

// Stale fallback on error: advance past TTL, return error -> serves stale '1000' and does not overwrite
putenv('HEY_OG_CACHE_NOW=500400');
$staleOnErr = heyOgCacheRemember('sv_earnings', 'addr-1', 300, static fn (): array => ['status' => 'error']);
$assert($staleOnErr === '1000', 'error serves stale cached value when available');
$storedRowAfterErr = heyOgCacheGet('sv_earnings', 'addr-1');
$assert(
    is_array($storedRowAfterErr) && $storedRowAfterErr['stored_at'] === 500000,
    'error does not overwrite existing stale row'
);

// Unchanged value before half-TTL is not rewritten via heyOgCachePutMany
putenv('HEY_OG_CACHE_NOW=500100');
heyOgCachePutMany('sv_earnings', [[
    'body' => heyOgCacheEncodeFound('1000'),
    'expires_at' => 500400,
    'key' => 'addr-1',
    'stored_at' => 500100
]]);
$storedRowSkip = heyOgCacheGet('sv_earnings', 'addr-1');
$assert(
    is_array($storedRowSkip) && $storedRowSkip['stored_at'] === 500000,
    'unchanged value before half-TTL is not rewritten'
);

// > 256 KB value in non-html bucket is not written
$oversize = str_repeat('x', HEY_OG_CACHE_MAX_VALUE_BYTES + 1024);
$oversizeVal = heyOgCacheRemember('sv_account', 'huge-key', 600, static fn (): array => [
    'status' => 'found',
    'value' => $oversize
]);
$assert($oversizeVal === $oversize, 'oversize value is still returned to caller');
$assert(heyOgCacheGet('sv_account', 'huge-key') === null, 'value > 256 KB is never written to non-html bucket');

// --- 5. Empty translation writes nothing ---
require_once __DIR__ . '/bootstrap.php';
$trCountBefore = (int) heyOgDiskCachePdo('store')->query("SELECT COUNT(*) FROM entries WHERE bucket = 'translate'")->fetchColumn();
$assert(heyOgFetchCachedTranslations([]) === [], 'empty translation list returns empty array');
$assert(
    heyOgFetchCachedTranslations([['id' => 'p1', 'content' => '   ', 'targetLocale' => 'tr']]) === [],
    'whitespace-only translation items return empty array'
);
$trCountAfter = (int) heyOgDiskCachePdo('store')->query("SELECT COUNT(*) FROM entries WHERE bucket = 'translate'")->fetchColumn();
$assert($trCountAfter === $trCountBefore, 'empty translation calls write zero rows');
$assert(
    heyOgTranslationCacheKey('Hello world', 'TR') === heyOgTranslationCacheKey('Hello world', 'tr'),
    'translation key is per-text + normalized target locale'
);

// --- 6. 10,000 different addresses -> 0 new files created ---
$beforeFiles = scandir($cacheDir) ?: [];
$beforeTmpHey = glob(sys_get_temp_dir() . '/hey-sv-*') ?: [];
$addrEntries = [];
putenv('HEY_OG_CACHE_NOW=600000');
for ($i = 0; $i < 10000; $i++) {
    $addr = '0x' . str_pad(dechex($i + 1), 40, '0', STR_PAD_LEFT);
    $addrEntries[] = [
        'body' => heyOgCacheEncodeFound($i % 4),
        'expires_at' => 600300,
        'key' => $addr,
        'stored_at' => 600000
    ];
}
$assert(heyOgCachePutMany('sv_tier', $addrEntries) === true, '10,000 addresses batch write succeeds');
$afterFiles = scandir($cacheDir) ?: [];
$afterTmpHey = glob(sys_get_temp_dir() . '/hey-sv-*') ?: [];
$newCacheFiles = array_diff($afterFiles, $beforeFiles);
$newTmpFiles = array_diff($afterTmpHey, $beforeTmpHey);
$assert($newCacheFiles === [], '10,000 different addresses create 0 new files in cache dir');
$assert($newTmpFiles === [], '10,000 different addresses create 0 new temp files');

// --- 7. Size cap exceeded -> oldest rows evicted & file actually shrinks via incremental_vacuum ---
$shrinkDir = sys_get_temp_dir() . '/hey-og-shrink-' . getmypid();
putenv('HEY_OG_CACHE_DIR=' . $shrinkDir);
putenv('HEY_OG_CACHE_MAX_BYTES_STORE=262144');
putenv('HEY_OG_CACHE_NOW=700000');
heyOgDiskCacheDropConnection('store');
$shrinkEntries = [];
$chunkBody = str_repeat('a', 1000);
for ($i = 0; $i < 420; $i++) {
    $shrinkEntries[] = [
        'body' => $chunkBody,
        'expires_at' => 703600,
        'key' => 'k-' . $i,
        'stored_at' => 700000 + $i
    ];
}
heyOgCachePutMany('sv_account', $shrinkEntries);
$shrinkPdo = heyOgDiskCachePdo('store');
$shrinkPdo->query('PRAGMA wal_checkpoint(TRUNCATE)')->fetchAll();
$shrinkPath = $shrinkDir . '/store.sqlite';
clearstatcache(true, $shrinkPath);
$sizeBefore = (int) filesize($shrinkPath);
$assert($sizeBefore > 262144, "store grew above 256 KB cap before eviction ({$sizeBefore} bytes)");
heyOgDiskCacheMaintain(true);
clearstatcache(true, $shrinkPath);
$sizeAfter = (int) filesize($shrinkPath);
$assert(
    $sizeAfter < $sizeBefore && $sizeAfter <= 262144,
    "store shrank below cap after incremental_vacuum ({$sizeBefore} -> {$sizeAfter} bytes)"
);
$assert(heyOgCacheGet('sv_account', 'k-0') === null, 'oldest row evicted first');
$assert(heyOgCacheGet('sv_account', 'k-419') !== null, 'newest row kept after size eviction');

// --- 8. CLI auto_vacuum migration script upgrades legacy auto_vacuum=0 DB ---
$migDir = sys_get_temp_dir() . '/hey-og-mig-' . getmypid();
@mkdir($migDir, 0775, true);
$legacyDb = new PDO('sqlite:' . $migDir . '/store.sqlite');
$legacyDb->exec('PRAGMA auto_vacuum = NONE');
$legacyDb->exec('CREATE TABLE entries (bucket TEXT, cache_key TEXT, body TEXT, stored_at INTEGER, expires_at INTEGER, PRIMARY KEY (bucket, cache_key))');
$legacyDb = null;
$migCmd = 'HEY_OG_CACHE_DIR=' . escapeshellarg($migDir) . ' php ' . escapeshellarg(__DIR__ . '/cli-migrate-autovacuum.php');
exec($migCmd, $migOut, $migCode);
$assert($migCode === 0, 'cli-migrate-autovacuum.php exits 0');
$checkDb = new PDO('sqlite:' . $migDir . '/store.sqlite');
$avMode = (int) $checkDb->query('PRAGMA auto_vacuum')->fetchColumn();
$checkDb = null;
$assert($avMode === 2, 'cli-migrate-autovacuum.php switches legacy DB to INCREMENTAL (2)');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} failed\n");
    exit(1);
}

fwrite(STDOUT, "ok\n");
