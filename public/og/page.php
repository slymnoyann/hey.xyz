<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/staticPages.inc.php';
require_once __DIR__ . '/legalPage.inc.php';

$siteUrl = resolveSiteUrl();
$path = trim((string) ($_GET['path'] ?? ''), "/ \t\n\r");
$html = $path === '' ? null : buildStandaloneStaticPageHtml($path, $siteUrl);

// Pages without generated content still get the SPA shell with OG meta.
if ($html === null && $path !== '') {
    $html = buildStaticMarketingPageHtml($path, $siteUrl);
}

if ($html === null) {
    sendOgErrorResponse($siteUrl, $siteUrl, 404);
}

if (heyOgIsLegalPage($path)) {
    $html = heyOgInjectLegalPage($html, $path);
}

sendOgResponse($html);
