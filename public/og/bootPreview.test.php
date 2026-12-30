<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$failed = 0;
$assert = static function (bool $condition, string $label) use (&$failed): void {
    if (!$condition) {
        $failed++;
        fwrite(STDERR, "FAIL: {$label}\n");
    }
};

$evil = '"><script>alert(1)</script>';
$post = [
    '__typename' => 'Post',
    'author' => ['metadata' => ['name' => $evil, 'picture' => 'javascript:alert(1)'], 'username' => ['localName' => $evil]],
    'feed' => ['group' => ['metadata' => ['name' => $evil]]],
    'metadata' => [
        '__typename' => 'ImageMetadata',
        'content' => $evil . ' ' . str_repeat('words and more words ', 12),
        'image' => ['height' => 100, 'item' => 'https://cdn.example/a".png', 'width' => 200]
    ]
];
$html = heyBootPreviewFeed([$post]);
$assert($html !== '', 'a long post is previewed');
$assert(!str_contains($html, '<script'), 'post text is escaped');
$assert(!str_contains($html, 'javascript:'), 'only http avatars are drawn');
$assert(!str_contains($html, 'a".png'), 'attribute values are escaped');

$warned = $post;
$warned['metadata']['contentWarning'] = 'NSFW';
$assert(heyBootPreviewFeed([$warned]) === '', 'posts with a content warning stay out');
$short = $post;
$short['metadata']['content'] = 'gm';
$assert(str_contains(heyBootPreviewFeed([$short]), '<p>gm</p>'), 'a short caption is shown, as in Discover');
$short['metadata']['content'] = '🔥🔥 !!';
$assert(heyBootPreviewFeed([$short]) === '', 'a caption without a word stays out, as in Discover');
$assert(!str_contains($html, 'hp-cut'), 'seven lines fit');
$long = $post;
$long['metadata']['content'] .= str_repeat('and even more words ', 8);
$assert(str_contains(heyBootPreviewFeed([$long]), 'class="hp-b hp-cut"'), 'a long text leaves room for "Show more"');
$long['metadata']['content'] = str_repeat("line\n", 10);
$assert(str_contains(heyBootPreviewFeed([$long]), 'class="hp-b hp-cut"'), 'as do many short lines');

$profile = heyBootPreviewProfile($evil, $evil, '', 'https://cdn.example/c.png', '', $evil);
$assert(!str_contains($profile, '<script'), 'profile text is escaped');
$assert(heyBootPreviewProfile('A', 'a', '', '', '', '') === '', 'no cover keeps the logo');

$shell = '<div id="_hey_boot" aria-hidden="true"><img class="boot-brand" src="/logo-boot.webp" /></div>';
$next = heyOgReplaceBootSplash($shell, '<p>x$1</p>', 'feed');
$assert(str_contains($next, 'data-hey-preview="feed"') && str_contains($next, '<p>x$1</p>'), 'the splash is replaced literally');
$assert(str_contains($next, 'boot-brand'), 'wide screens keep the logo');
$assert(heyOgReplaceBootSplash($shell, '', 'feed') === $shell, 'an empty preview changes nothing');

$sources = heyDiscoverSources('<script data-rank-url="https://x.test/r?a=1&amp;b=2">' . "\n    var hydrateQuery = \"query A {\\n  b(c: \\\"d\\\")\\n}\";\n</script>");
$assert($sources === ['hydrateQuery' => "query A {\n  b(c: \"d\")\n}", 'rankUrl' => 'https://x.test/r?a=1&b=2'], 'query and endpoint come from the shell');
$assert(heyDiscoverSources('<html></html>') === null, 'a shell without them disables the server list');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

echo "bootPreview.test.php: OK\n";
