<?php

declare(strict_types=1);

require __DIR__ . '/xPreview.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$canonical = static function (string $url): ?string {
    $parsed = parseXStatusUrl($url);

    return is_array($parsed) ? $parsed['canonical'] : null;
};

$assert($canonical('https://x.com/jack/status/20') === 'https://x.com/jack/status/20', 'keeps a canonical status url');
$assert($canonical('https://twitter.com/jack/status/20?s=20&t=abc') === 'https://x.com/jack/status/20', 'drops tracking query');
$assert($canonical('https://mobile.twitter.com/jack/status/20/photo/1') === 'https://x.com/jack/status/20', 'drops a photo suffix');
$assert($canonical('https://fxtwitter.com/jack/status/20') === 'https://x.com/jack/status/20', 'rewrites fxtwitter');
$assert($canonical('https://fixupx.com/jack/status/20') === 'https://x.com/jack/status/20', 'rewrites fixupx');
$assert($canonical('https://twitter.com/jack/statuses/20') === 'https://x.com/jack/status/20', 'accepts statuses');
$assert($canonical('https://x.com/i/web/status/20') === 'https://x.com/i/status/20', 'collapses i/web');
$assert($canonical('https://x.com/jack') === null, 'rejects a profile');
$assert($canonical('https://example.com/jack/status/20') === null, 'rejects other hosts');

$html = '<blockquote class="twitter-tweet"><p lang="tr" dir="ltr">Merhaba &amp; hoş geldin<br>ikinci satır <a href="https://t.co/abc">https://t.co/abc</a> <a href="https://t.co/xyz">pic.twitter.com/xyz123</a></p>&mdash; Ada (@ada) <a href="https://twitter.com/ada/status/1">30 Ekim 2026</a></blockquote>';
$parsed = parseXOembedHtml($html);
$assert($parsed['text'] === "Merhaba & hoş geldin\nikinci satır https://t.co/abc", 'keeps text and drops the media short link');
$assert($parsed['hasMedia'] === true, 'flags pic.twitter.com');
$assert($parsed['dateText'] === '30 Ekim 2026', 'reads the date link');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

fwrite(STDOUT, "xPreview ok\n");
