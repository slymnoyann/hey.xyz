<?php

declare(strict_types=1);

/**
 * Content negotiation for agents: Accept: text/markdown → clean markdown.
 * HTML stays the default for browsers. Matches Cloudflare Markdown for Agents
 * layout (YAML frontmatter, body, JSON-LD fence) so caches can vary on Accept.
 *
 * @see https://isitagentready.com/.well-known/agent-skills/markdown-negotiation/SKILL.md
 * @see https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/
 */

function acceptHeaderQuality(string $header, string $type): ?float
{
    $best = null;

    foreach (explode(',', $header) as $part) {
        $part = trim($part);
        if ($part === '') {
            continue;
        }

        $pieces = array_map('trim', explode(';', $part));
        $media = strtolower((string) ($pieces[0] ?? ''));
        if ($media !== $type) {
            continue;
        }

        $quality = 1.0;
        foreach (array_slice($pieces, 1) as $param) {
            if (preg_match('/^q=([0-9]*\.?[0-9]+)$/i', $param, $matches) !== 1) {
                continue;
            }

            $quality = (float) $matches[1];
            if ($quality < 0) {
                $quality = 0.0;
            }
            if ($quality > 1) {
                $quality = 1.0;
            }
        }

        if ($best === null || $quality > $best) {
            $best = $quality;
        }
    }

    return $best;
}

/**
 * Agents send Accept: text/markdown. Browsers send text/html and stay on HTML.
 * Wildcard Accept values do not count as an explicit markdown request.
 */
function prefersMarkdownAccept(?string $header = null): bool
{
    $raw = $header ?? (string) ($_SERVER['HTTP_ACCEPT'] ?? '');
    if ($raw === '') {
        return false;
    }

    $markdownQuality = acceptHeaderQuality($raw, 'text/markdown');
    if ($markdownQuality === null || $markdownQuality <= 0) {
        return false;
    }

    $htmlQuality = acceptHeaderQuality($raw, 'text/html');
    if ($htmlQuality === null) {
        return true;
    }

    return $markdownQuality >= $htmlQuality;
}

function resolveRequestPathFromServer(): string
{
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

    if (!is_string($path) || $path === '') {
        return '/';
    }

    if ($path !== '/' && str_ends_with($path, '/')) {
        $path = rtrim($path, '/') ?: '/';
    }

    return str_starts_with($path, '/') ? $path : '/' . $path;
}

function stripMarkdownExtensionFromPath(string $path): string
{
    if ($path === '/' || $path === '') {
        return '/';
    }

    if (preg_match('#/(index\.html\.md|index\.md)$#i', $path) === 1) {
        $parent = preg_replace('#/(index\.html\.md|index\.md)$#i', '', $path) ?? '';

        return $parent === '' ? '/' : $parent;
    }

    if (preg_match('#\.html\.md$#i', $path) === 1) {
        $stripped = preg_replace('#\.html\.md$#i', '', $path) ?? $path;

        return $stripped === '' ? '/' : $stripped;
    }

    if (preg_match('#\.md$#i', $path) === 1) {
        $stripped = preg_replace('#\.md$#i', '', $path) ?? $path;

        return $stripped === '' ? '/' : $stripped;
    }

    return $path;
}

function htmlPathToMarkdownPath(string $htmlPath): string
{
    $path = stripMarkdownExtensionFromPath($htmlPath);

    return $path === '/' ? '/index.md' : $path . '.md';
}

function markdownAbsoluteUrlFromCanonical(string $canonicalUrl): string
{
    $parts = parse_url($canonicalUrl);
    $scheme = is_string($parts['scheme'] ?? null) && $parts['scheme'] !== ''
        ? $parts['scheme']
        : 'https';
    $host = is_string($parts['host'] ?? null) && $parts['host'] !== ''
        ? $parts['host']
        : 'hey.xyz';
    $origin = $scheme . '://' . $host;
    $port = $parts['port'] ?? null;
    if (is_int($port)) {
        $origin .= ':' . $port;
    }

    $path = $parts['path'] ?? '/';
    if (!is_string($path) || $path === '') {
        $path = '/';
    }

    return $origin . htmlPathToMarkdownPath($path);
}

function isMarkdownPathRequest(): bool
{
    return str_ends_with(strtolower(resolveRequestPathFromServer()), '.md');
}

function prefersMarkdownResponse(?string $acceptHeader = null): bool
{
    return prefersMarkdownAccept($acceptHeader) || isMarkdownPathRequest();
}

function sendLlmsDiscoveryLinkHeader(bool $includeMarkdownAlternate): void
{
    if (PHP_SAPI === 'cli') {
        return;
    }

    $htmlPath = stripMarkdownExtensionFromPath(resolveRequestPathFromServer());
    $parts = [];

    if ($includeMarkdownAlternate) {
        $parts[] = '<' . htmlPathToMarkdownPath($htmlPath)
            . '>; rel="alternate"; type="text/markdown"';
    }

    $parts[] = '</llms.txt>; rel="describedby"';
    header('Link: ' . implode(', ', $parts));
}

function estimateTokenCount(string $text): int
{
    if ($text === '') {
        return 0;
    }

    return max(1, (int) ceil(strlen($text) / 4));
}

function yamlFrontmatterScalar(string $value): string
{
    $normalized = trim(
        preg_replace('/\s+/u', ' ', str_replace(["\r\n", "\r"], "\n", $value)) ?? $value
    );

    return '"' . str_replace(['\\', '"'], ['\\\\', '\\"'], $normalized) . '"';
}

function extractHtmlMetaContent(string $html, string $attribute, string $key): string
{
    $pattern = '/<meta\s+[^>]*'
        . preg_quote($attribute, '/')
        . '=["\']'
        . preg_quote($key, '/')
        . '["\'][^>]*>/i';

    if (preg_match($pattern, $html, $tagMatch) !== 1) {
        return '';
    }

    if (preg_match('/\bcontent=["\']([^"\']*)["\']/i', $tagMatch[0], $contentMatch) !== 1) {
        return '';
    }

    return decodeHtmlEntitiesForPlainText($contentMatch[1]);
}

function extractHtmlTitle(string $html): string
{
    if (preg_match('/<title>(.*?)<\/title>/is', $html, $matches) === 1) {
        return trim(decodeHtmlEntitiesForPlainText(html_entity_decode(
            strip_tags($matches[1]),
            ENT_QUOTES | ENT_HTML5,
            'UTF-8'
        )));
    }

    return extractHtmlMetaContent($html, 'property', 'og:title');
}

/**
 * @return list<string>
 */
function extractJsonLdDocuments(string $html): array
{
    if (preg_match_all(
        '/<script\b[^>]*type=["\']application\/ld\+json["\'][^>]*>(.*?)<\/script>/is',
        $html,
        $matches
    ) < 1) {
        return [];
    }

    $documents = [];
    foreach ($matches[1] as $raw) {
        $decoded = json_decode(trim(html_entity_decode((string) $raw, ENT_QUOTES | ENT_HTML5, 'UTF-8')), true);
        if (!is_array($decoded)) {
            continue;
        }

        try {
            $documents[] = json_encode(
                $decoded,
                JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
            );
        } catch (Throwable) {
            continue;
        }
    }

    return $documents;
}

function loadOgHtmlDocument(string $html): ?DOMDocument
{
    if (!class_exists('DOMDocument')) {
        // ext-dom is a host prerequisite; without this guard every markdown
        // response would fatal instead of falling back to the HTML document.
        return null;
    }

    $document = new DOMDocument('1.0', 'UTF-8');
    $previous = libxml_use_internal_errors(true);
    $loaded = $document->loadHTML(
        '<?xml encoding="UTF-8">' . $html,
        LIBXML_NOERROR | LIBXML_NOWARNING
    );
    libxml_clear_errors();
    libxml_use_internal_errors($previous);

    return $loaded ? $document : null;
}

function collectXPathHtml(DOMXPath $xpath, string $query): string
{
    $nodes = $xpath->query($query);
    if (!$nodes instanceof DOMNodeList || $nodes->length === 0) {
        return '';
    }

    $chunks = [];
    foreach ($nodes as $node) {
        if (!$node instanceof DOMElement) {
            continue;
        }

        $chunks[] = $node->ownerDocument?->saveHTML($node) ?: '';
    }

    return implode("\n", array_filter($chunks, static fn (string $chunk): bool => $chunk !== ''));
}

function extractAgentContentHtml(string $html): string
{
    $document = loadOgHtmlDocument($html);
    if ($document instanceof DOMDocument) {
        $xpath = new DOMXPath($document);
        $parts = [];

        $prerender = collectXPathHtml(
            $xpath,
            '//*[@data-hey-prerender]//*[contains(concat(" ", normalize-space(@class), " "), " hey-pr-sr ")]'
        );
        if ($prerender === '') {
            $prerender = collectXPathHtml($xpath, '//*[@data-hey-prerender]');
        }
        if ($prerender !== '') {
            $parts[] = $prerender;
        }

        $contentImage = collectXPathHtml($xpath, '//*[@data-hey-content-image]');
        if ($contentImage !== '') {
            $parts[] = $contentImage;
        }

        $coverImage = collectXPathHtml($xpath, '//*[@data-hey-cover-image]');
        if ($coverImage !== '') {
            $parts[] = $coverImage;
        }

        $watchVideo = collectXPathHtml($xpath, '//*[@data-hey-watch-video]');
        if ($watchVideo !== '') {
            $parts[] = $watchVideo;
        }

        if ($parts !== []) {
            return implode("\n", $parts);
        }

        $main = collectXPathHtml($xpath, '//main[@id="_hey_"]');
        if ($main !== '') {
            return $main;
        }
    }

    if (preg_match('/<article\b[^>]*data-hey-prerender\b[^>]*>(.*?)<\/article>/is', $html, $matches) === 1) {
        return $matches[1];
    }

    if (preg_match('/<main\b[^>]*id=["\']_hey_["\'][^>]*>(.*?)<\/main>/is', $html, $matches) === 1) {
        return $matches[1];
    }

    return '';
}

function markdownInlineText(string $text): string
{
    $text = str_replace("\xc2\xa0", ' ', $text);
    $text = preg_replace('/[ \t]+/u', ' ', $text) ?? $text;

    return $text;
}

function markdownEscapeLinkText(string $text): string
{
    return str_replace(['[', ']'], ['\\[', '\\]'], trim($text));
}

function domChildrenToMarkdown(DOMNode $node): string
{
    $out = '';
    foreach ($node->childNodes as $child) {
        $out .= domNodeToMarkdown($child);
    }

    return $out;
}

function domNodeToMarkdown(DOMNode $node): string
{
    if ($node instanceof DOMText) {
        return markdownInlineText($node->textContent);
    }

    if (!$node instanceof DOMElement) {
        return '';
    }

    $tag = strtolower($node->tagName);
    if (in_array($tag, ['script', 'style', 'noscript', 'template'], true)) {
        return '';
    }

    if ($tag === 'br') {
        return "\n";
    }

    if ($tag === 'img') {
        $src = trim((string) $node->getAttribute('src'));
        if ($src === '' || preg_match('#^https?://#i', $src) !== 1) {
            return '';
        }

        $alt = markdownEscapeLinkText((string) $node->getAttribute('alt'));

        return '![' . $alt . '](' . $src . ')';
    }

    if ($tag === 'video') {
        $src = trim((string) $node->getAttribute('src'));
        if ($src === '' || preg_match('#^https?://#i', $src) !== 1) {
            return domChildrenToMarkdown($node);
        }

        return '[Video](' . $src . ')';
    }

    $children = domChildrenToMarkdown($node);

    if ($tag === 'a') {
        $href = trim((string) $node->getAttribute('href'));
        $label = markdownEscapeLinkText($children);
        if ($href === '' || preg_match('#^https?://#i', $href) !== 1) {
            return $children;
        }
        if ($label === '') {
            $label = $href;
        }

        return '[' . $label . '](' . $href . ')';
    }

    $trimmed = trim($children);

    return match ($tag) {
        'h1' => "\n\n# " . $trimmed . "\n\n",
        'h2' => "\n\n## " . $trimmed . "\n\n",
        'h3' => "\n\n### " . $trimmed . "\n\n",
        'h4' => "\n\n#### " . $trimmed . "\n\n",
        'h5' => "\n\n##### " . $trimmed . "\n\n",
        'h6' => "\n\n###### " . $trimmed . "\n\n",
        'li' => ($node->parentNode instanceof DOMElement
            && strtolower($node->parentNode->tagName) === 'ol'
            ? '1. '
            : '- ') . $trimmed . "\n",
        'ul', 'ol' => "\n\n" . trim($children) . "\n\n",
        'p', 'div', 'section', 'article', 'figure', 'figcaption', 'main', 'nav',
        'header', 'footer', 'blockquote' => "\n\n" . $trimmed . "\n\n",
        'strong', 'b' => '**' . $trimmed . '**',
        'em', 'i' => '*' . $trimmed . '*',
        'time' => $trimmed,
        default => $children
    };
}

function collapseMarkdownBlocks(string $markdown): string
{
    $markdown = str_replace("\r\n", "\n", $markdown);
    $markdown = preg_replace("/[ \t]+\n/", "\n", $markdown) ?? $markdown;
    $markdown = preg_replace("/\n{3,}/", "\n\n", $markdown) ?? $markdown;

    return trim($markdown);
}

function htmlFragmentToMarkdown(string $html): string
{
    $html = trim($html);
    if ($html === '') {
        return '';
    }

    $document = loadOgHtmlDocument(
        '<div id="hey-md-root">' . $html . '</div>'
    );
    if (!$document instanceof DOMDocument) {
        return collapseMarkdownBlocks(
            decodeHtmlEntitiesForPlainText(strip_tags($html))
        );
    }

    $root = $document->getElementById('hey-md-root');
    if (!$root instanceof DOMElement) {
        return '';
    }

    return collapseMarkdownBlocks(domNodeToMarkdown($root));
}

function buildAgentMarkdownFromOgHtml(string $html): string
{
    $title = extractHtmlTitle($html);
    $description = extractHtmlMetaContent($html, 'name', 'description');
    if ($description === '') {
        $description = extractHtmlMetaContent($html, 'property', 'og:description');
    }
    $image = extractHtmlMetaContent($html, 'property', 'og:image');
    $url = extractHtmlMetaContent($html, 'property', 'og:url');

    $frontmatter = [];
    if ($title !== '') {
        $frontmatter[] = 'title: ' . yamlFrontmatterScalar($title);
    }
    if ($description !== '') {
        $frontmatter[] = 'description: ' . yamlFrontmatterScalar($description);
    }
    if ($url !== '') {
        $frontmatter[] = 'url: ' . yamlFrontmatterScalar($url);
    }
    if ($image !== '') {
        $frontmatter[] = 'image: ' . yamlFrontmatterScalar($image);
    }

    $sections = [];
    if ($frontmatter !== []) {
        $sections[] = "---\n" . implode("\n", $frontmatter) . "\n---";
    }

    $body = htmlFragmentToMarkdown(extractAgentContentHtml($html));
    if ($body !== '') {
        $sections[] = $body;
    } elseif ($description !== '') {
        $sections[] = $description;
    }

    $jsonLd = extractJsonLdDocuments($html);
    if ($jsonLd !== []) {
        $sections[] = "```json\n" . implode("\n", $jsonLd) . "\n```";
    }

    return implode("\n\n", $sections) . "\n";
}

function sendMarkdownCacheHeaders(
    int $status,
    bool $isErrorCard,
    ?string $cacheControl,
    bool $noIndex = false
): void {
    if ($noIndex) {
        header('X-Robots-Tag: noindex, nofollow');
    }

    if (!$isErrorCard && $status === 200) {
        header(
            'Cache-Control: '
            . (
                $cacheControl
                ?? 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
            )
        );

        return;
    }

    header('Cache-Control: no-cache, must-revalidate');
}

function sendMarkdownResponse(
    string $markdown,
    int $status = 200,
    bool $isErrorCard = false,
    ?string $cacheControl = null,
    string $ssrFlag = '1',
    int $originalTokenCount = 0,
    bool $noIndex = false
): void {
    http_response_code($status);
    header('Content-Type: text/markdown; charset=utf-8');
    header('Vary: Accept');
    sendLlmsDiscoveryLinkHeader(false);
    header('X-Hey-SSR: ' . $ssrFlag);
    header('X-Hey-Markdown: 1');
    header('x-markdown-tokens: ' . (string) estimateTokenCount($markdown));
    if ($originalTokenCount > 0) {
        header('x-original-tokens: ' . (string) $originalTokenCount);
    }
    sendMarkdownCacheHeaders($status, $isErrorCard, $cacheControl, $noIndex);
    echo $markdown;
    exit;
}
