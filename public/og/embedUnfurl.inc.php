<?php

declare(strict_types=1);

use Embed\Embed;
use Embed\Http\BlockedRequestException;
use Embed\Http\Crawler;
use Nyholm\Psr7\Response;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\UriInterface;

require_once __DIR__ . '/heyBot.inc.php';

const EMBED_UNFURL_BUDGET_SECONDS = 4;
const EMBED_UNFURL_PAGE_TIMEOUT_SECONDS = 3;

/** The page was not read. The message is heyBotGet()'s `error`. */
final class HeyEmbedPageMissed extends RuntimeException
{
}

/**
 * Embed reads through HeyBot. The first request is the page. Later requests
 * are oEmbed, adapter APIs, or a meta-refresh, and a card can do without them.
 */
final class HeyEmbedCrawler extends Crawler
{
    /** @var array{body:string, url:string}|null */
    private ?array $page = null;
    private float $deadline;
    private int $sent = 0;
    private bool $syntheticBlock = false;

    public function __construct(float $deadline)
    {
        parent::__construct();
        $this->deadline = $deadline;
    }

    public function syntheticBlock(): bool
    {
        return $this->syntheticBlock;
    }

    /**
     * The Open Graph tags of the page itself, for when Embed gives up on what
     * it asked for next. The page is not opened again for them.
     *
     * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
     */
    public function pageMeta(): ?array
    {
        return $this->page === null ? null : embedUnfurlMetaFromHtml($this->page['body'], $this->page['url']);
    }

    public function sendRequest(RequestInterface $request): ResponseInterface
    {
        $isFirst = $this->sent === 0;
        $this->sent++;
        $timeout = embedUnfurlTimeoutSeconds($isFirst, $this->deadline - microtime(true));

        if ($timeout === null) {
            return $this->skip($request);
        }

        $answer = heyBotGet((string) $request->getUri(), $timeout, '*/*', '/text|html|json/');

        if ($answer['error'] === '') {
            $this->page ??= $answer;

            return new Response(
                $answer['status'],
                ['Content-Location' => $answer['url']]
                    + ($answer['type'] === '' ? [] : ['Content-Type' => $answer['type']]),
                $answer['body']
            );
        }

        if ($isFirst) {
            throw new HeyEmbedPageMissed($answer['error']);
        }

        return $this->skip($request);
    }

    /**
     * @return ResponseInterface[]
     */
    public function sendRequests(RequestInterface ...$requests): array
    {
        return array_map($this->sendRequest(...), $requests);
    }

    private function skip(RequestInterface $request): ResponseInterface
    {
        if (embedUnfurlRequestIsApi($request)) {
            return new Response(200, ['Content-Type' => 'application/json']);
        }

        $this->syntheticBlock = true;

        throw new BlockedRequestException(
            'The redirect target is not allowed.',
            $request,
            'redirect'
        );
    }
}

function embedUnfurlTimeoutSeconds(bool $isFirstRequest, float $remainingSeconds): ?int
{
    if ($isFirstRequest) {
        return EMBED_UNFURL_PAGE_TIMEOUT_SECONDS;
    }

    $timeout = (int) floor($remainingSeconds);

    if ($timeout < 1) {
        return null;
    }

    return $timeout;
}

function embedUnfurlRequestIsApi(RequestInterface $request): bool
{
    $path = strtolower($request->getUri()->getPath());
    $uri = strtolower((string) $request->getUri());

    return str_contains($uri, 'oembed')
        || str_contains($path, 'api.php')
        || str_contains($path, '/api/');
}

function embedUnfurlCleanTitle(?string $title): ?string
{
    $title = unfurlDecodeText($title);

    if ($title === null) {
        return null;
    }

    $previous = null;

    while ($previous !== $title) {
        $previous = $title;
        $stripped = preg_replace('/(?:\s·|\s\||\s-)\s*$/u', '', $title);
        $title = trim(is_string($stripped) ? $stripped : $title);
    }

    if ($title === '') {
        return null;
    }

    return unfurlClipText($title, 160);
}

function embedUnfurlIsPdf(string $url, string $contentType): bool
{
    if (str_contains(strtolower($contentType), 'application/pdf')) {
        return true;
    }

    $path = strtolower((string) (parse_url($url, PHP_URL_PATH) ?? ''));

    return str_ends_with($path, '.pdf');
}

function embedUnfurlPdfName(string $url): string
{
    $base = basename((string) (parse_url($url, PHP_URL_PATH) ?? ''));

    if ($base === '' || $base === '.' || $base === '/') {
        return 'document.pdf';
    }

    return $base;
}

function embedUnfurlHostLabel(string $url): string
{
    $host = strtolower((string) (parse_url($url, PHP_URL_HOST) ?? ''));

    if (str_starts_with($host, 'www.')) {
        return substr($host, 4);
    }

    return $host;
}

function embedUnfurlTitleIsShell(?string $title): bool
{
    if ($title === null || $title === '') {
        return false;
    }

    $haystack = mb_strtolower($title);

    foreach (UNFURL_SHELL_TITLES as $shell) {
        if ($haystack === mb_strtolower($shell)) {
            return true;
        }
    }

    return false;
}

function embedUnfurlIsYoutube(string $pageUrl, ?string $provider): bool
{
    if (is_string($provider) && strcasecmp($provider, 'YouTube') === 0) {
        return true;
    }

    $host = strtolower((string) (parse_url($pageUrl, PHP_URL_HOST) ?? ''));

    return $host === 'youtu.be'
        || $host === 'youtube.com'
        || str_ends_with($host, '.youtube.com')
        || str_ends_with($host, '.youtu.be')
        || $host === 'youtube-nocookie.com'
        || str_ends_with($host, '.youtube-nocookie.com');
}

function embedUnfurlDescriptionIsGeneric(?string $description, ?string $provider, string $pageUrl): bool
{
    if ($description === null || $description === '' || !embedUnfurlIsYoutube($pageUrl, $provider)) {
        return false;
    }

    $haystack = mb_strtolower($description);

    foreach (UNFURL_YOUTUBE_GENERIC_DESCRIPTIONS as $prefix) {
        if (str_starts_with($haystack, $prefix)) {
            return true;
        }
    }

    return false;
}

function embedUnfurlTitleIsChallenge(?string $title): bool
{
    if ($title === null || $title === '') {
        return false;
    }

    $haystack = mb_strtolower($title);
    $whole = rtrim(trim(mb_strtolower($title)), " \t\n\r.!?:|-…");

    if (in_array($whole, UNFURL_CHALLENGE_EXACT_TITLES, true)) {
        return true;
    }

    foreach (UNFURL_CHALLENGE_SIGNATURES as $signature) {
        if (str_contains($haystack, $signature)) {
            return true;
        }
    }

    return false;
}

/**
 * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
 */
function embedUnfurlPayloadFromParts(
    ?string $title,
    ?string $description,
    ?string $provider,
    ?string $image,
    string $pageUrl,
    bool $isPdf
): ?array {
    $title = embedUnfurlCleanTitle($title);
    $provider = unfurlDecodeText($provider);
    $description = unfurlClipText(unfurlDecodeText($description), 160);

    if (embedUnfurlDescriptionIsGeneric($description, $provider, $pageUrl)) {
        $description = null;
    }

    if (embedUnfurlTitleIsShell($title)) {
        return null;
    }

    $thumbnail = unfurlAbsoluteHttpUrl($image, $pageUrl);

    if ($isPdf && $title === null) {
        $title = embedUnfurlPdfName($pageUrl);
    }

    if ($isPdf) {
        $provider = embedUnfurlHostLabel($pageUrl);
    }

    if ($title === null && $thumbnail === null) {
        return null;
    }

    return [
        'description' => $description,
        'provider_name' => $provider,
        'thumbnail_url' => $thumbnail,
        'title' => $title
    ];
}

/**
 * @return array{kind:string, payload:?array, reason:string, detail:string}
 */
function embedUnfurlFetch(string $url): array
{
    // robots.txt first and by itself, so its wait is not taken from the page's.
    heyBotRobots(heyBotOrigin(heyBotAddress($url)), heyBotSend(...));
    $crawler = new HeyEmbedCrawler(microtime(true) + EMBED_UNFURL_BUDGET_SECONDS);
    embedUnfurlRememberCrawler($crawler);

    try {
        $info = (new Embed($crawler))->get($url);
        $finalUrl = $info->url instanceof UriInterface ? (string) $info->url : $url;
        $contentType = $info->getResponse()->getHeaderLine('content-type');
        $image = $info->image;
        $imageUrl = $image instanceof UriInterface ? (string) $image : null;
        $description = $info->description;

        if (!is_string($description) || trim($description) === '') {
            $author = $info->authorName;
            $description = is_string($author) ? $author : null;
        }

        $payload = embedUnfurlPayloadFromParts(
            is_string($info->title) ? $info->title : null,
            is_string($description) ? $description : null,
            is_string($info->providerName) ? $info->providerName : null,
            $imageUrl,
            $finalUrl !== '' ? $finalUrl : $url,
            embedUnfurlIsPdf($finalUrl !== '' ? $finalUrl : $url, $contentType)
        );

        // An error page has a title too: "429 Too Many Requests" was a card. A
        // few sites answer 403 with the real page's tags; a picture tells them.
        $status = $info->getResponse()->getStatusCode();
        $isError = $status >= 400 && ($payload['thumbnail_url'] ?? null) === null;

        if (
            embedUnfurlTitleIsChallenge($payload['title'] ?? null)
            || ($isError && $status !== 404 && $status !== 410)
        ) {
            return embedUnfurlWalled($url, (string) ($payload['title'] ?? "http $status"));
        }

        if ($payload === null || $isError) {
            $recovered = $isError ? null : $crawler->pageMeta() ?? unfurlFromChannels($url);

            if ($recovered !== null) {
                return [
                    'detail' => '',
                    'kind' => 'ok',
                    'payload' => $recovered,
                    'reason' => 'ok'
                ];
            }

            return [
                'detail' => '',
                'kind' => 'missing',
                'payload' => null,
                'reason' => 'no-metadata'
            ];
        }

        return [
            'detail' => '',
            'kind' => 'ok',
            'payload' => $payload,
            'reason' => 'ok'
        ];
    } catch (HeyEmbedPageMissed $miss) {
        $error = $miss->getMessage();
        $recovered = $error === 'timeout' ? embedUnfurlReadPageMeta($url) : null;
        $kind = match ($error) {
            'address' => 'invalid',
            'later' => 'wait',
            'redirects' => 'timeout',
            'robots' => 'missing',
            default => $error
        };

        return [
            'detail' => $recovered === null ? $error : '',
            'kind' => $recovered === null ? $kind : 'ok',
            'payload' => $recovered,
            'reason' => $recovered === null ? $kind : 'ok'
        ];
    } catch (BlockedRequestException $error) {
        if ($crawler->syntheticBlock()) {
            $recovered = $crawler->pageMeta();

            if ($recovered !== null) {
                return [
                    'detail' => '',
                    'kind' => 'ok',
                    'payload' => $recovered,
                    'reason' => 'ok'
                ];
            }

            return [
                'detail' => 'skipped',
                'kind' => 'timeout',
                'payload' => null,
                'reason' => 'timeout'
            ];
        }

        return [
            'detail' => $error->getReason(),
            'kind' => 'invalid',
            'payload' => null,
            'reason' => 'invalid'
        ];
    } catch (Throwable $error) {
        return [
            'detail' => unfurlRedactDetail($error->getMessage()),
            'kind' => 'upstream',
            'payload' => null,
            'reason' => 'upstream'
        ];
    }
}

/**
 * A challenge title is not a preview. The site's feed or oEmbed endpoint may
 * hold what the page would have said; past those, the site has said no.
 *
 * @return array{kind:string, payload:?array, reason:string, detail:string}
 */
function embedUnfurlWalled(string $url, string $detail): array
{
    $published = unfurlFromChannels($url);

    if ($published !== null) {
        return [
            'detail' => '',
            'kind' => 'ok',
            'payload' => $published,
            'reason' => 'ok'
        ];
    }

    return [
        'detail' => $detail,
        'kind' => 'wall',
        'payload' => null,
        'reason' => 'blocked'
    ];
}

/**
 * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
 */
function embedUnfurlMetaFromHtml(string $html, string $pageUrl): ?array
{
    if (trim($html) === '') {
        return null;
    }

    $previous = libxml_use_internal_errors(true);
    $dom = new DOMDocument();
    $loaded = $dom->loadHTML(
        '<?xml encoding="UTF-8">' . $html,
        LIBXML_NOWARNING | LIBXML_NOERROR
    );
    libxml_clear_errors();
    libxml_use_internal_errors($previous);

    if ($loaded !== true) {
        return null;
    }

    $title = null;
    $description = null;
    $provider = null;
    $image = null;
    $documentTitle = null;
    $titles = $dom->getElementsByTagName('title');

    if ($titles->length > 0) {
        foreach ($titles as $titleNode) {
            $candidate = trim((string) $titleNode->textContent);

            if ($candidate !== '') {
                $documentTitle = $candidate;
                break;
            }
        }
    }

    if (($documentTitle === null || $documentTitle === '') && preg_match('/<title[^>]*>(.*?)<\/title>/is', $html, $titleMatch) === 1) {
        $decoded = html_entity_decode($titleMatch[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $documentTitle = trim($decoded);
    }

    foreach ($dom->getElementsByTagName('meta') as $meta) {
        if (!$meta instanceof DOMElement) {
            continue;
        }

        $content = trim($meta->getAttribute('content'));

        if ($content === '') {
            continue;
        }

        $property = strtolower($meta->getAttribute('property'));
        $name = strtolower($meta->getAttribute('name'));
        $key = $property !== '' ? $property : $name;

        if ($title === null && ($key === 'og:title' || $key === 'twitter:title')) {
            $title = $content;
        }

        if (
            $description === null
            && ($key === 'og:description' || $key === 'twitter:description' || $key === 'description')
        ) {
            $description = $content;
        }

        if ($provider === null && $key === 'og:site_name') {
            $provider = $content;
        }

        if ($image === null && ($key === 'og:image' || $key === 'og:image:url' || $key === 'twitter:image')) {
            $image = $content;
        }
    }

    if ($title === null || $title === '') {
        $title = $documentTitle !== '' ? $documentTitle : null;
    }

    if (embedUnfurlTitleIsChallenge($title)) {
        return null;
    }

    return embedUnfurlPayloadFromParts(
        $title,
        $description,
        $provider,
        $image,
        $pageUrl,
        false
    );
}

/**
 * A page that was too slow for the first try, given twice the time.
 *
 * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
 */
function embedUnfurlReadPageMeta(string $url): ?array
{
    $page = heyBotRead($url, 6);

    return $page === null ? null : embedUnfurlMetaFromHtml($page['body'], $page['url']);
}

function embedUnfurlActiveCrawler(?HeyEmbedCrawler $crawler = null, bool $set = false): ?HeyEmbedCrawler
{
    static $current = null;

    if ($set) {
        $current = $crawler;
    }

    return $current;
}

function embedUnfurlRememberCrawler(HeyEmbedCrawler $crawler): void
{
    embedUnfurlActiveCrawler($crawler, true);
}

function embedUnfurlSyntheticBlock(): bool
{
    $crawler = embedUnfurlActiveCrawler();

    return $crawler instanceof HeyEmbedCrawler && $crawler->syntheticBlock();
}
