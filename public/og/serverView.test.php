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

// A shared document is allowed by the text of its scripts, never by a nonce.
$inline = "\nif (1 < 2) { boot(); }\n";
$csp = buildSharedHtmlCsp(
    "<script>$inline</script><script type=\"application/ld+json\">{\"a\":1}</script><script src=\"/a.js\"></script>"
);
$assert(!str_contains($csp, 'nonce-'), 'shared csp: no nonce');
$assert(
    str_contains($csp, "'sha256-" . base64_encode(hash('sha256', $inline, true)) . "'"),
    'shared csp: inline script allowed by hash'
);
$assert(substr_count($csp, "'sha256-") === 1, 'shared csp: only scripts that run');
$assert(str_contains($csp, "frame-ancestors 'self'"), 'shared csp: keeps the other directives');
$assert(
    substr_count(buildSharedHtmlCsp('<script>' . str_repeat('x<', 900000) . '</script>'), "'sha256-") === 1,
    'shared csp: a very long inline script is not missed'
);

$edge = static function (array $server, bool $shared = true): string {
    $_SERVER = array_merge($_SERVER, [
        'HTTP_ACCEPT' => 'text/html,*/*',
        'HTTP_ACCEPT_LANGUAGE' => 'en-US,en;q=0.9',
        'HTTP_COOKIE' => '',
        'HTTP_USER_AGENT' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Mobi',
        'REQUEST_METHOD' => 'GET',
        'REQUEST_URI' => '/'
    ], $server);

    return heyOgEdgeCacheControl($shared);
};
$savedServer = $_SERVER;
$assert(str_starts_with($edge([]), 'public'), 'edge: phone, English, guest home');

foreach ([
    'desktop' => ['HTTP_USER_AGENT' => 'Mozilla/5.0 (Macintosh)'],
    'tablet' => ['HTTP_USER_AGENT' => 'Mozilla/5.0 (iPad) Mobile Mobi'],
    'other language' => ['HTTP_ACCEPT_LANGUAGE' => 'tr-TR,tr;q=0.9,en;q=0.8'],
    'member cookie' => ['HTTP_COOKIE' => 'hey_session=1'],
    'markdown reader' => ['HTTP_ACCEPT' => 'text/markdown, text/html'],
    'query string' => ['REQUEST_URI' => '/?a=1'],
    'other page' => ['REQUEST_URI' => '/u/ada'],
    'post request' => ['REQUEST_METHOD' => 'POST']
] as $case => $server) {
    $assert($edge($server) === 'no-store', "edge: never stores ($case)");
}

$assert($edge([], false) === 'no-store', 'edge: never stores a private response');
$_SERVER = $savedServer;

// One picture leads the page, whatever hints the templates were captured with.
$pictures = '<img class="max-h-none cursor-pointer" loading="lazy" src="/1">'
    . '<img class="avatar" loading="eager" src="/a">'
    . '<img class="max-h-none cursor-pointer" fetchpriority="high" loading="eager" src="/2">';
$ordered = heySvPrioritizeRowImages($pictures, true);
$assert(substr_count($ordered, 'fetchpriority="high"') === 1, 'images: one high priority');
$assert(preg_match('#fetchpriority="high"[^>]*src="/1"#', $ordered) === 1, 'images: the first one leads');
$assert(preg_match('#loading="lazy"[^>]*src="/2"#', $ordered) === 1, 'images: later ones wait');
$assert(str_contains($ordered, '<img class="avatar" loading="eager" src="/a">'), 'images: avatars untouched');
$assert(
    !str_contains(heySvPrioritizeRowImages($pictures, false), 'fetchpriority="high"'),
    'images: a page with its own hero keeps it alone'
);

$assert(heySvServesStale('home') && !heySvServesStale('post'), 'stale: never a post');
$assert(heySvLayerFeedTime('<div></div><!--hey:feed:1766400000-->') === '1766400000', 'feed time read back');
$assert(heySvLayerFeedTime('<div></div>') === '', 'no feed time');

$evil = '"><script>alert(1)</script>';
$author = [
    'address' => '0x1111111111111111111111111111111111111111',
    'metadata' => ['name' => 'Ada ' . $evil, 'picture' => 'https://cdn.example/a.png'],
    'username' => ['localName' => 'ada', 'value' => 'lens/ada']
];
$post = static fn (string $slug, string $content, array $extra = []): array => array_replace_recursive([
    '__typename' => 'Post',
    'author' => $author,
    'id' => $slug,
    'metadata' => ['__typename' => 'TextOnlyMetadata', 'content' => $content],
    'slug' => $slug,
    'stats' => ['comments' => 0],
    'timestamp' => '2026-12-14T10:00:00Z'
], $extra);

$profile = heyServerViewProfile([
    'avatarUrl' => 'https://cdn.example/a.png',
    'bio' => "Line one\nLine two " . $evil,
    'coverUrl' => 'https://cdn.example/c.png',
    'followers' => 536,
    'following' => 783,
    'handle' => 'ada',
    'name' => 'Ada ' . $evil,
    'posts' => [
        $post('p1', "First post\nsecond line"),
        $post('p2', 'warned', ['metadata' => ['contentWarning' => 'NSFW']]),
        $post('p3', 'deleted', ['isDeleted' => true]),
        ['__typename' => 'Repost', 'repostOf' => $post('p4', 'Reposted text')]
    ],
    'siteUrl' => 'https://hey.xyz'
]);

$assert(str_contains($profile, '<h1>Ada '), 'the profile name is the heading');
$assert(!str_contains($profile, '<script'), 'profile text is escaped');
$assert(str_contains($profile, '<b>536</b> Followers'), 'counts are shown');
$assert(str_contains($profile, 'href="https://hey.xyz/posts/p1"'), 'posts link to their page');
$assert(!str_contains($profile, '/posts/p2"'), 'posts with a content warning stay out');
$assert(!str_contains($profile, '/posts/p3"'), 'deleted posts stay out');
$assert(str_contains($profile, '/posts/p4"'), 'reposts show the original post');
$assert(heyServerViewProfile(['name' => '']) === '', 'no name, no view');

$detail = heyServerViewPost([
    'comments' => [$post('c1', 'A reply')],
    'post' => $post('main', "Full text\n" . str_repeat('more ', 400)),
    'siteUrl' => 'https://hey.xyz'
]);
$assert(str_contains($detail, 'class="sv-big"'), 'the post is drawn');
$assert(substr_count($detail, 'more') >= 400, 'the post text is not cut');
$assert(str_contains($detail, '/posts/c1"'), 'comments are drawn');
$assert(heyServerViewPost(['post' => $post('x', 'gone', ['isDeleted' => true])]) === '', 'deleted posts are not drawn');

$shell = '<body><div id="_hey_boot" aria-hidden="true"><img src="/logo-boot.webp"></div>'
    . "\n    " . '<main class="isolate" id="_hey_"><div class="flex" id="_hey_root"></div></main></body>';
$page = heyServerViewAttach($shell, $profile);
$assert(str_contains($page, 'id="_hey_sv"'), 'the view is attached');
$assert(strpos($page, 'id="_hey_sv"') < strpos($page, 'id="_hey_root"'), 'the view comes before the React root');
$assert(str_contains($page, '#_hey_boot{display:none}'), 'the splash does not cover the view');
$assert(heySvStripLegacy($page) === $shell, 'without the view (members) the splash is back');
$assert(str_contains($page, '<main class="isolate" id="_hey_">'), 'main is kept');
$assert(heyServerViewAttach($shell, '') === $shell, 'nothing to draw leaves the page as is');

// The app's files wait behind the layer, and on a slow line behind its picture.
$sheet = '<link rel="stylesheet" crossorigin href="/assets/index-a.css" media="print" data-hey-defer-css>';
$entry = '<script type="module" crossorigin src="/assets/index-a.js"></script>';
$vendor = '<link rel="modulepreload" crossorigin href="/assets/react-a.js">';
[$document, $files] = heySvTakeAppScripts(
    "<head>$sheet<noscript><link rel=\"stylesheet\" href=\"/assets/index-a.css\"></noscript>$vendor$entry</head><body></body>"
);
$assert(
    $document === '<head><noscript><link rel="stylesheet" href="/assets/index-a.css"></noscript></head><body></body>',
    'app files: the head keeps only what works without scripts'
);
$assert($files === $sheet . $vendor . $entry, 'app files: taken in their order');
$queued = heySvQueueAppFiles($files);
$assert(str_starts_with($queued, '<template id="_hey_app_files">' . $files . '</template><script>'), 'app files: parked, then started');
$assert(!str_contains($queued, "\n  //"), 'app files: the starter ships without its comments');
$assert(heySvQueueAppFiles('') === '', 'app files: nothing to park');

$_SERVER['HTTP_USER_AGENT'] = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/159.0.0.0 Mobile Safari/537.36';
$layer = '<img fetchpriority="high" src="/logo-nav.png">'
    . '<img fetchpriority="high" srcset="https://cdn.example/780.webp 780w, https://cdn.example/1000.webp 1000w" src="https://cdn.example/1000.webp">';
$assert(
    heySvHeroPreload('<head></head>', $layer)
        === '<link rel="preload" as="image" fetchpriority="high" href="https://cdn.example/780.webp">',
    'hero preload: the phone candidate of the first picture, not the logo'
);
$assert(
    heySvHeroPreload('<head><link rel="preload" as="image" fetchpriority="high" href="/cover.webp"></head>', $layer) === '',
    'hero preload: not next to the page\'s own'
);

// A page that is ready lies above the splash; text for search engines never does.
$layerOf = static fn (array $view): string => heySvLayer(
    $view + ['html' => '<p>x</p>', 'locale' => 'en', 'slots' => new HeySvSlots(), 'template' => []]
);
$assert(str_contains($layerOf([]), '#_hey_{isolation:auto}'), 'layer: <main> does not keep it under the splash');
$assert(!str_contains($layerOf([]), 'data-sv-covered>'), 'layer: a real page is not covered');
$assert(str_contains($layerOf(['covered' => true]), ' data-sv-covered>'), 'layer: search engine text is marked');
$assert(!str_contains($layerOf(['covered' => true]), 'isolation:auto'), 'layer: search engine text stays under the splash');

// A community's own page does not say "Posted in" it.
$inGroup = $post('g1', 'Hello', ['feed' => ['group' => ['address' => '0xAB']]]);
$bare = $inGroup;
unset($bare['feed']['group']);
$drawn = ['rows' => [heySvShapeKey($bare) => '<article></article>']];
$assert(heySvWithoutGroupLine($inGroup, '0xab', $drawn, 'en', 'mobile') === $bare, 'community row: no "Posted in" line');
$assert(heySvWithoutGroupLine($inGroup, '0xcd', $drawn, 'en', 'mobile') === $inGroup, 'community row: another community is named');
$assert(heySvWithoutGroupLine($inGroup, '0xab', [], 'en', 'mobile') === $inGroup, 'community row: kept when nothing else was drawn');
$repost = ['__typename' => 'Repost', 'repostOf' => $inGroup];
$drawn = ['rows' => [heySvShapeKey(['repostOf' => $bare] + $repost) => '<article></article>']];
$assert(
    !isset(heySvWithoutGroupLine($repost, '0xab', $drawn, 'en', 'mobile')['repostOf']['feed']['group']),
    'community row: nor for a repost'
);

$community = heySvGroupMain('en', [
    'address' => '0x1',
    'metadata' => ['coverPicture' => 'https://cdn.example/a"b.png', 'description' => "One\n\n$evil", 'name' => "R&D $evil"]
], 1234);
$assert(!str_contains($community, '<script'), 'community header: text is escaped');
$assert(substr_count($community, 'R&amp;D ') === 2, 'community header: named once in the bar and once below, escaped once');
$assert(!str_contains($community, 'a"b.png'), 'community header: the cover address is escaped');
$assert(str_contains($community, '>1,234<'), 'community header: member count');
$assert(str_contains($community, '<!--hey:rows-->'), 'community header: the posts follow');

if ($failed > 0) {
    fwrite(STDERR, "serverView.test.php: {$failed} failed\n");
    exit(1);
}

echo "serverView.test.php: OK\n";
