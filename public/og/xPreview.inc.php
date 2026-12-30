<?php

declare(strict_types=1);

/**
 * X post previews via the public oEmbed API. Called from the unfurl server so
 * the reader's IP never reaches publish.x.com.
 *
 * oEmbed returns no image. The card uses an X mark in place of a thumbnail.
 */

const X_PREVIEW_SUCCESS_TTL_SECONDS = 86400;
const X_PREVIEW_NEGATIVE_TTL_SECONDS = 3600;
const X_PREVIEW_TIMEOUT_SECONDS = 4;

/** @var list<string> */
const X_PREVIEW_HOSTS = [
    'fixupx.com',
    'fixvx.com',
    'fxtwitter.com',
    'mobile.twitter.com',
    'mobile.x.com',
    'twitter.com',
    'vxtwitter.com',
    'www.twitter.com',
    'www.x.com',
    'x.com'
];

/**
 * @return array{canonical:string, handle:?string, id:string}|null
 */
function parseXStatusUrl(string $input): ?array
{
    $parts = parse_url(trim($input));
    if (!is_array($parts)) {
        return null;
    }

    $host = strtolower((string) ($parts['host'] ?? ''));
    if (!in_array($host, X_PREVIEW_HOSTS, true)) {
        return null;
    }

    $segments = array_values(array_filter(
        explode('/', (string) ($parts['path'] ?? '')),
        static fn (string $segment): bool => $segment !== ''
    ));

    $handle = null;
    $id = null;

    if (($segments[0] ?? '') === 'i' && ($segments[1] ?? '') === 'web' && ($segments[2] ?? '') === 'status') {
        $id = $segments[3] ?? null;
    } elseif (($segments[0] ?? '') === 'i' && ($segments[1] ?? '') === 'status') {
        $id = $segments[2] ?? null;
    } elseif (($segments[1] ?? '') === 'status' || ($segments[1] ?? '') === 'statuses') {
        $handle = $segments[0] ?? null;
        $id = $segments[2] ?? null;
    }

    if (!is_string($id) || preg_match('/^\d{1,19}$/', $id) !== 1) {
        return null;
    }

    if (is_string($handle) && preg_match('/^[A-Za-z0-9_]{1,15}$/', $handle) !== 1) {
        return null;
    }

    return [
        'canonical' => 'https://x.com/' . ($handle ?? 'i') . '/status/' . $id,
        'handle' => $handle,
        'id' => $id
    ];
}

function xPreviewDecodeEntities(string $value): string
{
    return html_entity_decode($value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function xPreviewStripTags(string $html): string
{
    $withBreaks = preg_replace('/<br\s*\/?>/i', "\n", $html) ?? $html;
    $stripped = preg_replace('/<[^>]+>/', '', $withBreaks) ?? $withBreaks;

    return xPreviewDecodeEntities($stripped);
}

/**
 * @return array{dateText:?string, hasMedia:bool, text:string}
 */
function parseXOembedHtml(string $html): array
{
    $paragraph = '';
    if (preg_match('/<p\b[^>]*>([\s\S]*?)<\/p>/i', $html, $match) === 1) {
        $paragraph = $match[1];
    }

    $plain = xPreviewStripTags($paragraph);
    $hasMedia = preg_match('/\bpic\.(?:twitter|x)\.com\/\w+/i', $plain) === 1;
    $text = trim((string) preg_replace(
        '/[ \t]+\n/',
        "\n",
        (string) preg_replace('/\s*\bpic\.(?:twitter|x)\.com\/\w+/i', '', $plain)
    ));

    $dateText = null;
    if (preg_match_all('/<a\b[^>]*>([\s\S]*?)<\/a>/i', $html, $anchors) > 0) {
        $last = xPreviewStripTags((string) end($anchors[1]));
        $last = trim($last);
        if ($last !== '') {
            $dateText = $last;
        }
    }

    return [
        'dateText' => $dateText,
        'hasMedia' => $hasMedia,
        'text' => $text
    ];
}

function xPreviewHandleFromAuthorUrl(string $authorUrl): string
{
    $path = (string) (parse_url($authorUrl, PHP_URL_PATH) ?? '');
    $segments = array_values(array_filter(explode('/', $path), static fn (string $segment): bool => $segment !== ''));

    return $segments[0] ?? '';
}

/**
 * @param array{description:?string, provider_name:string, title:?string} $payload
 */
function xPreviewCacheUrl(string $url): string
{
    return $url . '#x-post-image';
}

function xPreviewStore(string $requestUrl, string $canonical, string $kind, array $payload): void
{
    writeUnfurlCache(xPreviewCacheUrl($requestUrl), $kind, $payload);
    if ($canonical !== $requestUrl) {
        writeUnfurlCache(xPreviewCacheUrl($canonical), $kind, $payload);
    }
}

/**
 * @return array{kind:'ok'|'held'|'upstream', payload:?array}|null
 */
function resolveXStatusUnfurl(string $url): ?array
{
    $parsed = parseXStatusUrl($url);
    if ($parsed === null) {
        return null;
    }

    $query = http_build_query([
        'url' => $parsed['canonical'],
        'omit_script' => '1',
        'dnt' => 'true',
        'lang' => 'tr'
    ]);
    $fetched = heyApiGet('https://publish.x.com/oembed?' . $query, X_PREVIEW_TIMEOUT_SECONDS);

    if ($fetched['error'] !== '') {
        return ['kind' => 'upstream', 'payload' => null];
    }

    $status = $fetched['status'];

    if ($status === 404 || $status === 403) {
        $payload = [
            'description' => $status === 404
                ? 'Bu gönderi silinmiş ya da bulunamıyor.'
                : 'Bu gönderi korumalı bir hesaba ait veya görüntülenemiyor.',
            'provider_name' => 'X',
            'title' => 'X gönderisi'
        ];
        xPreviewStore($url, $parsed['canonical'], 'held', $payload);

        return ['kind' => 'held', 'payload' => $payload];
    }

    if ($status < 200 || $status >= 300) {
        return ['kind' => 'upstream', 'payload' => null];
    }

    $body = json_decode($fetched['body'], true);
    if (!is_array($body) || !is_string($body['html'] ?? null) || $body['html'] === '') {
        return ['kind' => 'upstream', 'payload' => null];
    }

    $authorUrl = is_string($body['author_url'] ?? null) ? $body['author_url'] : '';
    $authorHandle = xPreviewHandleFromAuthorUrl($authorUrl);
    if ($authorHandle === '') {
        $authorHandle = $parsed['handle'] ?? '';
    }
    $authorName = is_string($body['author_name'] ?? null) && $body['author_name'] !== ''
        ? $body['author_name']
        : $authorHandle;
    $title = ($authorHandle !== '' ? $authorName . ' (@' . $authorHandle . ')' : $authorName) . ' on X';

    $payload = [
        'provider_name' => 'X (formerly Twitter)',
        'thumbnail_url' => '/x-post-image/' . $parsed['id'] . '.png',
        'title' => $title
    ];
    xPreviewStore($url, $parsed['canonical'], 'ok', $payload);

    return ['kind' => 'ok', 'payload' => $payload];
}
