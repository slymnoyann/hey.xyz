<?php

declare(strict_types=1);

/**
 * cPanel Cron Job script for automatic IndexNow submission (Bing, Yandex,
 * Naver, Seznam, Yep, AI search engines).
 *
 * Usage in cPanel → Cron Jobs (e.g. daily at 04:00):
 *   php /home/<cpanel-user>/public_html/og/cron-indexnow.php
 *
 * Reads local sitemap XML files in the web root, skips URLs already submitted
 * (tracked in og/.cache/indexnow-submitted.json), and submits new URLs to
 * https://api.indexnow.org/indexnow in batches of up to 10,000.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only');
}

const HEY_INDEXNOW_SITE = 'https://hey.xyz';
const HEY_INDEXNOW_HOST = 'hey.xyz';
const HEY_INDEXNOW_KEY = 'your-indexnow-key';
const HEY_INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const HEY_INDEXNOW_BATCH = 10000;

$webRoot = dirname(__DIR__);
$stateDir = __DIR__ . '/.cache';
$stateFile = $stateDir . '/indexnow-submitted.json';

if (!is_dir($stateDir)) {
    @mkdir($stateDir, 0755, true);
}

$submitted = [];
if (is_file($stateFile)) {
    $decoded = json_decode((string) @file_get_contents($stateFile), true);
    if (is_array($decoded)) {
        $submitted = array_fill_keys(array_map('strval', $decoded), true);
    }
}

$forceFull = in_array('--full', $argv ?? [], true);
$files = glob($webRoot . '/sitemap-*.xml') ?: [];
$allUrls = [];

foreach ($files as $file) {
    $xml = (string) @file_get_contents($file);
    if ($xml === '' || str_contains($xml, '<sitemapindex')) {
        continue;
    }
    if (preg_match_all('#<loc>\s*([^<]+?)\s*</loc>#', $xml, $matches) > 0) {
        foreach ($matches[1] as $raw) {
            $url = html_entity_decode(trim($raw), ENT_XML1 | ENT_QUOTES, 'UTF-8');
            if (str_starts_with($url, HEY_INDEXNOW_SITE . '/') && !str_contains($url, '/og/')) {
                $allUrls[$url] = true;
            }
        }
    }
}

$toSubmit = [];
foreach (array_keys($allUrls) as $url) {
    if ($forceFull || !isset($submitted[$url])) {
        $toSubmit[] = $url;
    }
}

if ($toSubmit === []) {
    echo "IndexNow: 0 new URLs to submit (" . count($allUrls) . " tracked).\n";
    exit(0);
}

$chunks = array_chunk($toSubmit, HEY_INDEXNOW_BATCH);
$sent = 0;

foreach ($chunks as $index => $batch) {
    $payload = json_encode([
        'host' => HEY_INDEXNOW_HOST,
        'key' => HEY_INDEXNOW_KEY,
        'keyLocation' => HEY_INDEXNOW_SITE . '/' . HEY_INDEXNOW_KEY . '.txt',
        'urlList' => $batch,
    ], JSON_UNESCAPED_SLASHES);

    $ch = curl_init(HEY_INDEXNOW_ENDPOINT);
    curl_setopt_array($ch, [
        CURLOPT_HTTPHEADER => ['Content-Type: application/json; charset=utf-8'],
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
    ]);
    $response = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($status !== 200 && $status !== 202) {
        fwrite(STDERR, "IndexNow batch " . ($index + 1) . " failed (HTTP {$status}): {$response}\n");
        exit(1);
    }

    foreach ($batch as $url) {
        $submitted[$url] = true;
    }
    $sent += count($batch);
    echo "IndexNow batch " . ($index + 1) . "/" . count($chunks) . ": submitted " . count($batch) . " URLs (HTTP {$status}).\n";
}

@file_put_contents($stateFile, json_encode(array_keys($submitted), JSON_UNESCAPED_SLASHES));
echo "IndexNow: done ({$sent} submitted, " . count($submitted) . " total remembered).\n";
