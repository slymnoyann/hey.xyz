<?php

declare(strict_types=1);

/**
 * Previews from what a site publishes for machines.
 *
 * Many sites answer their pages with a bot check and leave their feed and
 * oEmbed endpoint open: those are there to be read by programs. The check is
 * never worked around. It depends on the network too, so a preview that showed
 * in development, on a home connection, was missing on the live site.
 */

const UNFURL_CHANNEL_TIMEOUT_SECONDS = 4;
/** A feed that has just been read is not read again for each of its links. */
const UNFURL_FEED_TTL_SECONDS = 600;
const UNFURL_FEED_MAX_ITEMS = 40;
const UNFURL_FEED_PATHS = ['/feed/', '/rss'];

/**
 * The public API that says what a page says, for the sites whose pages turn
 * every server away.
 *
 * @return array{api:string, site:string}|null
 */
function unfurlPublicSource(string $url): ?array
{
    $page = unfurlPageKey($url);

    if (preg_match('#^npmjs\.com/package/((?:@[\w.~-]+/)?[\w.~-]+)#i', $page, $match) === 1) {
        return [
            'api' => 'https://registry.npmjs.org/' . str_replace('/', '%2F', $match[1]) . '/latest',
            'site' => 'npm'
        ];
    }

    if (preg_match('#^coingecko\.com/(?:[a-z-]{2,5}/)?(coins|exchanges)/([\w-]+)#i', $page, $match) === 1) {
        return [
            'api' => "https://api.coingecko.com/api/v3/$match[1]/$match[2]"
                . ($match[1] === 'coins'
                    ? '?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false'
                    : ''),
            'site' => 'CoinGecko'
        ];
    }

    return null;
}

/**
 * @param array<string, mixed> $data the answer of unfurlPublicSource()'s address
 * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
 */
function unfurlPublicPayload(array $data, string $site, string $url): ?array
{
    $text = static fn (mixed $value): ?string => is_string($value) && trim($value) !== '' ? $value : null;
    $name = $text($data['name'] ?? null);

    if ($name === null) {
        return null;
    }

    $symbol = $text($data['symbol'] ?? null);
    $about = $text($data['description']['en'] ?? null) ?? $text($data['description'] ?? null);

    return embedUnfurlPayloadFromParts(
        $symbol === null ? $name : "$name (" . strtoupper($symbol) . ')',
        $about === null ? null : strip_tags($about),
        $site,
        // An exchange has only a 60px logo, too small for a card's cover.
        $text($data['image']['large'] ?? null),
        $url,
        false
    );
}

/** @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null */
function unfurlFromPublicSource(string $url): ?array
{
    $source = unfurlPublicSource($url);
    $answer = $source === null ? null : heyApiGet($source['api'], UNFURL_CHANNEL_TIMEOUT_SECONDS);
    $data = ($answer['status'] ?? 0) === 200 ? json_decode($answer['body'], true) : null;

    return is_array($data) ? unfurlPublicPayload($data, $source['site'], $url) : null;
}

/**
 * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
 */
function unfurlFromChannels(string $url): ?array
{
    $item = unfurlFeedItem($url);

    if ($item !== null && $item['thumbnail_url'] !== null) {
        return $item;
    }

    $embed = unfurlSiteOembed($url);

    if ($item === null || $embed === null) {
        return $item ?? $embed;
    }

    return ['thumbnail_url' => $embed['thumbnail_url']] + $item;
}

/** One spelling per page: no `www.`, no query, no slash at the end. */
function unfurlPageKey(string $url): string
{
    $host = strtolower((string) parse_url($url, PHP_URL_HOST));

    return (string) preg_replace('/^www\./', '', $host)
        . rtrim((string) parse_url($url, PHP_URL_PATH), '/');
}

/**
 * The page's entry in its site's feed. The site's other recent pages are
 * stored on the way, so a feed is read once for all of them.
 *
 * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
 */
function unfurlFeedItem(string $url): ?array
{
    $origin = heyBotOrigin($url);
    $marker = 'feed:' . $origin;

    if (heyOgCacheReadUnfurl($marker) !== null) {
        return null;
    }

    heyOgCacheWriteUnfurl($marker, 'feed', null, UNFURL_FEED_TTL_SECONDS);

    foreach (UNFURL_FEED_PATHS as $path) {
        $feed = heyBotRead($origin . $path, UNFURL_CHANNEL_TIMEOUT_SECONDS, 'application/rss+xml, application/atom+xml, application/xml;q=0.9');
        $items = $feed === null ? [] : unfurlFeedItems($feed['body'], $origin);

        if ($items === []) {
            continue;
        }

        $wanted = null;
        $key = unfurlPageKey($url);

        foreach ($items as $index => ['payload' => $payload, 'url' => $link]) {
            if (unfurlPageKey($link) === $key) {
                $wanted = $payload;
            }

            if ($index < UNFURL_FEED_MAX_ITEMS && $payload['thumbnail_url'] !== null && heyOgCacheReadUnfurl($link) === null) {
                writeUnfurlCache($link, 'ok', $payload);
            }
        }

        return $wanted;
    }

    return null;
}

/**
 * RSS and Atom entries about the site's own pages. Entries for other hosts are
 * left out: a feed must not decide how someone else's page is shown.
 *
 * @return list<array{payload: array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}, url: string}>
 */
function unfurlFeedItems(string $xml, string $origin): array
{
    $dom = new DOMDocument();
    $previous = libxml_use_internal_errors(true);
    // No LIBXML_NOENT: entities a feed declares are not expanded.
    $loaded = trim($xml) !== '' && $dom->loadXML($xml, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING | LIBXML_COMPACT);
    libxml_clear_errors();
    libxml_use_internal_errors($previous);

    if (!$loaded) {
        return [];
    }

    $xpath = new DOMXPath($dom);
    $text = static fn (string $path, ?DOMNode $node = null): string => trim((string) $xpath->evaluate("string($path)", $node));
    $site = $text('(//*[local-name()="channel" or local-name()="feed"]/*[local-name()="title"])[1]');
    $host = preg_replace('/^www\./', '', strtolower((string) parse_url($origin, PHP_URL_HOST)));
    $out = [];

    foreach ($xpath->query('//*[local-name()="item" or local-name()="entry"]') ?: [] as $entry) {
        $link = normalizeUnfurlTargetUrl(
            $text('*[local-name()="link"][not(@href)][1]', $entry)
                ?: $text('*[local-name()="link"][not(@rel) or @rel="alternate"][1]/@href', $entry)
        );

        if ($link === null || preg_replace('/^www\./', '', (string) parse_url($link, PHP_URL_HOST)) !== $host) {
            continue;
        }

        $html = $text('*[local-name()="encoded" or local-name()="content"][not(@url)][1]', $entry);
        $summary = $text('*[local-name()="description" or local-name()="summary"][1]', $entry);
        $image = $text('(.//*[local-name()="content" or local-name()="thumbnail"][@url][not(@medium) or @medium="image"][not(starts-with(@type, "video") or starts-with(@type, "audio"))])[1]/@url', $entry)
            ?: $text('*[local-name()="enclosure"][starts-with(@type, "image")][1]/@url', $entry)
            ?: (preg_match('/<img\b[^>]*\bsrc=["\'](https?:[^"\']+)/i', $html . $summary, $match) === 1 ? html_entity_decode($match[1]) : '');
        // WordPress closes every summary with "The post … appeared first on …".
        $about = (string) preg_replace('/\s*The post .{0,400} appeared first on .*$/su', '', strip_tags(html_entity_decode($summary, ENT_QUOTES | ENT_HTML5, 'UTF-8')));
        $payload = embedUnfurlPayloadFromParts($text('*[local-name()="title"][1]', $entry), $about, $site, $image !== '' ? $image : null, $link, false);

        if ($payload !== null && $payload['title'] !== null) {
            $out[] = ['payload' => $payload, 'url' => $link];
        }
    }

    return $out;
}

/**
 * WordPress answers this for every article, however old. A site that is not
 * WordPress has no such address and says so.
 *
 * @return array{description:?string, provider_name:?string, thumbnail_url:?string, title:?string}|null
 */
function unfurlSiteOembed(string $url): ?array
{
    $answer = heyBotRead(
        heyBotOrigin($url) . '/wp-json/oembed/1.0/embed?format=json&url=' . rawurlencode($url),
        UNFURL_CHANNEL_TIMEOUT_SECONDS,
        'application/json'
    );
    $data = $answer === null ? null : json_decode($answer['body'], true);
    $field = static fn (string $name): ?string => is_string($data[$name] ?? null) ? $data[$name] : null;

    if (!is_array($data) || $field('title') === null || embedUnfurlTitleIsChallenge($field('title'))) {
        return null;
    }

    return embedUnfurlPayloadFromParts($field('title'), null, $field('provider_name'), $field('thumbnail_url'), $url, false);
}
