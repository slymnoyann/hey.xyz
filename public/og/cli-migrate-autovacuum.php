<?php

declare(strict_types=1);

/**
 * Offline CLI migration: switch existing OG SQLite cache databases to
 * `PRAGMA auto_vacuum = INCREMENTAL` and compact them once with `VACUUM`.
 *
 * Full VACUUM must never run during visitor requests; run this script via CLI
 * during maintenance or after deploy:
 *   php public/og/cli-migrate-autovacuum.php
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only\n");
}

require_once __DIR__ . '/diskCache.inc.php';

$dir = heyOgDiskCacheDir();
$stores = ['html', 'sidebar', 'store'];
$exitCode = 0;

foreach ($stores as $store) {
    $path = $dir . '/' . heyOgDiskCacheSqliteName($store);

    if (!is_file($path)) {
        fwrite(STDOUT, "[{$store}] skip (not found: {$path})\n");
        continue;
    }

    clearstatcache(true, $path);
    $before = (int) @filesize($path);

    try {
        $pdo = new PDO('sqlite:' . $path, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_TIMEOUT => 30
        ]);
        $pdo->exec('PRAGMA busy_timeout=30000');

        $modeStmt = $pdo->query('PRAGMA auto_vacuum');
        $mode = $modeStmt instanceof PDOStatement ? (int) $modeStmt->fetchColumn() : 0;

        if ($modeStmt instanceof PDOStatement) {
            $modeStmt->closeCursor();
        }

        if ($mode === 2) {
            $pdo->exec('CREATE INDEX IF NOT EXISTS idx_entries_expires ON entries (expires_at)');
            $pdo->exec('CREATE INDEX IF NOT EXISTS idx_entries_stored ON entries (stored_at)');
            $pdo->exec('PRAGMA incremental_vacuum(500)');
            $cp = $pdo->query('PRAGMA wal_checkpoint(TRUNCATE)');
            if ($cp instanceof PDOStatement) {
                $cp->fetchAll();
                $cp->closeCursor();
            }
            clearstatcache(true, $path);
            $after = (int) @filesize($path);
            fwrite(STDOUT, "[{$store}] already INCREMENTAL ({$before} -> {$after} bytes)\n");
            continue;
        }

        $pdo->exec('PRAGMA auto_vacuum = INCREMENTAL');
        $pdo->exec('VACUUM');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_entries_expires ON entries (expires_at)');
        $pdo->exec('CREATE INDEX IF NOT EXISTS idx_entries_stored ON entries (stored_at)');
        $cp = $pdo->query('PRAGMA wal_checkpoint(TRUNCATE)');
        if ($cp instanceof PDOStatement) {
            $cp->fetchAll();
            $cp->closeCursor();
        }
        $pdo = null;

        clearstatcache(true, $path);
        $after = (int) @filesize($path);
        fwrite(STDOUT, "[{$store}] migrated to INCREMENTAL ({$before} -> {$after} bytes)\n");
    } catch (Throwable $error) {
        fwrite(STDERR, "[{$store}] FAILED: {$error->getMessage()}\n");
        $exitCode = 1;
    }
}

exit($exitCode);
