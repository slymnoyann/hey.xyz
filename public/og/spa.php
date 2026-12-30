<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$html = loadSpaIndexHtml();

if (!is_string($html) || $html === '') {
    http_response_code(404);
    header('Cache-Control: no-cache');
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Not found';

    return;
}

$html = heyOgApplyBootCookiesToSpaHtml($html, false);
// An address nobody serves: the tab must not read as the home page.
$title = 'Page not found • Hey';
$html = replaceFirstMatch('/<title>.*?<\/title>/is', '<title>' . escapeHtml($title) . '</title>', $html);
$html = upsertMetaTag($html, 'name', 'robots', 'noindex,nofollow');
$html = upsertMetaTag($html, 'property', 'og:title', $title);
$html = upsertMetaTag($html, 'name', 'twitter:title', $title);

sendOgResponse($html, 404, false, 'no-cache', '0', '');
