<?php

declare(strict_types=1);

/**
 * Live sitemap of the Hey bridge index and one page per supported network.
 */

header('X-Content-Type-Options: nosniff');

$catalogPath = __DIR__ . '/og/bridgeNetworks.json';
$catalog = json_decode((string) file_get_contents($catalogPath), true);
$networks = is_array($catalog['networks'] ?? null) ? $catalog['networks'] : [];
$paths = ['/bridge'];

foreach ($networks as $network) {
    if (!is_array($network)) {
        continue;
    }

    $slug = strtolower(trim((string) ($network['slug'] ?? '')));
    if ($slug !== '' && preg_match('/^[a-z0-9-]+$/', $slug) === 1) {
        $paths[] = '/bridge/' . $slug;
    }
}

$paths = array_values(array_unique($paths));

if (count($paths) < 2) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo 'Bridge catalog is unavailable';
    exit;
}

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=900');

$catalogMtime = filemtime($catalogPath);
$lastmod = $catalogMtime !== false ? gmdate('Y-m-d', $catalogMtime) : null;
$lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
];

foreach ($paths as $path) {
    $loc = 'https://hey.xyz' . $path;
    $lastmodTag = $lastmod !== null ? '<lastmod>' . $lastmod . '</lastmod>' : '';
    $lines[] = '  <url><loc>'
        . htmlspecialchars($loc, ENT_XML1 | ENT_QUOTES, 'UTF-8')
        . '</loc>'
        . $lastmodTag
        . '</url>';
}

$lines[] = '</urlset>';

echo implode("\n", $lines) . "\n";
