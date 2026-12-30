<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$assert(!prefersMarkdownAccept(''), 'empty Accept stays on HTML');
$assert(!prefersMarkdownAccept('*/*'), 'star Accept stays on HTML');
$assert(
    !prefersMarkdownAccept('text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'),
    'browser Accept stays on HTML'
);
$assert(prefersMarkdownAccept('text/markdown'), 'explicit markdown wins');
$assert(prefersMarkdownAccept('text/markdown, text/html'), 'equal q prefers markdown');
$assert(
    !prefersMarkdownAccept('text/html, text/markdown;q=0.8'),
    'lower markdown q stays on HTML'
);
$assert(prefersMarkdownAccept('text/html;q=0.8, text/markdown'), 'higher markdown q wins');
$assert(!prefersMarkdownAccept('text/markdown;q=0'), 'q=0 markdown is ignored');

$previousRequestUri = $_SERVER['REQUEST_URI'] ?? null;
$_SERVER['REQUEST_URI'] = '/how-it-works.md';
$assert(isMarkdownPathRequest(), '.md request path is markdown');
$assert(
    prefersMarkdownResponse('text/html'),
    '.md URL serves markdown even when Accept prefers HTML'
);
if ($previousRequestUri === null) {
    unset($_SERVER['REQUEST_URI']);
} else {
    $_SERVER['REQUEST_URI'] = $previousRequestUri;
}

$assert(stripMarkdownExtensionFromPath('/how-it-works.md') === '/how-it-works', 'strips .md');
$assert(stripMarkdownExtensionFromPath('/how-it-works.html.md') === '/how-it-works', 'strips .html.md');
$assert(stripMarkdownExtensionFromPath('/index.md') === '/', 'index.md is home');
$assert(htmlPathToMarkdownPath('/') === '/index.md', 'home markdown is /index.md');
$assert(
    markdownAbsoluteUrlFromCanonical('https://hey.xyz/how-it-works') === 'https://hey.xyz/how-it-works.md',
    'canonical HTML maps to .md URL'
);

$assert(estimateTokenCount('') === 0, 'empty token count is 0');
$assert(estimateTokenCount('abcd') === 1, '4 chars is 1 token');
$assert(estimateTokenCount(str_repeat('a', 8)) === 2, '8 chars is 2 tokens');

$html = buildOgHtml(
    'https://hey.xyz/how-it-works',
    'How Hey works • Hey',
    'Learn how Hey works with Lens, your wallet, on-chain posts, and social payment fees.',
    'https://static.hey.xyz/images/og/cover.png',
    'website',
    [
        '@context' => 'https://schema.org',
        '@type' => 'WebPage',
        'name' => 'How Hey works',
        'url' => 'https://hey.xyz/how-it-works'
    ],
    false,
    [],
    null,
    null,
    null,
    null,
    null,
    wrapHeyPrerenderArticle(
        '<h1>How Hey works</h1>'
        . '<p>Hey is a client for the Lens social graph.</p>'
        . '<ul><li><a href="https://hey.xyz/">Home</a></li></ul>',
        'hey-pr--simple'
    )
);

$markdown = buildAgentMarkdownFromOgHtml($html);

$assert(str_starts_with($markdown, "---\n"), 'markdown starts with YAML frontmatter');
$assert(str_contains($markdown, 'title: "How Hey works • Hey"'), 'frontmatter includes title');
$assert(str_contains($markdown, 'description: "Learn how Hey works'), 'frontmatter includes description');
$assert(str_contains($markdown, 'url: "https://hey.xyz/how-it-works"'), 'frontmatter includes canonical URL');
$assert(str_contains($markdown, 'image: "https://static.hey.xyz/images/og/cover.png"'), 'frontmatter includes image');
$assert(str_contains($html, 'rel="describedby"'), 'HTML points agents at llms.txt');
$assert(str_contains($html, '/llms.txt'), 'describedby href is llms.txt');
$assert(str_contains($html, 'how-it-works.md'), 'HTML advertises a .md alternate');

$committedHowItWorks = dirname(__DIR__) . '/how-it-works.md';
$assert(is_file($committedHowItWorks), 'public/how-it-works.md is a real file');
$assert(
    str_contains((string) file_get_contents($committedHowItWorks), '# How Hey works'),
    'public/how-it-works.md contains the page heading'
);
$assert(str_contains($markdown, '# How Hey works'), 'body includes the page heading');
$assert(str_contains($markdown, 'Hey is a client for the Lens social graph.'), 'body includes prerender text');
$assert(str_contains($markdown, '[Home](https://hey.xyz/)'), 'body keeps links');
$assert(str_contains($markdown, '```json'), 'JSON-LD is preserved');
$assert(str_contains($markdown, '"@type":"WebPage"') || str_contains($markdown, '"@type": "WebPage"'), 'JSON-LD type is kept');
$assert(!str_contains($markdown, 'data-hey-prerender'), 'hidden prerender wrapper is stripped');
$assert(!str_contains($markdown, '<script'), 'scripts are stripped');
$assert(!str_contains($markdown, 'id="_hey_"'), 'SPA mount is stripped');

$imageMarkdown = htmlFragmentToMarkdown(
    '<figure data-hey-content-image><img src="https://static.hey.xyz/images/og/cover.png" alt="Cover"><figcaption>Photo by Ada</figcaption></figure>'
);
$assert(str_contains($imageMarkdown, '![Cover](https://static.hey.xyz/images/og/cover.png)'), 'images become markdown');
$assert(str_contains($imageMarkdown, 'Photo by Ada'), 'figcaption stays');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

echo "ok\n";
exit(0);
