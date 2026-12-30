<?php

declare(strict_types=1);

use Embed\Http\BlockedRequestException;
use Embed\Http\UrlPolicy;
use Nyholm\Psr7\Request;

require __DIR__ . '/unfurl.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$assert(normalizeUnfurlTargetUrl('javascript:alert(1)') === null, 'rejects javascript urls');
$assert(normalizeUnfurlTargetUrl('file:///etc/passwd') === null, 'rejects file urls');
$assert(normalizeUnfurlTargetUrl('https://127.0.0.1/x') === null, 'rejects loopback');
$assert(normalizeUnfurlTargetUrl('https://192.168.1.8/x') === null, 'rejects private ipv4');
$assert(normalizeUnfurlTargetUrl('https://169.254.169.254/latest/meta-data/') === null, 'rejects link-local metadata');
$assert(normalizeUnfurlTargetUrl('http://100.64.0.1/') === null, 'rejects cgnat shared space');
$assert(normalizeUnfurlTargetUrl('https://localhost/x') === null, 'rejects localhost host');
$assert(normalizeUnfurlTargetUrl('https://user:pass@apnews.com/') === null, 'rejects userinfo');
$assert(normalizeUnfurlTargetUrl('https://apnews.com:8443/x') === null, 'rejects non-default ports');
$assert(normalizeUnfurlTargetUrl('https://example.com/' . str_repeat('a', UNFURL_MAX_URL_LENGTH)) === null, 'rejects oversized urls');
$assert(
    normalizeUnfurlTargetUrl('https://APNews.com/article/foo#section') === 'https://apnews.com/article/foo',
    'normalizes host and strips hash'
);
$assert(
    normalizeUnfurlTargetUrl('https://example.com/a?utm_source=x&fbclid=1&id=2#y') === 'https://example.com/a?id=2',
    'drops tracking params and the hash'
);
$assert(
    normalizeUnfurlTargetUrl('https://example.com/a?b=2&a=1') === 'https://example.com/a?a=1&b=2',
    'sorts the remaining query'
);
$assert(
    normalizeUnfurlTargetUrl('https://www.aljazeera.com/news/a?traffic_source=rss') === 'https://www.aljazeera.com/news/a',
    'drops the parameter a robots.txt closes'
);
$assert(normalizeUnfurlTargetUrl('http://2130706433/') === null, 'rejects a dotless decimal address as a host');
$assert(normalizeUnfurlTargetUrl('http://0x7f000001/') === null, 'rejects a dotless hex address as a host');
$assert(isUnfurlPublicIp('8.8.8.8') === true, 'allows public ipv4');
$assert(isUnfurlPublicIp('169.254.169.254') === false, 'blocks link-local ipv4');
$assert(isUnfurlPublicIp('100.64.1.2') === false, 'blocks cgnat ipv4');
$assert(isUnfurlPublicIp('::1') === false, 'blocks loopback ipv6');

$policy = UrlPolicy::default()->withAllowedPorts([80, 443]);
$blocksLiteral = static function (string $url) use ($policy): bool {
    try {
        $policy->validate(new Request('GET', $url));
    } catch (BlockedRequestException) {
        return true;
    }

    return false;
};

$assert($blocksLiteral('http://127.0.0.1/') === true, 'url policy blocks 127.0.0.1');
$assert($blocksLiteral('http://[::1]/') === true, 'url policy blocks ::1');
$assert($blocksLiteral('http://169.254.169.254/') === true, 'url policy blocks the metadata address');
$assert($blocksLiteral('http://2130706433/') === true, 'url policy blocks a decimal address');
$assert($blocksLiteral('http://0x7f000001/') === true, 'url policy blocks a hex address');

$assert(embedUnfurlTimeoutSeconds(true, 0.2) === 3, 'the page request is three whole seconds');
$assert(embedUnfurlTimeoutSeconds(false, 1.9) === 1, 'a later request uses the remaining whole seconds');
$assert(embedUnfurlTimeoutSeconds(false, 0.9) === null, 'less than one second does not become timeout 0');
$assert(embedUnfurlTimeoutSeconds(false, 0.0) === null, 'no time left skips the request');

$open = unfurlMapBlocked(false, 'non_public_address');
$assert($open['status'] === 400, 'a real block is 400');
$assert(($open['body']['error'] ?? '') === 'Invalid url', 'a real block keeps the invalid url error');
$assert(($open['body']['reason'] ?? '') === 'invalid', 'a real block is reason invalid');
$assert($open['cache'] === false, 'a real block is not written to sqlite');
$assert($open['cacheKind'] === 'invalid', 'a real block can sit at the edge');

$synthetic = unfurlMapBlocked(true, 'skipped');
$assert($synthetic['status'] === 422, 'a synthetic block is 422');
$assert(($synthetic['body']['reason'] ?? '') === 'timeout', 'a synthetic block is reason timeout');
$assert(($synthetic['body']['error'] ?? '') === 'Upstream fetch failed', 'a synthetic block is an upstream error');
$assert($synthetic['cache'] === true, 'a synthetic block is a negative cache');
$assert($synthetic['cacheKind'] === 'timeout', 'a synthetic block uses the timeout cache kind');
$assert(unfurlCacheTtlForKind('timeout') === 180, 'timeout is cached for three minutes');
$assert(unfurlCacheTtlForKind('lens') === 180, 'lens failures are cached for three minutes');
$assert(unfurlCacheTtlForKind('dns') === 180, 'dns failures are cached for three minutes');
$wait = unfurlPresentFailure('wait', 'in-flight');
$assert($wait['status'] === 422 && ($wait['body']['reason'] ?? '') === 'timeout', 'a waiter timeout is JSON reason timeout');
$assert($wait['cache'] === false && $wait['cacheKind'] === 'wait', 'a waiter timeout is not written to sqlite');

$assert(embedUnfurlCleanTitle('Hello · ') === 'Hello', 'strips a trailing dot separator');
$assert(embedUnfurlCleanTitle('Hello | ') === 'Hello', 'strips a trailing pipe');
$assert(embedUnfurlCleanTitle('Hello - ') === 'Hello', 'strips a trailing hyphen separator');
$assert(
    embedUnfurlCleanTitle('Rick Astley - Never Gonna Give You Up') === 'Rick Astley - Never Gonna Give You Up',
    'keeps a hyphen inside the title'
);
$assert(embedUnfurlTitleIsChallenge('Just a moment...') === true, 'a challenge title is not a preview');
$assert(
    embedUnfurlTitleIsChallenge('Vercel Security Checkpoint') === true,
    'a Vercel checkpoint title is not a preview'
);
$assert(
    embedUnfurlTitleIsChallenge('Visitor anti-robot validation') === true,
    'an Imunify validation title is not a preview'
);
$assert(embedUnfurlTitleIsChallenge('Istanbul') === false, 'a real title is not a challenge');
$assert(embedUnfurlTitleIsChallenge('Human Verification') === true, 'a bare bot-wall title is a challenge');
$assert(
    embedUnfurlTitleIsChallenge('İnsan olduğunuzu doğrulayalım') === true,
    'a localized Turnstile title is a challenge'
);
$assert(
    embedUnfurlTitleIsChallenge('Inside the airport security check') === false,
    'a story that names a wall in a longer title is not a challenge'
);
$shell = embedUnfurlPayloadFromParts(
    'TikTok - Make Your Day',
    null,
    'TikTok',
    null,
    'https://www.tiktok.com/@scout2015/video/6718335390845095173',
    false
);
$assert($shell === null, 'a TikTok shell title is not a preview');
$youtubeGeneric = embedUnfurlPayloadFromParts(
    'Rick Astley - Never Gonna Give You Up',
    'Auf YouTube findest du die tollsten Videos und die beste Musik.',
    'YouTube',
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    false
);
$assert(is_array($youtubeGeneric), 'a youtube video still previews');
$assert(($youtubeGeneric['description'] ?? null) === null, 'the youtube site description is dropped');
$assert(
    ($youtubeGeneric['title'] ?? '') === 'Rick Astley - Never Gonna Give You Up',
    'the youtube title stays'
);
$youtubeOwn = embedUnfurlPayloadFromParts(
    'Talk',
    'A description written for this video.',
    'YouTube',
    'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg',
    'https://youtu.be/aaaaaaaaaaa',
    false
);
$assert(
    ($youtubeOwn['description'] ?? '') === 'A description written for this video.',
    'a video description is kept'
);

$pdf = embedUnfurlPayloadFromParts(
    null,
    null,
    null,
    null,
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    true
);
$assert(is_array($pdf), 'a pdf still produces a payload');
$assert(($pdf['title'] ?? null) === 'dummy.pdf', 'a pdf title is the file name');
$assert(($pdf['provider_name'] ?? null) === 'w3.org', 'a pdf provider is the host');
$assert(($pdf['thumbnail_url'] ?? null) === null, 'a pdf has no thumbnail');

$empty = embedUnfurlPayloadFromParts(null, null, 'Example', null, 'https://example.com/', false);
$assert($empty === null, 'returns null without title or image');

$relative = embedUnfurlPayloadFromParts(
    'Headline',
    'Body',
    'Example',
    '/images/hero.jpg',
    'https://example.com/news/one',
    false
);
$assert(
    ($relative['thumbnail_url'] ?? null) === 'https://example.com/images/hero.jpg',
    'resolves a relative image'
);

$tags = embedUnfurlMetaFromHtml(
    '<!doctype html><html><head><title>Ignored</title>'
    . '<meta property="og:title" content="Elysium: InfinityName">'
    . '<meta property="og:description" content="A quest on Layer3">'
    . '<meta property="og:site_name" content="Layer3">'
    . '<meta property="og:image" content="/hero.png">'
    . '</head></html>',
    'https://app.layer3.xyz/activations/elysium-infinityname'
);
$assert(is_array($tags), 'html with open graph is a preview');
$assert(($tags['title'] ?? null) === 'Elysium: InfinityName', 'open graph title wins');
$assert(($tags['provider_name'] ?? null) === 'Layer3', 'open graph site name is the provider');
$assert(
    ($tags['thumbnail_url'] ?? null) === 'https://app.layer3.xyz/hero.png',
    'a relative open graph image is resolved'
);
$challengeHtml = embedUnfurlMetaFromHtml(
    '<html><head><title>Just a moment...</title></head></html>',
    'https://app.layer3.xyz/activations/elysium-infinityname'
);
$assert($challengeHtml === null, 'a challenge page is not a preview');
$wall = unfurlPresentFailure('wall', 'Just a moment...');
$assert($wall['status'] === 422 && ($wall['body']['reason'] ?? '') === 'blocked', 'a wall is a blocked 422');

$assert(
    unfurlResponseCacheControl('ok') === 'public, max-age=300, s-maxage=86400, stale-while-revalidate=86400',
    'success cache is one day at the edge'
);
$assert(
    unfurlResponseCacheControl('missing') === 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
    'missing og cache is short'
);
$assert(
    unfurlResponseCacheControl('upstream') === 'public, max-age=60, s-maxage=180',
    'upstream failures are a short public cache'
);
$assert(unfurlResponseCacheControl('wait') === 'no-store', 'a waiter timeout is not stored');
$assert(
    unfurlResponseCacheControl('invalid') === 'public, max-age=300, s-maxage=86400',
    'invalid urls can be cached'
);
$assert(UNFURL_TIMEOUT_SECONDS === 4, 'a waiting request gives up at 4 seconds');
$assert(EMBED_UNFURL_BUDGET_SECONDS === 4, 'embed itself stops at 4 seconds');

$owner = '0x1111111111111111111111111111111111111111';
$account = [
    'owner' => $owner,
    'username' => ['localName' => 'hey', 'value' => 'lens/hey'],
    'metadata' => [
        'bio' => 'The Hey account',
        'coverPicture' => '',
        'name' => 'Hey',
        'picture' => ''
    ]
];
$profile = heyUnfurlProfileFromData(['account' => $account]);
$assert($profile['kind'] === 'ok', 'an unwrapped Lens account is a profile');
$assert(($profile['payload']['title'] ?? '') === 'Hey (@hey) • Hey', 'profile title uses the local name');
$assert(($profile['payload']['provider_name'] ?? '') === 'Hey', 'profile provider is Hey');
$assert(
    heyUnfurlProfileFromData(['data' => ['account' => $account]])['kind'] === 'missing',
    'a data wrapper is not a Lens account'
);
$assert(
    heyUnfurlProfileFromData(['account' => null])['kind'] === 'missing',
    'a null account is missing'
);

$post = heyUnfurlPostFromData([
    'post' => [
        '__typename' => 'Post',
        'author' => $account,
        'isDeleted' => false,
        'metadata' => [
            '__typename' => 'TextOnlyMetadata',
            'content' => 'Hello from Hey'
        ]
    ]
]);
$assert($post['kind'] === 'ok', 'an unwrapped Lens post is a preview');
$assert(str_contains((string) ($post['payload']['title'] ?? ''), '@hey'), 'post title names the author');
$assert(($post['payload']['description'] ?? '') === 'Hello from Hey', 'post description is the text');
$assert(
    heyUnfurlPostFromData(['data' => ['post' => ['__typename' => 'Post']]])['kind'] === 'missing',
    'a data wrapper is not a Lens post'
);

$groupAddress = '0x3583a213cc428a52567be1938fa6c023c6e14913';
$group = heyUnfurlGroupFromData([
    'group' => [
        'address' => $groupAddress,
        'metadata' => [
            'coverPicture' => '',
            'description' => 'Ethereum discussion',
            'icon' => '',
            'name' => 'Ethereum'
        ]
    ]
]);
$assert($group['kind'] === 'ok', 'an unwrapped Lens group is a preview');
$assert(($group['payload']['title'] ?? '') === 'Ethereum • Hey', 'group title uses the name');
$assert(
    heyUnfurlGroupFromData(['data' => ['group' => ['metadata' => ['name' => 'Ethereum']]]])['kind'] === 'missing',
    'a data wrapper is not a Lens group'
);

$missingHandle = heyUnfurlRoute('https://hey.xyz/u/bu-hesap-yok-zz9988');
$assert(
    ($missingHandle['kind'] ?? '') === 'profile' && ($missingHandle['username'] ?? '') === 'bu-hesap-yok-zz9988',
    'a hyphenated handle stays on the Lens route'
);
$heyPage = unfurlFetchFresh('https://hey.xyz/terms');
$assert($heyPage['kind'] === 'ok', 'a known Hey page is a preview without fetching the SPA');
$assert(($heyPage['payload']['title'] ?? '') === 'Terms & Conditions', 'terms uses the static page title');
$assert(
    ($heyPage['payload']['provider_name'] ?? '') === 'Hey',
    'a known Hey page is labeled Hey'
);
$home = unfurlFetchFresh('https://hey.xyz/');
$assert(($home['payload']['title'] ?? '') === 'Hey - Decentralized Social Media', 'the home URL uses the site title');
$bridge = unfurlFetchFresh('https://hey.xyz/bridge/');
$assert(($bridge['payload']['title'] ?? '') === 'Bridge and swap on Hey', 'bridge uses the stable card title');
$assert(
    ($bridge['payload']['thumbnail_url'] ?? '') === 'https://hey.xyz/og/cards/bridge.png?v=2',
    'bridge uses its own OG card image instead of the generic cover'
);
$bridgeBase = unfurlFetchFresh('https://hey.xyz/bridge/base');
$assert(
    $bridgeBase['kind'] === 'ok'
        && ($bridgeBase['payload']['thumbnail_url'] ?? '') === 'https://hey.xyz/og/cards/bridge-base.png?v=2',
    'bridge network detail page uses its network OG card image'
);
$stocks = unfurlFetchFresh('https://hey.xyz/stocks');
$assert(($stocks['payload']['title'] ?? '') === 'Tokenized stocks', 'stocks aliases the stock page');
$assert(
    ($stocks['payload']['thumbnail_url'] ?? '') === 'https://hey.xyz/og/cards/stock.png',
    'stocks uses its own OG card image instead of the generic cover'
);
$premium = unfurlFetchFresh('https://hey.xyz/premium');
$assert(($premium['payload']['title'] ?? '') === 'Premium', 'premium uses the static page title');
$assert(
    ($premium['payload']['thumbnail_url'] ?? '') === 'https://hey.xyz/og/cards/premium.png',
    'premium uses its own OG card image instead of the generic cover'
);
$leaderboard = unfurlFetchFresh('https://hey.xyz/leaderboard');
$assert(
    ($leaderboard['payload']['title'] ?? '') === 'Author earnings leaderboard',
    'leaderboard uses the static page title'
);
$unknownHey = unfurlFetchFresh('https://hey.xyz/this-page-is-not-real');
$assert($unknownHey['kind'] === 'missing', 'an unknown hey.xyz path is not fetched as HTML');
$assert(
    embedUnfurlTitleIsChallenge('Bir dakika lütfen...') === true,
    'a Turkish Cloudflare interstitial is not a preview'
);
$assert(embedUnfurlTitleIsShell('Document') === true, 'a bare Document title is not a preview');

$invalid = resolveUnfurlResult('javascript:alert(1)');
$assert($invalid['kind'] === 'invalid', 'invalid urls resolve as invalid');
$assert($invalid['payload'] === null, 'invalid urls have no payload');

$assert(embedUnfurlTitleIsChallenge('Access to this page has been denied.') === true, 'a PerimeterX wall is a challenge');
$assert(embedUnfurlTitleIsChallenge('Challenge Verification | CoinGecko') === true, 'a named challenge page is a challenge');
$assert(embedUnfurlTitleIsChallenge('Before you continue') === true, 'a cookie notice is not the page');
$assert(embedUnfurlTitleIsChallenge('Before you continue to invest, read this') === false, 'a headline that starts alike is kept');

$rss = <<<'XML'
<?xml version="1.0"?><!DOCTYPE rss [<!ENTITY secret SYSTEM "file:///etc/hosts">]>
<rss xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>News</title>
<item><title>One &amp;amp; two</title><link>https://www.news.example/one/?utm_source=rss</link><description>&lt;p&gt;Short text.&lt;/p&gt; The post One appeared first on News.</description><media:content url="https://cdn.example/one.jpg" medium="image"/></item>
<item><title>Two</title><link>https://news.example/two</link><content:encoded><![CDATA[<p><img src="https://cdn.example/two.jpg?a=1&amp;b=2"></p>]]></content:encoded></item>
<item><title>Somebody else</title><link>https://other.example/x</link><media:content url="https://cdn.example/x.jpg"/></item>
<item><title>&secret;</title><link>https://news.example/entity</link></item>
</channel></rss>
XML;
$items = unfurlFeedItems($rss, 'https://news.example');
$byUrl = array_column($items, 'payload', 'url');
$assert(count($items) === 2, 'a feed speaks for its own pages only, and an external entity names nothing');
$first = $byUrl['https://www.news.example/one/'] ?? [];
$assert(($first['title'] ?? '') === 'One & two', 'feed title');
$assert(($first['description'] ?? '') === 'Short text.', 'feed summary without markup and WordPress line');
$assert(($first['thumbnail_url'] ?? '') === 'https://cdn.example/one.jpg', 'feed picture');
$assert(($first['provider_name'] ?? '') === 'News', 'feed name');
$assert(($byUrl['https://news.example/two']['thumbnail_url'] ?? '') === 'https://cdn.example/two.jpg?a=1&b=2', 'the first picture of the text');
$atom = '<feed xmlns="http://www.w3.org/2005/Atom"><title>Log</title><entry><title>Post</title><link rel="self" href="https://log.example/api/1"/><link rel="alternate" href="https://log.example/1"/><summary>About</summary></entry></feed>';
$assert((unfurlFeedItems($atom, 'https://log.example')[0]['url'] ?? '') === 'https://log.example/1', 'atom entry');
$assert(unfurlFeedItems('<html><body>no', 'https://log.example') === [], 'a page that is not a feed');
$assert(unfurlPageKey('https://www.a.example/x/?q=1') === unfurlPageKey('http://a.example/x'), 'one key per page');
$assert(heyBotRead('http://127.0.0.1/', 1) === null, 'a feed on this machine is not read');

$api = static fn (string $url): string => unfurlPublicSource($url)['api'] ?? '';
$assert($api('https://www.npmjs.com/package/react?activeTab=code') === 'https://registry.npmjs.org/react/latest', 'an npm package');
$assert($api('https://npmjs.com/package/@scope/name/v/1.2.0') === 'https://registry.npmjs.org/@scope%2Fname/latest', 'a scoped npm package');
$assert(str_starts_with($api('https://www.coingecko.com/en/coins/bitcoin'), 'https://api.coingecko.com/api/v3/coins/bitcoin?'), 'a coin');
$assert($api('https://www.coingecko.com/en/exchanges/binance') === 'https://api.coingecko.com/api/v3/exchanges/binance', 'an exchange');
$assert($api('https://www.npmjs.com/~someone') === '' && $api('https://npmjs.com.evil.example/package/react') === '', 'nothing else is asked');
$coin = unfurlPublicPayload([
    'description' => ['en' => 'The <a href="https://x.example">first</a> coin.'],
    'image' => ['large' => 'https://img.example/btc.png'],
    'name' => 'Bitcoin',
    'symbol' => 'btc'
], 'CoinGecko', 'https://www.coingecko.com/en/coins/bitcoin') ?? [];
$assert(($coin['title'] ?? '') === 'Bitcoin (BTC)' && ($coin['description'] ?? '') === 'The first coin.', 'a coin card');
$assert(($coin['thumbnail_url'] ?? '') === 'https://img.example/btc.png' && ($coin['provider_name'] ?? '') === 'CoinGecko', 'a coin picture');
$exchange = unfurlPublicPayload(['description' => 'An exchange.', 'image' => 'https://img.example/small.png', 'name' => 'Binance'], 'CoinGecko', 'https://www.coingecko.com/en/exchanges/binance') ?? [];
$assert(($exchange['description'] ?? '') === 'An exchange.' && ($exchange['thumbnail_url'] ?? null) === null, 'an exchange card without its tiny logo');
$package = unfurlPublicPayload(['description' => 'A library', 'name' => '@scope/name'], 'npm', 'https://www.npmjs.com/package/@scope/name') ?? [];
$assert(($package['title'] ?? '') === '@scope/name' && ($package['description'] ?? '') === 'A library', 'a package card');
$assert(unfurlPublicPayload(['error' => 'not found'], 'npm', 'https://www.npmjs.com/package/nope') === null, 'an unknown package is no card');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

fwrite(STDOUT, "unfurl tests passed\n");
