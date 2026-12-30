<?php

declare(strict_types=1);

/**
 * Separate SQLite files so one bucket's writer cannot block the others:
 * html.sqlite, sidebar.sqlite, locks.sqlite, store.sqlite (unfurl/stock) and
 * copy.sqlite (supabaseCopy.inc.php).
 * A file per URL exhausts the inode quota; rows do not.
 *
 * HTML freshness stays on the caller's TTL. Expired HTML is still readable
 * for a day so a GraphQL outage keeps serving the last real document to
 * crawlers instead of the fail-open shell. After that day the row is removed.
 */

const HEY_OG_CACHE_HTML_STALE_SECONDS = 86400;
const HEY_OG_CACHE_EMPTY_TTL_SECONDS = 600;
const HEY_OG_CACHE_MAX_VALUE_BYTES = 262144;
/** A stored stock value past this is packed; see heyOgCacheWriteStock(). */
const HEY_OG_CACHE_PACK_OVER_BYTES = 65536;
/** JSON never starts like this, so a packed value cannot be taken for a plain one. */
const HEY_OG_CACHE_PACKED_MARK = 'gz:';
const HEY_OG_CACHE_HTML_MAX_BYTES = 1073741824;
const HEY_OG_CACHE_STORE_MAX_BYTES = 209715200;
const HEY_OG_CACHE_EVICT_BATCH = 200;
const HEY_OG_CACHE_EVICT_MAX_PASSES = 20;
const HEY_OG_CACHE_MAINTAIN_INTERVAL_SECONDS = 30;
const HEY_OG_CACHE_LEGACY_DELETE_BATCH = 1000;
const HEY_OG_CACHE_JOURNAL_SIZE_LIMIT = 67108864;
const HEY_OG_CACHE_QUARANTINE_KEEP = 2;
const HEY_OG_CACHE_META_BUSY_MS = 50;

/**
 * Central TTL table (seconds) per cache bucket. Preserves existing durations.
 */
const HEY_OG_CACHE_BUCKET_TTLS = [
    'discover' => 120,
    'html' => HEY_OG_CACHE_HTML_STALE_SECONDS,
    'shared_lists' => 300,
    'sidebar' => 300,
    'stock' => 15,
    'sv_account' => 600,
    'sv_earnings' => 300,
    'sv_pin' => 120,
    'sv_tier' => 300,
    'sv_view' => 120,
    'translate' => 604800,
    'unfurl' => 86400
];

function heyOgCacheBucketTtl(string $bucket): int
{
    return HEY_OG_CACHE_BUCKET_TTLS[$bucket] ?? HEY_OG_CACHE_EMPTY_TTL_SECONDS;
}

/**
 * Trim, lowercase, and validate an EVM address before sending to API or cache.
 */
function heyOgCacheNormalizeAddress(string $address): ?string
{
    $clean = strtolower(trim($address));

    if (preg_match('/^0x[0-9a-f]{40}$/', $clean) !== 1) {
        return null;
    }

    return $clean;
}

/**
 * Strip common tracking parameters (utm_*, fbclid, gclid, etc.) from a query
 * string or URL so they never fragment cache keys.
 */
function heyOgCacheStripTrackingParams(string $input): string
{
    $parts = parse_url($input);

    if (!is_array($parts) || !isset($parts['query']) || $parts['query'] === '') {
        return $input;
    }

    parse_str($parts['query'], $params);

    if (!is_array($params) || $params === []) {
        return $input;
    }

    $trackingExact = [
        '_ga' => true,
        '_gl' => true,
        'fbclid' => true,
        'gclid' => true,
        'gbraid' => true,
        'igshid' => true,
        'mc_cid' => true,
        'mc_eid' => true,
        'msclkid' => true,
        'ref' => true,
        'ref_src' => true,
        's' => true,
        'si' => true,
        'twclid' => true,
        'wbraid' => true
    ];
    $filtered = [];

    foreach ($params as $name => $value) {
        $lower = strtolower((string) $name);

        if (str_starts_with($lower, 'utm_') || isset($trackingExact[$lower])) {
            continue;
        }

        $filtered[$name] = $value;
    }

    ksort($filtered);
    $scheme = isset($parts['scheme']) ? $parts['scheme'] . '://' : '';
    $host = (string) ($parts['host'] ?? '');
    $port = isset($parts['port']) ? ':' . $parts['port'] : '';
    $path = (string) ($parts['path'] ?? '');
    $query = $filtered !== [] ? '?' . http_build_query($filtered) : '';

    return $scheme . $host . $port . $path . $query;
}

function heyOgDiskCacheNow(): int
{
    $override = getenv('HEY_OG_CACHE_NOW');

    if (is_string($override) && preg_match('/^\d+$/', $override) === 1) {
        return (int) $override;
    }

    return time();
}

function heyOgDiskCacheDir(): string
{
    $override = getenv('HEY_OG_CACHE_DIR');

    if (is_string($override) && $override !== '') {
        return $override;
    }

    return __DIR__ . '/.cache';
}

/** The store lives under the document root; keep it off the web. */
function heyOgDiskCacheProtectDir(string $dir): void
{
    $path = $dir . '/.htaccess';

    if (is_file($path)) {
        return;
    }

    @file_put_contents(
        $path,
        "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n"
        . "<IfModule !mod_authz_core.c>\n  Order deny,allow\n  Deny from all\n</IfModule>\n",
        LOCK_EX
    );
}

function heyOgDiskCacheEnsureDir(string $dir): bool
{
    if (!is_dir($dir)) {
        if (!(@mkdir($dir, 0775, true) || is_dir($dir))) {
            return false;
        }
    }

    heyOgDiskCacheProtectDir($dir);

    // SQLite + file locks need a writable directory. A present-but-read-only
    // cache dir previously looked "healthy" while every browser miss fell into
    // private, no-store fail-open shells (X-Hey-OG-Cache: fail).
    return is_writable($dir);
}

function heyOgDiskCacheStoreForBucket(string $bucket): string
{
    return match ($bucket) {
        'html' => 'html',
        'sidebar' => 'sidebar',
        default => 'store'
    };
}

/**
 * @return array<string, PDO>
 */
function &heyOgDiskCacheConnections(): array
{
    static $connections = [];

    return $connections;
}

function heyOgSqliteDriverCode(Throwable $error): int
{
    if (!$error instanceof PDOException || !is_array($error->errorInfo ?? null)) {
        return 0;
    }

    $raw = $error->errorInfo[1] ?? 0;

    return is_numeric($raw) ? (int) $raw : 0;
}

function heyOgSqliteIsCorrupt(Throwable $error): bool
{
    if (heyOgSqliteDriverCode($error) === 5) {
        return false;
    }

    if (heyOgSqliteDriverCode($error) === 11 || heyOgSqliteDriverCode($error) === 26) {
        return true;
    }

    $message = strtolower($error->getMessage());

    return str_contains($message, 'malformed')
        || str_contains($message, 'disk image')
        || str_contains($message, 'not a database');
}

function heyOgSqliteErrorDetail(Throwable $error): string
{
    $driverCode = heyOgSqliteDriverCode($error);

    $label = match ($driverCode) {
        5 => 'BUSY',
        8 => 'READONLY',
        14 => 'CANTOPEN',
        default => ''
    };
    $code = $driverCode > 0
        ? (string) $driverCode . ($label !== '' ? ' ' . $label : '')
        : '0';

    return $code . ' ' . $error->getMessage();
}

function heyOgSqliteApplyPragmas(PDO $pdo): void
{
    $pdo->exec('PRAGMA busy_timeout=1000');
    $mode = $pdo->query('PRAGMA journal_mode=WAL');

    if ($mode instanceof PDOStatement) {
        $mode->fetchColumn();
        $mode->closeCursor();
    }

    $pdo->exec('PRAGMA synchronous=NORMAL');
    $pdo->exec('PRAGMA journal_size_limit=' . (string) HEY_OG_CACHE_JOURNAL_SIZE_LIMIT);
}

function heyOgDiskCacheSqliteName(string $store): string
{
    return match ($store) {
        'html' => 'html.sqlite',
        'sidebar' => 'sidebar.sqlite',
        'locks' => 'locks.sqlite',
        'copy' => 'copy.sqlite',
        default => 'store.sqlite'
    };
}

function heyOgDiskCacheDropConnection(string $store): void
{
    $connections = &heyOgDiskCacheConnections();
    unset($connections[$store]);
}

/**
 * Move a corrupt database aside so the next open creates an empty file.
 * A flock plus an inode check stops a second process from quarantining the
 * healthy file the first process just created. Returns true when this call
 * moved the file.
 */
function heyOgDiskCacheQuarantine(string $store, Throwable $error, ?int $seenInode = null): bool
{
    if (!heyOgSqliteIsCorrupt($error)) {
        return false;
    }

    $dir = heyOgDiskCacheDir();
    $path = $dir . '/' . heyOgDiskCacheSqliteName($store);
    clearstatcache(true, $path);

    if ($seenInode === null) {
        $inode = @fileinode($path);
        $seenInode = is_int($inode) ? $inode : null;
    }

    if ($seenInode === null) {
        return false;
    }

    if (!heyOgDiskCacheEnsureDir($dir)) {
        return false;
    }

    $lock = fopen($dir . '/quarantine.lock', 'c');

    if (!is_resource($lock) || !flock($lock, LOCK_EX)) {
        if (is_resource($lock)) {
            fclose($lock);
        }

        return false;
    }

    $moved = false;

    try {
        clearstatcache(true, $path);
        $current = @fileinode($path);

        if (!is_int($current) || $current !== $seenInode) {
            return false;
        }

        heyOgDiskCacheDropConnection($store);
        $stamp = (string) heyOgDiskCacheNow() . '-' . bin2hex(random_bytes(3));

        foreach (['', '-wal', '-shm', '-journal'] as $suffix) {
            $from = $path . $suffix;

            if (!is_file($from)) {
                continue;
            }

            if (@rename($from, $from . '.bad-' . $stamp)) {
                $moved = true;
            }
        }

        if (!$moved) {
            return false;
        }

        if ($store === 'html') {
            error_log('[hey-og] cache quarantine html ALERT: corrupt');
        } else {
            error_log('[hey-og] cache quarantine ' . $store . ': malformed');
        }

        return true;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function heyOgSqliteRelease(PDO $pdo): void
{
    if (!$pdo->inTransaction()) {
        return;
    }

    try {
        $pdo->exec('ROLLBACK');
    } catch (Throwable) {
        //
    }
}

/** Drop any open write transaction before a network call. */
function heyOgSqliteReleaseAll(): void
{
    foreach (heyOgDiskCacheConnections() as $pdo) {
        heyOgSqliteRelease($pdo);
    }
}

function heyOgDiskCachePdo(string $store = 'store', bool $retried = false): ?PDO
{
    $connections = &heyOgDiskCacheConnections();

    if (isset($connections[$store]) && $connections[$store] instanceof PDO) {
        return $connections[$store];
    }

    if (!class_exists('PDO') || !in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        return null;
    }

    $dir = heyOgDiskCacheDir();

    if (!heyOgDiskCacheEnsureDir($dir)) {
        return null;
    }

    $file = heyOgDiskCacheSqliteName($store);

    try {
        $next = new PDO('sqlite:' . $dir . '/' . $file, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_TIMEOUT => 1
        ]);
        $pageCountStmt = $next->query('PRAGMA page_count');
        $pageCount = $pageCountStmt instanceof PDOStatement ? (int) $pageCountStmt->fetchColumn() : 1;

        if ($pageCountStmt instanceof PDOStatement) {
            $pageCountStmt->closeCursor();
        }

        if ($pageCount === 0) {
            $next->exec('PRAGMA auto_vacuum = INCREMENTAL');
        }

        heyOgSqliteApplyPragmas($next);

        if ($store === 'locks') {
            $next->exec(
                'CREATE TABLE IF NOT EXISTS meta (
                    name TEXT PRIMARY KEY,
                    value INTEGER NOT NULL
                )'
            );
            $next->exec(
                'CREATE TABLE IF NOT EXISTS locks (
                    cache_key TEXT PRIMARY KEY,
                    expires_at INTEGER NOT NULL,
                    owner TEXT NOT NULL DEFAULT \'\'
                )'
            );
        } elseif ($store === 'copy') {
            $next->exec(
                'CREATE TABLE IF NOT EXISTS facts (
                    kind INTEGER NOT NULL,
                    id INTEGER NOT NULL,
                    value NOT NULL,
                    PRIMARY KEY (kind, id)
                ) WITHOUT ROWID'
            );
            $next->exec(
                'CREATE TABLE IF NOT EXISTS state (
                    name TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )'
            );
        } else {
            $next->exec(
                'CREATE TABLE IF NOT EXISTS entries (
                    bucket TEXT NOT NULL,
                    cache_key TEXT NOT NULL,
                    body TEXT NOT NULL,
                    stored_at INTEGER NOT NULL,
                    expires_at INTEGER NOT NULL,
                    PRIMARY KEY (bucket, cache_key)
                )'
            );
            $next->exec(
                'CREATE INDEX IF NOT EXISTS idx_entries_expires ON entries (expires_at)'
            );
            $next->exec(
                'CREATE INDEX IF NOT EXISTS idx_entries_stored ON entries (stored_at)'
            );
            $next->exec(
                'CREATE TABLE IF NOT EXISTS meta (
                    name TEXT PRIMARY KEY,
                    value INTEGER NOT NULL
                )'
            );
        }

        $connections[$store] = $next;
    } catch (Throwable $error) {
        heyOgDiskCacheDropConnection($store);

        if (!$retried && heyOgDiskCacheQuarantine($store, $error)) {
            return heyOgDiskCachePdo($store, true);
        }

        error_log(
            '[hey-og] cache_set(' . $store . ') => false sqlite: '
            . heyOgSqliteErrorDetail($error)
            . ' key=open'
        );

        return null;
    }

    return $connections[$store];
}

function heyOgFlockHold(string $name): mixed
{
    $dir = heyOgDiskCacheDir() . '/locks';

    if (!heyOgDiskCacheEnsureDir($dir)) {
        return null;
    }

    $handle = fopen($dir . '/' . $name . '.lock', 'c');

    if (!is_resource($handle)) {
        return null;
    }

    if (!flock($handle, LOCK_EX | LOCK_NB)) {
        fclose($handle);

        return null;
    }

    return $handle;
}

function heyOgFlockRelease(mixed $handle): void
{
    if (!is_resource($handle)) {
        return;
    }

    flock($handle, LOCK_UN);
    fclose($handle);
}

/**
 * @return array{body:string, expires_at:int, stored_at:int}|null
 */
function heyOgCacheGet(string $bucket, string $key, bool $retried = false): ?array
{
    $store = heyOgDiskCacheStoreForBucket($bucket);
    $pdo = heyOgDiskCachePdo($store);

    if (!$pdo instanceof PDO) {
        return null;
    }

    heyOgDiskCacheTouchMaintain($pdo, $store);

    try {
        $statement = $pdo->prepare(
            'SELECT body, stored_at, expires_at FROM entries WHERE bucket = :bucket AND cache_key = :cache_key'
        );
        $statement->execute(['bucket' => $bucket, 'cache_key' => $key]);
        $row = $statement->fetch(PDO::FETCH_ASSOC);
    } catch (Throwable $error) {
        if (!$retried && heyOgDiskCacheQuarantine($store, $error)) {
            return heyOgCacheGet($bucket, $key, true);
        }

        return null;
    }

    if (!is_array($row) || !is_string($row['body']) || $row['body'] === '') {
        return null;
    }

    return [
        'body' => $row['body'],
        'expires_at' => (int) $row['expires_at'],
        'stored_at' => (int) $row['stored_at']
    ];
}

function heyOgLogCacheWrite(string $bucket, string $key, bool $ok, string $detail): void
{
    if ($ok) {
        return;
    }

    $line = '[hey-og] cache_set(' . $bucket . ') => false'
        . ' sqlite: ' . ($detail !== '' ? $detail : 'unknown');

    error_log($line . ' key=' . $key);
}

function heyOgCachePut(
    string $bucket,
    string $key,
    string $body,
    int $storedAt,
    int $expiresAt,
    bool $retried = false
): bool {
    if ($body === '') {
        heyOgLogCacheWrite($bucket, $key, false, 'empty body');

        return false;
    }

    if ($bucket !== 'html' && strlen($body) > HEY_OG_CACHE_MAX_VALUE_BYTES) {
        // Out loud: a list that outgrew the limit was read from its source again
        // on every request, for a week, without a word.
        heyOgLogCacheWrite($bucket, $key, false, 'value of ' . strlen($body) . ' bytes is over the limit');

        return false;
    }

    $store = heyOgDiskCacheStoreForBucket($bucket);
    $pdo = heyOgDiskCachePdo($store);

    if (!$pdo instanceof PDO) {
        return false;
    }

    if (!$pdo->inTransaction()) {
        heyOgDiskCacheTouchMaintain($pdo, $store);
    }

    try {
        $statement = $pdo->prepare(
            'INSERT INTO entries (bucket, cache_key, body, stored_at, expires_at)
             VALUES (:bucket, :cache_key, :body, :stored_at, :expires_at)
             ON CONFLICT(bucket, cache_key) DO UPDATE SET
               body = excluded.body,
               stored_at = excluded.stored_at,
               expires_at = excluded.expires_at'
        );
        $statement->execute([
            'body' => $body,
            'bucket' => $bucket,
            'cache_key' => $key,
            'expires_at' => $expiresAt,
            'stored_at' => $storedAt
        ]);

        return true;
    } catch (Throwable $error) {
        if (!$retried && heyOgDiskCacheQuarantine($store, $error)) {
            return heyOgCachePut($bucket, $key, $body, $storedAt, $expiresAt, true);
        }

        // A cache write must not turn a render into an error page.
        heyOgLogCacheWrite($bucket, $key, false, heyOgSqliteErrorDetail($error));

        return false;
    }
}

/**
 * Batch read for a single bucket in one SQL query (chunked safely past 400 keys).
 *
 * @param list<string> $keys
 * @return array<string, array{body:string, expires_at:int, stored_at:int}>
 */
function heyOgCacheGetMany(string $bucket, array $keys, bool $retried = false): array
{
    $unique = [];

    foreach ($keys as $key) {
        if (is_string($key) && $key !== '') {
            $unique[$key] = true;
        }
    }

    if ($unique === []) {
        return [];
    }

    $store = heyOgDiskCacheStoreForBucket($bucket);
    $pdo = heyOgDiskCachePdo($store);

    if (!$pdo instanceof PDO) {
        return [];
    }

    if (!$pdo->inTransaction()) {
        heyOgDiskCacheTouchMaintain($pdo, $store);
    }

    $results = [];
    $chunks = array_chunk(array_keys($unique), 400);

    try {
        foreach ($chunks as $chunk) {
            $placeholders = implode(',', array_fill(0, count($chunk), '?'));
            $statement = $pdo->prepare(
                "SELECT cache_key, body, stored_at, expires_at
                 FROM entries
                 WHERE bucket = ? AND cache_key IN ({$placeholders})"
            );
            $statement->execute(array_merge([$bucket], $chunk));

            while (($row = $statement->fetch(PDO::FETCH_ASSOC)) !== false) {
                if (!is_array($row) || !is_string($row['cache_key'] ?? null) || !is_string($row['body'] ?? null) || $row['body'] === '') {
                    continue;
                }

                $results[$row['cache_key']] = [
                    'body' => $row['body'],
                    'expires_at' => (int) $row['expires_at'],
                    'stored_at' => (int) $row['stored_at']
                ];
            }
        }
    } catch (Throwable $error) {
        if (!$retried && heyOgDiskCacheQuarantine($store, $error)) {
            return heyOgCacheGetMany($bucket, $keys, true);
        }

        return [];
    }

    return $results;
}

/**
 * Batch write for a single bucket in one SQLite transaction.
 * Skips values > 256 KB (except html) and skips unchanged values whose half-TTL
 * has not yet elapsed.
 *
 * @param list<array{key:string, body:string, stored_at?:int, expires_at?:int, ttl?:int}> $entries
 */
function heyOgCachePutMany(string $bucket, array $entries, bool $retried = false): bool
{
    if ($entries === []) {
        return true;
    }

    $now = heyOgDiskCacheNow();
    $defaultTtl = heyOgCacheBucketTtl($bucket);
    $normalized = [];

    foreach ($entries as $entry) {
        $key = is_string($entry['key'] ?? null) ? $entry['key'] : '';
        $body = is_string($entry['body'] ?? null) ? $entry['body'] : '';

        if ($key === '' || $body === '') {
            continue;
        }

        if ($bucket !== 'html' && strlen($body) > HEY_OG_CACHE_MAX_VALUE_BYTES) {
            continue;
        }

        $storedAt = isset($entry['stored_at']) && is_int($entry['stored_at']) ? $entry['stored_at'] : $now;
        $ttl = isset($entry['ttl']) && is_int($entry['ttl']) && $entry['ttl'] > 0 ? $entry['ttl'] : $defaultTtl;
        $expiresAt = isset($entry['expires_at']) && is_int($entry['expires_at'])
            ? $entry['expires_at']
            : $storedAt + $ttl;
        $effectiveTtl = max(1, $expiresAt - $storedAt);

        $normalized[$key] = [
            'body' => $body,
            'effective_ttl' => $effectiveTtl,
            'expires_at' => $expiresAt,
            'key' => $key,
            'stored_at' => $storedAt
        ];
    }

    if ($normalized === []) {
        return true;
    }

    $store = heyOgDiskCacheStoreForBucket($bucket);
    $pdo = heyOgDiskCachePdo($store);

    if (!$pdo instanceof PDO) {
        return false;
    }

    if (!$pdo->inTransaction()) {
        heyOgDiskCacheTouchMaintain($pdo, $store);
    }

    $existing = heyOgCacheGetMany($bucket, array_keys($normalized));
    $toWrite = [];

    foreach ($normalized as $key => $item) {
        $prev = $existing[$key] ?? null;

        if (
            is_array($prev)
            && $prev['body'] === $item['body']
            && ($item['stored_at'] - $prev['stored_at']) < (int) floor($item['effective_ttl'] / 2)
        ) {
            continue;
        }

        $toWrite[] = $item;
    }

    if ($toWrite === []) {
        return true;
    }

    try {
        $startedTx = !$pdo->inTransaction();

        if ($startedTx) {
            $pdo->exec('BEGIN IMMEDIATE');
        }

        $statement = $pdo->prepare(
            'INSERT INTO entries (bucket, cache_key, body, stored_at, expires_at)
             VALUES (:bucket, :cache_key, :body, :stored_at, :expires_at)
             ON CONFLICT(bucket, cache_key) DO UPDATE SET
               body = excluded.body,
               stored_at = excluded.stored_at,
               expires_at = excluded.expires_at'
        );

        foreach ($toWrite as $item) {
            $statement->execute([
                'body' => $item['body'],
                'bucket' => $bucket,
                'cache_key' => $item['key'],
                'expires_at' => $item['expires_at'],
                'stored_at' => $item['stored_at']
            ]);
        }

        if ($startedTx) {
            $pdo->exec('COMMIT');
        }

        return true;
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            try {
                $pdo->exec('ROLLBACK');
            } catch (Throwable) {
                //
            }
        }

        if (!$retried && heyOgDiskCacheQuarantine($store, $error)) {
            return heyOgCachePutMany($bucket, $entries, true);
        }

        heyOgLogCacheWrite($bucket, 'batch:' . count($toWrite), false, heyOgSqliteErrorDetail($error));

        return false;
    }
}

/**
 * Decode a cache envelope written by heyOgCacheRemember or batch callers.
 *
 * @return array{status:'found'|'empty', value:mixed}|null
 */
function heyOgCacheDecodeEnvelope(string $body): ?array
{
    $decoded = json_decode($body, true);

    if (!is_array($decoded) || ($decoded['_v'] ?? null) !== 1 || !is_string($decoded['s'] ?? null)) {
        return null;
    }

    if ($decoded['s'] === 'empty') {
        return ['status' => 'empty', 'value' => null];
    }

    if ($decoded['s'] === 'found') {
        return ['status' => 'found', 'value' => $decoded['d'] ?? null];
    }

    return null;
}

function heyOgCacheEncodeFound(mixed $value): ?string
{
    $encoded = json_encode(
        ['_v' => 1, 's' => 'found', 'd' => $value],
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );

    return is_string($encoded) ? $encoded : null;
}

function heyOgCacheEncodeEmpty(): string
{
    return '{"_v":1,"s":"empty"}';
}

/**
 * Shared read-through helper:
 * read -> if fresh return -> release SQLite before $fetch -> write by status.
 *
 * $fetch must return ['status' => 'found'|'empty'|'error', 'value' => mixed].
 * - found: write with normal TTL (skipped if > 256 KB or unchanged before half TTL).
 * - empty: write compact sentinel with 10-minute TTL; return null.
 * - error: NEVER write; return stale cached value if present, else null.
 *
 * @param callable():array{status:string, value?:mixed} $fetch
 */
function heyOgCacheRemember(string $bucket, string $key, ?int $ttl, callable $fetch): mixed
{
    if ($key === '') {
        return null;
    }

    $effectiveTtl = ($ttl !== null && $ttl > 0) ? $ttl : heyOgCacheBucketTtl($bucket);
    $now = heyOgDiskCacheNow();
    $existing = heyOgCacheGet($bucket, $key);
    $staleEnvelope = null;

    if (is_array($existing)) {
        $staleEnvelope = heyOgCacheDecodeEnvelope($existing['body']);

        if ($staleEnvelope !== null && $existing['expires_at'] >= $now) {
            return $staleEnvelope['status'] === 'found' ? $staleEnvelope['value'] : null;
        }
    }

    // Never hold an open SQLite transaction across network I/O.
    heyOgSqliteReleaseAll();

    try {
        $result = $fetch();
    } catch (Throwable) {
        $result = ['status' => 'error'];
    }

    $status = is_array($result) && is_string($result['status'] ?? null)
        ? $result['status']
        : 'error';

    if ($status === 'error') {
        if ($staleEnvelope !== null) {
            return $staleEnvelope['status'] === 'found' ? $staleEnvelope['value'] : null;
        }

        return null;
    }

    $writeNow = heyOgDiskCacheNow();

    if ($status === 'empty') {
        $encoded = heyOgCacheEncodeEmpty();
        $emptyTtl = HEY_OG_CACHE_EMPTY_TTL_SECONDS;

        if (
            !is_array($existing)
            || $existing['body'] !== $encoded
            || ($writeNow - $existing['stored_at']) >= (int) floor($emptyTtl / 2)
        ) {
            heyOgCachePut($bucket, $key, $encoded, $writeNow, $writeNow + $emptyTtl);
        }

        return null;
    }

    $value = $result['value'] ?? null;
    $encoded = heyOgCacheEncodeFound($value);

    if ($encoded === null) {
        return $value;
    }

    if ($bucket !== 'html' && strlen($encoded) > HEY_OG_CACHE_MAX_VALUE_BYTES) {
        return $value;
    }

    if (
        !is_array($existing)
        || $existing['body'] !== $encoded
        || ($writeNow - $existing['stored_at']) >= (int) floor($effectiveTtl / 2)
    ) {
        heyOgCachePut($bucket, $key, $encoded, $writeNow, $writeNow + $effectiveTtl);
    }

    return $value;
}

function heyOgCacheReadHtml(string $cacheKey, int $ttlSeconds, bool $allowStale): ?string
{
    $row = heyOgCacheGet('html', $cacheKey);

    if ($row === null) {
        return null;
    }

    if ($row['expires_at'] > 0 && $row['expires_at'] < heyOgDiskCacheNow()) {
        return null;
    }

    if (!$allowStale && ($row['stored_at'] + $ttlSeconds) < heyOgDiskCacheNow()) {
        return null;
    }

    return $row['body'];
}

function heyOgCacheDelete(string $bucket, string $key): void
{
    $store = heyOgDiskCacheStoreForBucket($bucket);
    $pdo = heyOgDiskCachePdo($store);

    if ($pdo instanceof PDO) {
        try {
            $statement = $pdo->prepare(
                'DELETE FROM entries WHERE bucket = :bucket AND cache_key = :cache_key'
            );
            $statement->execute(['bucket' => $bucket, 'cache_key' => $key]);
        } catch (Throwable) {
            // A failed purge must not turn a 410 into a 500.
        }
    }
}

function heyOgCacheWriteHtml(string $cacheKey, string $body, ?int $ttlSeconds = null): void
{
    if ($body === '') {
        return;
    }

    $now = heyOgDiskCacheNow();
    $ttl = $ttlSeconds ?? HEY_OG_CACHE_HTML_STALE_SECONDS;

    if ($ttl < 1) {
        $ttl = HEY_OG_CACHE_HTML_STALE_SECONDS;
    }

    heyOgCachePut('html', $cacheKey, $body, $now, $now + $ttl);
}

function heyOgMetaGet(string $name): int
{
    $pdo = heyOgDiskCachePdo('locks');

    if (!$pdo instanceof PDO) {
        return 0;
    }

    try {
        $statement = $pdo->prepare('SELECT value FROM meta WHERE name = :name');
        $statement->execute(['name' => $name]);
        $value = $statement->fetchColumn();
    } catch (Throwable) {
        return 0;
    }

    return is_numeric($value) ? (int) $value : 0;
}

function heyOgMetaSet(string $name, int $value): void
{
    $pdo = heyOgDiskCachePdo('locks');

    if (!$pdo instanceof PDO) {
        return;
    }

    try {
        $statement = $pdo->prepare(
            'INSERT INTO meta (name, value) VALUES (:name, :value)
             ON CONFLICT(name) DO UPDATE SET value = excluded.value'
        );
        $statement->execute(['name' => $name, 'value' => $value]);
    } catch (Throwable) {
        // Breaker bookkeeping must not turn a render into an error page.
    }
}

/**
 * One UPDATE for a hot counter. A short busy timeout so a locked locks
 * database cannot stall the response; a missed increment stays approximate.
 */
function heyOgMetaAdd(string $name, int $delta = 1): void
{
    if ($delta === 0) {
        return;
    }

    $pdo = heyOgDiskCachePdo('locks');

    if (!$pdo instanceof PDO || $pdo->inTransaction()) {
        return;
    }

    try {
        $pdo->exec('PRAGMA busy_timeout=' . (string) HEY_OG_CACHE_META_BUSY_MS);
        $statement = $pdo->prepare(
            'UPDATE meta SET value = value + :delta WHERE name = :name'
        );
        $statement->execute(['delta' => $delta, 'name' => $name]);
    } catch (Throwable) {
        //
    } finally {
        try {
            $pdo->exec('PRAGMA busy_timeout=1000');
        } catch (Throwable) {
            //
        }
    }
}

/** True when this call flipped a 0 flag to 1. Failures are not retried by the caller. */
function heyOgMetaClaimZero(string $name): bool
{
    $pdo = heyOgDiskCachePdo('locks');

    if (!$pdo instanceof PDO || $pdo->inTransaction()) {
        return false;
    }

    try {
        $pdo->exec('PRAGMA busy_timeout=' . (string) HEY_OG_CACHE_META_BUSY_MS);
        $statement = $pdo->prepare(
            'UPDATE meta SET value = 1 WHERE name = :name AND value = 0'
        );
        $statement->execute(['name' => $name]);

        return $statement->rowCount() === 1;
    } catch (Throwable) {
        return false;
    } finally {
        try {
            $pdo->exec('PRAGMA busy_timeout=1000');
        } catch (Throwable) {
            //
        }
    }
}

/**
 * @return array<string, string>
 */
function &heyOgLockTokens(): array
{
    static $tokens = [];

    return $tokens;
}

function heyOgLockRemember(string $key, string $token): void
{
    $tokens = &heyOgLockTokens();
    $tokens[$key] = $token;

    static $armed = false;

    if ($armed) {
        return;
    }

    $armed = true;
    register_shutdown_function(static function (): void {
        $held = &heyOgLockTokens();

        foreach (array_keys($held) as $heldKey) {
            heyOgLockRelease($heldKey);
        }
    });
}

/**
 * acquired = this request owns the render.
 * held = another live request owns it.
 * unavailable = the lock store cannot answer, so nobody knows. Callers must
 * render rather than serve the site default; a lost single-flight is cheaper
 * than every share card falling back forever.
 */
function heyOgLockAcquireState(string $key, int $ttlSeconds): string
{
    if ($key === '' || $ttlSeconds <= 0) {
        return 'unavailable';
    }

    $token = bin2hex(random_bytes(8));
    $lockDir = heyOgDiskCacheDir() . '/locks';
    $state = 'unavailable';

    // Timed file record. The exclusive flock is held only while the file is
    // rewritten, never across a Lens call, and a dead process leaves an
    // expiry the next request can take.
    if (heyOgDiskCacheEnsureDir($lockDir)) {
        $state = heyOgLockAcquireFile($key, $ttlSeconds, $token);

        if ($state === 'acquired') {
            heyOgLockRemember($key, $token);

            return $state;
        }

        if ($state === 'held') {
            return $state;
        }
    }

    $pdo = heyOgDiskCachePdo('locks');

    if (!$pdo instanceof PDO) {
        return heyOgLockAcquireFile($key, $ttlSeconds, $token);
    }

    $now = heyOgDiskCacheNow();

    try {
        $pdo->exec('BEGIN IMMEDIATE');
        $delete = $pdo->prepare('DELETE FROM locks WHERE expires_at <= :now');
        $delete->execute(['now' => $now]);
        $insert = $pdo->prepare(
            'INSERT INTO locks (cache_key, expires_at, owner) VALUES (:cache_key, :expires_at, :owner)
             ON CONFLICT(cache_key) DO NOTHING'
        );
        $insert->execute([
            'cache_key' => $key,
            'expires_at' => $now + $ttlSeconds,
            'owner' => $token
        ]);
        // Read the owner back instead of trusting changes(); some SQLite
        // builds report 0 for a row that was in fact inserted, which made every
        // render look like "lock unavailable".
        $read = $pdo->prepare('SELECT owner FROM locks WHERE cache_key = :cache_key');
        $read->execute(['cache_key' => $key]);
        $owner = $read->fetchColumn();
        $read->closeCursor();
        $pdo->exec('COMMIT');

        if (is_string($owner) && $owner === $token) {
            heyOgLockRemember($key, $token);

            return 'acquired';
        }

        return is_string($owner) && $owner !== '' ? 'held' : 'unavailable';
    } catch (Throwable $error) {
        heyOgSqliteRelease($pdo);
        error_log(
            '[hey-og] cache_set(locks) => false sqlite: '
            . heyOgSqliteErrorDetail($error)
            . ' key='
            . $key
        );

        return 'unavailable';
    }
}

function heyOgLockAcquire(string $key, int $ttlSeconds): bool
{
    return heyOgLockAcquireState($key, $ttlSeconds) === 'acquired';
}

function heyOgLockRelease(string $key): void
{
    if ($key === '') {
        return;
    }

    $tokens = &heyOgLockTokens();
    $token = $tokens[$key] ?? '';
    unset($tokens[$key]);

    // TTL may have lapsed and another request owns the row. Deleting without
    // the token would drop that owner's lock.
    if ($token === '') {
        return;
    }

    $path = heyOgDiskCacheDir() . '/locks/' . hash('sha256', $key) . '.lock';

    if (is_file($path)) {
        heyOgLockReleaseFile($key, $token);

        return;
    }

    $pdo = heyOgDiskCachePdo('locks');

    if (!$pdo instanceof PDO) {
        heyOgLockReleaseFile($key, $token);

        return;
    }

    try {
        $statement = $pdo->prepare(
            'DELETE FROM locks WHERE cache_key = :cache_key AND owner = :owner'
        );
        $statement->execute(['cache_key' => $key, 'owner' => $token]);
    } catch (Throwable) {
        // Releasing a lock must not mask the render result.
    }
}

/**
 * HTML rows for one logical key across shell fingerprints.
 *
 * @return list<array{body:string, cache_key:string, expires_at:int, stored_at:int}>
 */
function heyOgCacheListHtmlForLogicalKey(string $logicalKey): array
{
    if ($logicalKey === '') {
        return [];
    }

    $pdo = heyOgDiskCachePdo('html');

    if (!$pdo instanceof PDO) {
        return [];
    }

    try {
        $statement = $pdo->prepare(
            'SELECT cache_key, body, stored_at, expires_at
             FROM entries
             WHERE bucket = :bucket AND substr(cache_key, 66) = :logical
             ORDER BY stored_at DESC'
        );
        $statement->execute(['bucket' => 'html', 'logical' => $logicalKey]);
        $rows = $statement->fetchAll(PDO::FETCH_ASSOC);
    } catch (Throwable) {
        return [];
    }

    if (!is_array($rows)) {
        return [];
    }

    $matches = [];

    foreach ($rows as $row) {
        if (!is_array($row) || !is_string($row['body']) || $row['body'] === '') {
            continue;
        }

        $cacheKey = (string) ($row['cache_key'] ?? '');

        if (preg_match('/^[a-f0-9]{64}:/', $cacheKey) !== 1) {
            continue;
        }

        $matches[] = [
            'body' => $row['body'],
            'cache_key' => $cacheKey,
            'expires_at' => (int) $row['expires_at'],
            'stored_at' => (int) $row['stored_at']
        ];
    }

    return $matches;
}

function heyOgLockAcquireFile(string $key, int $ttlSeconds, string $token): string
{
    $dir = heyOgDiskCacheDir() . '/locks';

    if (!heyOgDiskCacheEnsureDir($dir)) {
        return 'unavailable';
    }

    $path = $dir . '/' . hash('sha256', $key) . '.lock';
    $now = heyOgDiskCacheNow();
    $handle = @fopen($path, 'c+');

    if (!is_resource($handle)) {
        return 'unavailable';
    }

    if (!flock($handle, LOCK_EX | LOCK_NB)) {
        // flock can also fail on storage that does not support it. Only a
        // recorded future expiry proves another live request owns the render;
        // an empty or expired file means the lock store cannot answer.
        $raw = stream_get_contents($handle);
        fclose($handle);

        if (is_string($raw) && preg_match('/^(\d+)/', $raw, $matches) === 1
            && (int) $matches[1] > heyOgDiskCacheNow()) {
            return 'held';
        }

        return 'unavailable';
    }

    $raw = stream_get_contents($handle);
    $expiresAt = 0;

    if (is_string($raw) && preg_match('/^(\d+)/', $raw, $matches) === 1) {
        $expiresAt = (int) $matches[1];
    }

    if ($expiresAt > $now) {
        flock($handle, LOCK_UN);
        fclose($handle);

        return 'held';
    }

    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, $now + $ttlSeconds . "\n" . $token);
    fflush($handle);
    rewind($handle);
    $written = stream_get_contents($handle);
    flock($handle, LOCK_UN);
    fclose($handle);

    return is_string($written) && str_contains($written, $token) ? 'acquired' : 'unavailable';
}

function heyOgLockReleaseFile(string $key, string $token): void
{
    if ($token === '') {
        return;
    }

    $path = heyOgDiskCacheDir() . '/locks/' . hash('sha256', $key) . '.lock';
    $handle = @fopen($path, 'c+');

    if (!is_resource($handle)) {
        return;
    }

    if (!flock($handle, LOCK_EX | LOCK_NB)) {
        fclose($handle);

        return;
    }

    $raw = stream_get_contents($handle);
    $owner = '';

    if (is_string($raw) && preg_match('/^\d+\n(\S+)/', $raw, $matches) === 1) {
        $owner = $matches[1];
    }

    if ($owner === $token) {
        ftruncate($handle, 0);
        fflush($handle);
        flock($handle, LOCK_UN);
        fclose($handle);
        @unlink($path);

        return;
    }

    flock($handle, LOCK_UN);
    fclose($handle);
}

/**
 * @return array{kind:string, payload:?array}|null
 */
function heyOgCacheReadUnfurl(string $url): ?array
{
    $row = heyOgCacheGet('unfurl', $url);

    if ($row === null || $row['expires_at'] < heyOgDiskCacheNow()) {
        return null;
    }

    $decoded = json_decode($row['body'], true);

    if (!is_array($decoded)) {
        return null;
    }

    $kind = (string) ($decoded['kind'] ?? '');

    if ($kind === '' && ($decoded['ok'] ?? false) === true) {
        $kind = 'ok';
    }

    if ($kind === '') {
        $kind = 'missing';
    }

    $payload = $decoded['payload'] ?? null;

    return [
        'kind' => $kind,
        'payload' => is_array($payload) ? $payload : null
    ];
}

function heyOgCacheWriteUnfurl(string $url, string $kind, ?array $payload, int $ttlSeconds): void
{
    $encoded = json_encode(
        ['kind' => $kind, 'ok' => $kind === 'ok', 'payload' => $payload],
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );

    if (!is_string($encoded)) {
        return;
    }

    $now = heyOgDiskCacheNow();
    heyOgCachePut('unfurl', $url, $encoded, $now, $now + $ttlSeconds);
}

function heyOgCacheReadStock(string $key, bool $allowExpired): mixed
{
    $row = heyOgCacheGet('stock', $key);

    if ($row === null) {
        return null;
    }

    if (!$allowExpired && $row['expires_at'] < heyOgDiskCacheNow()) {
        return null;
    }

    $body = $row['body'];

    if (str_starts_with($body, HEY_OG_CACHE_PACKED_MARK)) {
        $packed = base64_decode(substr($body, strlen(HEY_OG_CACHE_PACKED_MARK)), true);
        $body = is_string($packed) ? (string) @gzdecode($packed) : '';
    }

    $decoded = json_decode($body, true);

    if ($decoded === null && $body !== 'null') {
        return null;
    }

    return $decoded;
}

/**
 * The market's list is 430 KB of JSON for 570 stocks, over what a row may hold,
 * and 76 KB packed. Unpacking it takes a few milliseconds; asking Coinbase for it
 * again takes about a second.
 */
function heyOgCacheWriteStock(string $key, mixed $value, int $ttlSeconds): void
{
    $encoded = json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

    if (!is_string($encoded)) {
        return;
    }

    if (strlen($encoded) > HEY_OG_CACHE_PACK_OVER_BYTES) {
        $packed = gzencode($encoded, 6);
        $encoded = is_string($packed) ? HEY_OG_CACHE_PACKED_MARK . base64_encode($packed) : $encoded;
    }

    $now = heyOgDiskCacheNow();
    heyOgCachePut('stock', $key, $encoded, $now, $now + $ttlSeconds);
}

/**
 * Token bucket. $burst is the capacity, $perSecond is the refill rate.
 * Returns false when the bucket is empty so the caller can answer 429.
 */
function heyOgConsumeRequestBudget(
    string $actor,
    float $now,
    int $burst = 30,
    float $perSecond = 10
): bool {
    if ($actor === '' || $burst < 1 || $perSecond <= 0) {
        return true;
    }

    $pdo = heyOgDiskCachePdo();

    if (!$pdo instanceof PDO) {
        return true;
    }

    try {
        $pdo->exec('BEGIN IMMEDIATE');
        $statement = $pdo->prepare(
            'SELECT body FROM entries WHERE bucket = :bucket AND cache_key = :cache_key'
        );
        $statement->execute(['bucket' => 'budget', 'cache_key' => $actor]);
        $raw = $statement->fetchColumn();
        $tokens = (float) $burst;
        $updatedAt = $now;

        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded) && isset($decoded['tokens'], $decoded['updated_at'])) {
                $tokens = (float) $decoded['tokens'];
                $updatedAt = (float) $decoded['updated_at'];
                $tokens = min($burst, $tokens + max(0, $now - $updatedAt) * $perSecond);
            }
        }

        $allowed = $tokens >= 1;
        if ($allowed) {
            $tokens -= 1;
        }

        $encoded = json_encode(
            ['tokens' => $tokens, 'updated_at' => $now],
            JSON_UNESCAPED_SLASHES
        );
        heyOgCachePutInTransaction(
            $pdo,
            'budget',
            $actor,
            is_string($encoded) ? $encoded : '{}',
            (int) $now,
            (int) $now + 120
        );
        $pdo->exec('COMMIT');

        return $allowed;
    } catch (Throwable) {
        if ($pdo->inTransaction()) {
            $pdo->exec('ROLLBACK');
        }

        return true;
    }
}

function heyOgCacheConsumeRateLimit(
    string $bucket,
    string $actor,
    int $max,
    int $windowSeconds
): bool {
    $pdo = heyOgDiskCachePdo();

    if (!$pdo instanceof PDO) {
        return true;
    }

    heyOgDiskCacheTouchMaintain($pdo);
    $now = heyOgDiskCacheNow();

    try {
        $pdo->exec('BEGIN IMMEDIATE');
        $statement = $pdo->prepare(
            'SELECT body, expires_at FROM entries WHERE bucket = :bucket AND cache_key = :cache_key'
        );
        $statement->execute(['bucket' => $bucket, 'cache_key' => $actor]);
        $row = $statement->fetch(PDO::FETCH_ASSOC);
        $windowStart = $now;
        $count = 0;

        if (is_array($row) && is_string($row['body']) && (int) $row['expires_at'] >= $now) {
            $decoded = json_decode($row['body'], true);

            if (is_array($decoded)) {
                $windowStart = (int) ($decoded['window_start'] ?? $now);
                $count = (int) ($decoded['count'] ?? 0);
            }
        }

        if (($now - $windowStart) >= $windowSeconds) {
            $windowStart = $now;
            $count = 0;
        }

        if ($count >= $max) {
            $pdo->exec('COMMIT');

            return false;
        }

        $count++;
        $encoded = json_encode(
            ['count' => $count, 'window_start' => $windowStart],
            JSON_UNESCAPED_SLASHES
        );
        heyOgCachePutInTransaction(
            $pdo,
            $bucket,
            $actor,
            is_string($encoded) ? $encoded : '{}',
            $now,
            $windowStart + $windowSeconds
        );
        $pdo->exec('COMMIT');

        return true;
    } catch (Throwable) {
        if ($pdo->inTransaction()) {
            $pdo->exec('ROLLBACK');
        }

        return true;
    }
}

function heyOgDiskCacheMaxBytesForStore(string $store): int
{
    if ($store === 'html') {
        $override = getenv('HEY_OG_CACHE_MAX_BYTES_HTML');

        if (is_string($override) && preg_match('/^\d+$/', $override) === 1 && (int) $override > 0) {
            return (int) $override;
        }

        return HEY_OG_CACHE_HTML_MAX_BYTES;
    }

    $override = getenv('HEY_OG_CACHE_MAX_BYTES_STORE');

    if (is_string($override) && preg_match('/^\d+$/', $override) === 1 && (int) $override > 0) {
        return (int) $override;
    }

    return HEY_OG_CACHE_STORE_MAX_BYTES;
}

function heyOgDiskCacheSqliteSizeBytes(PDO $pdo, string $path): int
{
    clearstatcache(true, $path);
    $fileSize = is_file($path) ? (int) @filesize($path) : 0;

    if ($fileSize > 0) {
        return $fileSize;
    }

    try {
        $countStmt = $pdo->query('PRAGMA page_count');
        $sizeStmt = $pdo->query('PRAGMA page_size');
        $pages = $countStmt instanceof PDOStatement ? (int) $countStmt->fetchColumn() : 0;
        $pageSize = $sizeStmt instanceof PDOStatement ? (int) $sizeStmt->fetchColumn() : 0;

        if ($countStmt instanceof PDOStatement) {
            $countStmt->closeCursor();
        }
        if ($sizeStmt instanceof PDOStatement) {
            $sizeStmt->closeCursor();
        }

        return $pages * $pageSize;
    } catch (Throwable) {
        return 0;
    }
}

function heyOgDiskCacheEnforceSizeLimit(PDO $pdo, string $dir, string $store): void
{
    if ($store === 'locks') {
        return;
    }

    $maxBytes = heyOgDiskCacheMaxBytesForStore($store);
    $path = $dir . '/' . heyOgDiskCacheSqliteName($store);

    try {
        $checkpoint = $pdo->query('PRAGMA wal_checkpoint(TRUNCATE)');

        if ($checkpoint instanceof PDOStatement) {
            $checkpoint->fetchAll();
            $checkpoint->closeCursor();
        }
    } catch (Throwable) {
        //
    }

    if (heyOgDiskCacheSqliteSizeBytes($pdo, $path) <= $maxBytes) {
        return;
    }

    $targetBytes = (int) floor($maxBytes * 0.85);

    for ($pass = 0; $pass < HEY_OG_CACHE_EVICT_MAX_PASSES; $pass++) {
        try {
            $pdo->exec('BEGIN IMMEDIATE');
            $deleted = $pdo->exec(
                "DELETE FROM entries
                 WHERE rowid IN (
                   SELECT rowid FROM entries
                   WHERE NOT (bucket = 'stock' AND cache_key = 'catalog')
                   ORDER BY stored_at ASC
                   LIMIT " . (string) HEY_OG_CACHE_EVICT_BATCH . '
                 )'
            );
            $pdo->exec('COMMIT');
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                try {
                    $pdo->exec('ROLLBACK');
                } catch (Throwable) {
                    //
                }
            }

            error_log('[hey-og] cache size evict failed: ' . $error->getMessage());

            return;
        }

        try {
            $pdo->exec('PRAGMA incremental_vacuum(200)');
            $checkpoint = $pdo->query('PRAGMA wal_checkpoint(TRUNCATE)');

            if ($checkpoint instanceof PDOStatement) {
                $checkpoint->fetchAll();
                $checkpoint->closeCursor();
            }
        } catch (Throwable $error) {
            error_log('[hey-og] cache incremental_vacuum failed: ' . $error->getMessage());

            return;
        }

        if (!is_int($deleted) || $deleted === 0) {
            break;
        }

        if (heyOgDiskCacheSqliteSizeBytes($pdo, $path) <= $targetBytes) {
            break;
        }
    }
}

function heyOgDiskCacheMaintain(bool $force = false): void
{
    foreach (['html', 'sidebar', 'store'] as $store) {
        $pdo = heyOgDiskCachePdo($store);

        if (!$pdo instanceof PDO) {
            continue;
        }

        heyOgDiskCacheMaybeMaintain($pdo, heyOgDiskCacheDir(), $force, $store);
    }
}

function heyOgDiskCacheTouchMaintain(PDO $pdo, string $store = 'store'): void
{
    static $checkedAt = [];
    $now = heyOgDiskCacheNow();
    $id = spl_object_id($pdo);

    if (isset($checkedAt[$id]) && ($now - $checkedAt[$id]) < HEY_OG_CACHE_MAINTAIN_INTERVAL_SECONDS) {
        return;
    }

    $checkedAt[$id] = $now;

    if ($pdo->inTransaction()) {
        return;
    }

    heyOgDiskCacheMaybeMaintain($pdo, heyOgDiskCacheDir(), false, $store);
}

function heyOgDiskCacheMaybeMaintain(PDO $pdo, string $dir, bool $force = false, string $store = 'store'): void
{
    $now = heyOgDiskCacheNow();

    try {
        $pdo->exec('BEGIN IMMEDIATE');
        $statement = $pdo->query("SELECT value FROM meta WHERE name = 'maintained_at'");
        $last = $statement instanceof PDOStatement ? (int) $statement->fetchColumn() : 0;

        if ($statement instanceof PDOStatement) {
            $statement->closeCursor();
        }

        if (!$force && $last > 0 && ($now - $last) < HEY_OG_CACHE_MAINTAIN_INTERVAL_SECONDS) {
            $pdo->exec('COMMIT');

            return;
        }

        $stamp = $pdo->prepare(
            "INSERT INTO meta (name, value) VALUES ('maintained_at', :value)
             ON CONFLICT(name) DO UPDATE SET value = excluded.value"
        );
        $stamp->execute(['value' => $now]);
        $purge = $pdo->prepare(
            "DELETE FROM entries
             WHERE expires_at < :now
               AND NOT (bucket = 'stock' AND cache_key = 'catalog')"
        );
        $purge->execute(['now' => $now]);
        $pdo->exec('COMMIT');
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            try {
                $pdo->exec('ROLLBACK');
            } catch (Throwable) {
                //
            }
        }

        error_log('[hey-og] cache maintain failed: ' . $error->getMessage());
        heyOgDiskCachePruneQuarantine($dir);

        return;
    }

    heyOgDiskCacheEnforceSizeLimit($pdo, $dir, $store);
    heyOgDiskCachePruneQuarantine($dir);
    heyOgDiskCacheDeleteLegacy($dir, HEY_OG_CACHE_LEGACY_DELETE_BATCH);
}

function heyOgDiskCachePruneQuarantine(string $dir): void
{
    if (!is_dir($dir)) {
        return;
    }

    foreach (['html', 'sidebar', 'locks', 'store', 'copy'] as $store) {
        $paths = glob($dir . '/' . $store . '.sqlite*');

        if (!is_array($paths)) {
            continue;
        }

        $paths = array_values(array_filter(
            $paths,
            static fn (string $path): bool => str_contains($path, '.bad-')
        ));

        if (count($paths) <= HEY_OG_CACHE_QUARANTINE_KEEP) {
            continue;
        }

        usort(
            $paths,
            static function (string $left, string $right): int {
                return ((int) @filemtime($right)) <=> ((int) @filemtime($left));
            }
        );

        foreach (array_slice($paths, HEY_OG_CACHE_QUARANTINE_KEEP) as $old) {
            if (is_string($old)) {
                @unlink($old);
            }
        }
    }
}

function heyOgCachePutInTransaction(
    PDO $pdo,
    string $bucket,
    string $key,
    string $body,
    int $storedAt,
    int $expiresAt
): void {
    $statement = $pdo->prepare(
        'INSERT INTO entries (bucket, cache_key, body, stored_at, expires_at)
         VALUES (:bucket, :cache_key, :body, :stored_at, :expires_at)
         ON CONFLICT(bucket, cache_key) DO UPDATE SET
           body = excluded.body,
           stored_at = excluded.stored_at,
           expires_at = excluded.expires_at'
    );
    $statement->execute([
        'body' => $body,
        'bucket' => $bucket,
        'cache_key' => $key,
        'expires_at' => $expiresAt,
        'stored_at' => $storedAt
    ]);
}

function heyOgDiskCacheIsProtectedName(string $name): bool
{
    if ($name === '.htaccess' || $name === 'locks' || $name === 'quarantine.lock') {
        return true;
    }

    if (str_contains($name, '.sqlite') && str_contains($name, '.bad-')) {
        return true;
    }

    foreach (['html', 'sidebar', 'locks', 'store', 'vitals', 'copy'] as $store) {
        if (
            $name === $store . '.sqlite'
            || $name === $store . '.sqlite-wal'
            || $name === $store . '.sqlite-shm'
            || $name === $store . '.sqlite-journal'
        ) {
            return true;
        }
    }

    return false;
}

function heyOgDiskCacheDeleteLegacy(string $dir, int $budget): void
{
    if (!is_dir($dir) || $budget < 1) {
        return;
    }

    $deleted = 0;
    $pendingDirs = [$dir];

    while ($pendingDirs !== [] && $deleted < $budget) {
        $current = array_pop($pendingDirs);

        if (!is_string($current) || !is_dir($current)) {
            continue;
        }

        $handle = opendir($current);

        if ($handle === false) {
            continue;
        }

        while (($name = readdir($handle)) !== false) {
            if ($name === '.' || $name === '..') {
                continue;
            }

            $path = $current . DIRECTORY_SEPARATOR . $name;

            if (is_dir($path)) {
                if ($name !== 'locks') {
                    $pendingDirs[] = $path;
                }
                continue;
            }

            if ($current === $dir && heyOgDiskCacheIsProtectedName($name)) {
                continue;
            }

            if (@unlink($path)) {
                $deleted++;
            }

            if ($deleted >= $budget) {
                break;
            }
        }

        closedir($handle);
    }

    heyOgDiskCacheRemoveEmptyLegacyDirs($dir);
}

function heyOgDiskCacheRemoveEmptyLegacyDirs(string $dir): void
{
    $pending = [$dir . DIRECTORY_SEPARATOR . 'unfurl', $dir . DIRECTORY_SEPARATOR . 'stocks'];

    while ($pending !== []) {
        $current = array_pop($pending);

        if (!is_string($current) || !is_dir($current)) {
            continue;
        }

        $children = scandir($current);

        if (!is_array($children)) {
            continue;
        }

        $isEmpty = true;

        foreach ($children as $name) {
            if ($name === '.' || $name === '..') {
                continue;
            }

            $path = $current . DIRECTORY_SEPARATOR . $name;

            if (is_dir($path)) {
                $pending[] = $path;
                $isEmpty = false;
                continue;
            }

            $isEmpty = false;
        }

        if ($isEmpty) {
            @rmdir($current);
        }
    }
}
