<?php

declare(strict_types=1);

require_once __DIR__ . '/diskCache.inc.php';

/**
 * The three speed numbers of real page views, kept as counters: how many views
 * of a day, page and device fell in each time bucket. No visitor, address or
 * path is stored, and the table cannot outgrow days × pages × buckets.
 */
const VITALS_KEEP_DAYS = 60;
const VITALS_REPORT_DAYS = 28;
const VITALS_RATE_LIMIT_MAX = 120;
const VITALS_MAX_BODY_BYTES = 512;
const VITALS_MAX_MS = 120000;
/** Below this many views a percentile says nothing. */
const VITALS_MIN_VIEWS = 50;
const VITALS_PAGES = ['home', 'post', 'profile', 'other'];
const VITALS_DEVICES = ['phone', 'computer'];
/** 75 of 100 page views should be at or under these (milliseconds). */
const VITALS_TARGETS = ['lcp' => 2500, 'takeover' => 4000, 'tap' => 200];

function vitalsPdo(): ?PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dir = heyOgDiskCacheDir();

    if (!heyOgDiskCacheEnsureDir($dir)) {
        return null;
    }

    try {
        $next = new PDO('sqlite:' . $dir . '/vitals.sqlite', null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
        ]);
        heyOgSqliteApplyPragmas($next);
        $next->exec(
            'CREATE TABLE IF NOT EXISTS vitals ('
            . 'day INTEGER, page TEXT, device TEXT, metric TEXT, bucket INTEGER, views INTEGER, '
            . 'PRIMARY KEY (day, page, device, metric, bucket)) WITHOUT ROWID'
        );
        $pdo = $next;
    } catch (Throwable $error) {
        error_log('vitals store: ' . $error->getMessage());

        return null;
    }

    return $pdo;
}

/** Upper edge of the bucket: 20 ms steps for taps, 100 ms for loading. */
function vitalsBucket(string $metric, int $ms): int
{
    $step = $metric === 'tap' ? 20 : 100;

    return (int) (ceil($ms / $step) * $step);
}

/**
 * @return array{device:string,lcp:int,page:string,takeover:int,tap:int}|null
 */
function vitalsParse(string $body): ?array
{
    if ($body === '' || strlen($body) > VITALS_MAX_BODY_BYTES) {
        return null;
    }

    $data = json_decode($body, true);

    if (
        !is_array($data)
        || !in_array($data['page'] ?? null, VITALS_PAGES, true)
        || !in_array($data['device'] ?? null, VITALS_DEVICES, true)
    ) {
        return null;
    }

    $view = ['device' => $data['device'], 'page' => $data['page']];

    foreach (array_keys(VITALS_TARGETS) as $metric) {
        $ms = $data[$metric] ?? null;

        if (!is_int($ms) || $ms < 0 || $ms > VITALS_MAX_MS) {
            return null;
        }

        $view[$metric] = $ms;
    }

    return $view;
}

/**
 * Bucket 0 is "left before it happened". It is kept for takeover, where it is
 * the reader who gave up; for a tap it only means nobody tapped.
 */
function vitalsRecord(array $view): bool
{
    $pdo = vitalsPdo();

    if (!$pdo instanceof PDO) {
        return false;
    }

    $day = intdiv(heyOgDiskCacheNow(), 86400);

    try {
        $pdo->exec('BEGIN IMMEDIATE');
        $insert = $pdo->prepare(
            'INSERT INTO vitals VALUES (?, ?, ?, ?, ?, 1) '
            . 'ON CONFLICT DO UPDATE SET views = views + 1'
        );

        foreach (array_keys(VITALS_TARGETS) as $metric) {
            $ms = $view[$metric];

            if ($ms === 0 && $metric !== 'takeover') {
                continue;
            }

            $insert->execute([$day, $view['page'], $view['device'], $metric, vitalsBucket($metric, $ms)]);
        }

        $pdo->prepare('DELETE FROM vitals WHERE day < ?')->execute([$day - VITALS_KEEP_DAYS]);
        $pdo->exec('COMMIT');

        return true;
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->exec('ROLLBACK');
        }

        error_log('vitals write: ' . $error->getMessage());

        return false;
    }
}

/**
 * 75th percentile per page and device. A view that ended before takeover ranks
 * as slower than every measured one, so readers who gave up cannot make the
 * number look better; `null` then means more than a quarter of them left.
 *
 * View counts are left out on purpose: the report is readable by anyone.
 */
function vitalsReport(): array
{
    $report = ['days' => VITALS_REPORT_DAYS, 'pages' => [], 'targets' => VITALS_TARGETS];
    $pdo = vitalsPdo();

    if (!$pdo instanceof PDO) {
        return $report;
    }

    $rows = $pdo->prepare(
        'SELECT page, device, metric, bucket, SUM(views) AS views FROM vitals WHERE day > ? '
        . 'GROUP BY page, device, metric, bucket ORDER BY bucket = 0, bucket'
    );
    $rows->execute([intdiv(heyOgDiskCacheNow(), 86400) - VITALS_REPORT_DAYS]);
    $groups = [];

    foreach ($rows->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $groups[$row['page']][$row['device']][$row['metric']][(int) $row['bucket']] = (int) $row['views'];
    }

    foreach ($groups as $page => $devices) {
        foreach ($devices as $device => $metrics) {
            foreach ($metrics as $metric => $buckets) {
                $total = array_sum($buckets);

                if ($total < VITALS_MIN_VIEWS) {
                    continue;
                }

                $seen = 0;
                $p75 = null;

                foreach ($buckets as $bucket => $views) {
                    $seen += $views;

                    if ($seen >= $total * 0.75) {
                        $p75 = $bucket === 0 ? null : $bucket;
                        break;
                    }
                }

                $entry = ['ok' => $p75 !== null && $p75 <= VITALS_TARGETS[$metric], 'p75' => $p75];

                if ($metric === 'takeover') {
                    $entry['leftBeforePercent'] = (int) round(100 * ($buckets[0] ?? 0) / $total);
                }

                $report['pages'][$page][$device][$metric] = $entry;
            }
        }
    }

    return $report;
}
