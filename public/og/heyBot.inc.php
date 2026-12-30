<?php

declare(strict_types=1);

use Composer\CaBundle\CaBundle;
use Embed\Http\FactoryDiscovery;
use Embed\Http\NetworkException;
use Embed\Http\UrlPolicy;

require_once __DIR__ . '/diskCache.inc.php';
require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

/**
 * HeyBot, the one way out to other people's pages.
 *
 * It gives its name, asks robots.txt before every address (redirects
 * included), keeps the pause a site asks for, and has a key to sign with, so
 * that a site can tell it from someone who borrows the name.
 * https://hey.xyz/bot promises all of this to site owners: change the two
 * together.
 */

const HEY_BOT_USER_AGENT = 'Mozilla/5.0 (compatible; HeyBot/1.0; +https://hey.xyz/bot)';
/** For the public APIs Hey calls under their own terms. Not a robot: it finds and follows no link. */
const HEY_API_USER_AGENT = 'Hey/1.0 (+https://hey.xyz/bot)';
/** Where the public key is, as the `Signature-Agent` header writes it. */
const HEY_BOT_SIGNATURE_AGENT = '"https://hey.xyz"';
const HEY_BOT_KEY_TYPE = 'application/http-message-signatures-directory+json';
/** Cloudflare's own test: a signed request gets a 200 when the key is known, a 401 when not. */
const HEY_BOT_SIGNATURE_TEST = 'https://crawltest.com/cdn-cgi/web-bot-auth';
const HEY_BOT_KEY_KNOWN_SECONDS = 86400;
const HEY_BOT_KEY_UNKNOWN_SECONDS = 21600;
const HEY_BOT_MAX_BYTES = 4_000_000;
const HEY_BOT_MAX_REDIRECTS = 5;
/** RFC 9309: not kept for longer than a day, and at least 500 KiB of it read. */
const HEY_BOT_ROBOTS_TTL_SECONDS = 86400;
const HEY_BOT_ROBOTS_RETRY_SECONDS = 180;
const HEY_BOT_ROBOTS_MAX_BYTES = 524288;
/** Longer than a page gets: some sites build this file slowly, and without it nothing is read. */
const HEY_BOT_ROBOTS_TIMEOUT_SECONDS = 5;
/** A pause up to this long is waited out; for a longer one the page is left for later. */
const HEY_BOT_PAUSE_WAIT_SECONDS = 3;

/**
 * One GET as HeyBot. Redirects are followed here, so that every hop is checked
 * against the address policy and robots.txt, and signed for its own host.
 *
 * `error` is '' when an answer came, whatever its status. Otherwise `robots`
 * (the site says no), `later` (its pause is not over), `address`, `dns`,
 * `network`, `redirects` or `timeout`.
 *
 * @param string $types the content types worth a body; the rest is not downloaded
 * @param null|callable(string, list<string>, int, string): array{body:string, error:string, location:string, status:int, type:string} $send
 * @return array{body:string, error:string, status:int, type:string, url:string}
 */
function heyBotGet(
    string $url,
    float $seconds,
    string $accept = '*/*',
    string $types = '//',
    bool $asksRobots = true,
    ?callable $send = null
): array {
    $send ??= heyBotSend(...);
    $url = heyBotAddress($url);
    $deadline = microtime(true) + $seconds;
    $answer = ['body' => '', 'error' => 'redirects', 'location' => '', 'status' => 0, 'type' => ''];

    for ($hop = 0; $hop <= HEY_BOT_MAX_REDIRECTS; $hop++) {
        if ($url === '') {
            $answer['error'] = 'address';
            break;
        }

        if ($asksRobots) {
            $asked = microtime(true);
            $refusal = heyBotRefusal($url, $hop === 0, $send);
            // The page keeps all of its time, however long robots.txt took.
            $deadline += microtime(true) - $asked;

            if ($refusal !== '') {
                return ['body' => '', 'error' => $refusal, 'status' => 0, 'type' => '', 'url' => $url];
            }
        }

        $answer = $send(
            $url,
            ["Accept: $accept", ...heyBotSignature($url)],
            (int) (($deadline - microtime(true)) * 1000),
            $types
        );

        if ($answer['location'] === '') {
            break;
        }

        $url = heyBotResolve($url, $answer['location']);
        $answer = ['body' => '', 'error' => 'redirects'] + $answer;
    }

    unset($answer['location']);

    return $answer + ['url' => $url];
}

/**
 * The same, for a caller that has no use for anything but a page.
 *
 * @return array{body:string, url:string}|null null unless the answer is a 200
 */
function heyBotRead(string $url, float $seconds, string $accept = '*/*'): ?array
{
    $answer = heyBotGet($url, $seconds, $accept);

    return $answer['error'] === '' && $answer['status'] === 200 && $answer['body'] !== ''
        ? ['body' => $answer['body'], 'url' => $answer['url']]
        : null;
}

/**
 * One call to a public API that its owner documents for other servers. It goes
 * out under Hey's own name: robots.txt speaks to robots that open pages.
 *
 * @return array{body:string, error:string, location:string, status:int, type:string}
 */
function heyApiGet(string $url, float $seconds): array
{
    return heyBotSend($url, ['Accept: application/json'], (int) ($seconds * 1000), '//', HEY_API_USER_AGENT);
}

/**
 * An address the way it goes out: robots.txt, the signature and the wire read
 * the same spelling. '' when it is no web address.
 */
function heyBotAddress(string $url): string
{
    try {
        $uri = FactoryDiscovery::getUriFactory()->createUri($url);
        $path = [];

        if (!in_array($uri->getScheme(), ['http', 'https'], true) || $uri->getHost() === '') {
            return '';
        }

        foreach (explode('/', substr($uri->getPath(), 1)) as $part) {
            match ($part) {
                '.' => null,
                '..' => array_pop($path),
                default => $path[] = $part
            };
        }

        return (string) $uri
            ->withHost(UrlPolicy::default()->curlResolveHost($uri->getHost()))
            ->withPath('/' . implode('/', $path))
            ->withFragment('');
    } catch (Throwable) {
        return '';
    }
}

function heyBotOrigin(string $url): string
{
    return strtolower(parse_url($url, PHP_URL_SCHEME) . '://' . parse_url($url, PHP_URL_HOST));
}

/** Where a `Location` header leads. */
function heyBotResolve(string $from, string $location): string
{
    $path = parse_url($from, PHP_URL_PATH) ?: '/';

    return heyBotAddress(match (true) {
        preg_match('/^[a-z][a-z0-9+.-]*:/i', $location) === 1 => $location,
        str_starts_with($location, '//') => parse_url($from, PHP_URL_SCHEME) . ':' . $location,
        str_starts_with($location, '/') => heyBotOrigin($from) . $location,
        str_starts_with($location, '?') => heyBotOrigin($from) . $path . $location,
        default => heyBotOrigin($from) . substr($path, 0, (int) strrpos($path, '/') + 1) . $location
    });
}

/**
 * The wire: one request, no redirect. The handle keeps its connection, so a
 * page that follows its robots.txt does not pay for a second handshake.
 *
 * @param list<string> $headers
 * @return array{body:string, error:string, location:string, status:int, type:string}
 */
function heyBotSend(
    string $url,
    array $headers,
    int $milliseconds,
    string $types = '//',
    string $agent = HEY_BOT_USER_AGENT
): array {
    static $curl = null;
    $answer = ['body' => '', 'error' => '', 'location' => '', 'status' => 0, 'type' => ''];

    if ($milliseconds < 200) {
        return ['error' => 'timeout'] + $answer;
    }

    try {
        // The connection goes to these addresses, not to what a second lookup may say.
        $ips = implode(',', UrlPolicy::default()->withAllowedPorts([80, 443])->validate(
            FactoryDiscovery::getRequestFactory()->createRequest('GET', $url)
        ));
    } catch (NetworkException) {
        return ['error' => 'dns'] + $answer;
    } catch (Throwable) {
        return ['error' => 'address'] + $answer;
    }

    $curl ??= function_exists('curl_init') ? curl_init() : false;

    if ($curl === false) {
        return ['error' => 'network'] + $answer;
    }

    $host = (string) parse_url($url, PHP_URL_HOST);
    $isCut = false;
    curl_reset($curl);
    curl_setopt_array($curl, [
        CURLOPT_CAINFO => CaBundle::getSystemCaRootBundlePath(),
        CURLOPT_CONNECTTIMEOUT => 2,
        // Some sites set a cookie and send the visitor back for the page. It is
        // held in memory and gone with this preview.
        CURLOPT_COOKIEFILE => '',
        CURLOPT_ENCODING => '',
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HEADERFUNCTION => static function ($curl, string $line) use (&$answer): int {
            unset($curl);
            [$name, $value] = explode(':', $line, 2) + ['', ''];

            if (str_starts_with($line, 'HTTP/')) {
                $answer['location'] = $answer['type'] = '';
            } elseif (strcasecmp($name, 'location') === 0) {
                $answer['location'] = trim($value);
            } elseif (strcasecmp($name, 'content-type') === 0) {
                $answer['type'] = trim($value);
            }

            return strlen($line);
        },
        CURLOPT_HTTPHEADER => $headers,
        // The host's IPv6 route is broken (see heyLensCurlOptions).
        CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
        // Whatever the environment says: through a proxy the check above means nothing.
        CURLOPT_PROXY => '',
        CURLOPT_RESOLVE => ["$host:443:$ips", "$host:80:$ips"],
        CURLOPT_TIMEOUT_MS => $milliseconds,
        CURLOPT_URL => $url,
        CURLOPT_USERAGENT => $agent,
        CURLOPT_WRITEFUNCTION => static function ($curl, string $chunk) use (&$answer, &$isCut, $types): int {
            unset($curl);
            $isCut = $answer['type'] !== '' && preg_match($types, strtolower($answer['type'])) !== 1;
            $answer['body'] .= $isCut ? '' : $chunk;
            $isCut = $isCut || strlen($answer['body']) > HEY_BOT_MAX_BYTES;

            return $isCut ? 0 : strlen($chunk);
        }
    ]);
    curl_exec($curl);
    $code = curl_errno($curl);
    $answer['status'] = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);

    // Out of time with the head already here: what a card needs has come.
    if ($code !== 0 && !$isCut && stripos($answer['body'], '</head>') === false) {
        return [
            'body' => '',
            'error' => $code === CURLE_OPERATION_TIMEDOUT ? 'timeout' : 'network',
            'location' => ''
        ] + $answer;
    }

    if (!in_array($answer['status'], [301, 302, 303, 307, 308], true)) {
        $answer['location'] = '';
    }

    return $answer;
}

/** Why HeyBot may not read an address now; '' when it may. */
function heyBotRefusal(string $url, bool $isNewRead, callable $send): string
{
    $origin = heyBotOrigin($url);
    $robots = heyBotRobots($origin, $send);

    if ($robots['error'] !== '') {
        return $robots['error'];
    }

    if (!heyBotRobotsAllow($robots['rules'], $url)) {
        return 'robots';
    }

    if ($robots['delay'] === 0 || !$isNewRead) {
        return '';
    }

    // The clock counts whole seconds: one more, and no pause is cut short.
    $pause = $robots['delay'] + 1;
    $waits = $pause <= HEY_BOT_PAUSE_WAIT_SECONDS ? $pause : 0;

    while (!heyOgCacheConsumeRateLimit('bot-pause', $origin, 1, $pause)) {
        if ($waits-- === 0) {
            return 'later';
        }

        sleep(1);
    }

    return '';
}

/**
 * What a site's robots.txt says to HeyBot, read once a day. A site without one
 * has no rules. When it cannot be had, RFC 9309 counts that as a no.
 *
 * @return array{delay:int, error:string, rules:list<array{0:bool, 1:string}>}
 */
function heyBotRobots(string $origin, callable $send): array
{
    $stored = heyOgCacheReadUnfurl('robots:' . $origin)['payload'] ?? null;

    if ($stored !== null) {
        return $stored;
    }

    $answer = heyBotGet($origin . '/robots.txt', HEY_BOT_ROBOTS_TIMEOUT_SECONDS, 'text/plain, */*;q=0.1', '//', false, $send);
    $isDown = $answer['status'] === 429 || $answer['status'] >= 500;
    $error = $isDown ? 'network' : $answer['error'];
    // Too many redirects, or one to nowhere: as good as no robots.txt.
    $error = in_array($error, ['address', 'redirects'], true) ? '' : $error;
    $robots = ['error' => $error] + heyBotRobotsParse(
        $error === '' && $answer['status'] < 300 ? substr($answer['body'], 0, HEY_BOT_ROBOTS_MAX_BYTES) : ''
    );
    $origins = [$origin];

    // example.com and www.example.com mostly share one file, and links use both.
    if ($error === '' && $answer['url'] === heyBotOrigin($answer['url']) . '/robots.txt') {
        $origins[] = heyBotOrigin($answer['url']);
    }

    foreach (array_unique($origins) as $known) {
        heyOgCacheWriteUnfurl(
            'robots:' . $known,
            'robots',
            $robots,
            $error === '' ? HEY_BOT_ROBOTS_TTL_SECONDS : HEY_BOT_ROBOTS_RETRY_SECONDS
        );
    }

    return $robots;
}

/**
 * The rules for HeyBot: its own groups if there are any, else those for
 * everyone (RFC 9309, plus `Crawl-delay` and `Content-Signal`).
 *
 * @return array{delay:int, rules:list<array{0:bool, 1:string}>}
 */
function heyBotRobotsParse(string $text): array
{
    $none = ['delay' => 0, 'rules' => []];
    $groups = [];
    $isClosed = [];
    $names = [];
    $isNaming = false;

    foreach (preg_split('/\r\n|\r|\n/', $text) ?: [] as $line) {
        if (preg_match('/^(?:\xEF\xBB\xBF)?\s*([a-z-]+)\s*:(.*)/i', explode('#', $line, 2)[0], $match) !== 1) {
            continue;
        }

        $field = strtolower($match[1]);
        $value = trim($match[2]);

        if ($field === 'user-agent') {
            $names = $isNaming ? $names : [];
            $isNaming = true;

            // "HeyBot/1.0" is HeyBot, "HeyBotany" is somebody else.
            if (preg_match('/^(\*|heybot)(?![a-z_-])/i', $value, $name) === 1) {
                $names[] = strtolower($name[1]);
                $groups += [strtolower($name[1]) => $none];
            }

            continue;
        }

        if (!in_array($field, ['allow', 'content-signal', 'crawl-delay', 'disallow'], true)) {
            continue;
        }

        $isNaming = false;

        foreach ($names as $name) {
            if ($field === 'crawl-delay') {
                $groups[$name]['delay'] = max(0, min(3600, (int) ceil((float) $value)));
            } elseif ($field === 'content-signal') {
                // Look, but keep nothing: a card is an excerpt that is kept for a day.
                $isClosed[$name] = preg_match('/\buse\s*=\s*immediate\b/i', $value) === 1;
            } elseif ($value !== '') {
                $groups[$name]['rules'][] = [$field === 'allow', heyBotRobotsPath($value)];
            }
        }
    }

    $mine = isset($groups['heybot']) ? 'heybot' : '*';

    return (($isClosed[$mine] ?? false) ? ['rules' => [[false, '/']]] : []) + ($groups[$mine] ?? $none);
}

/** The longest rule that fits decides, and between equals the one that allows. */
function heyBotRobotsAllow(array $rules, string $url): bool
{
    $query = parse_url($url, PHP_URL_QUERY);
    $path = heyBotRobotsPath((parse_url($url, PHP_URL_PATH) ?: '/') . (is_string($query) ? "?$query" : ''));
    $isAllowed = true;
    $longest = 0;

    foreach ($rules as [$allows, $rule]) {
        $length = strlen($rule);

        if (($length > $longest || ($length === $longest && $allows)) && heyBotRobotsFit($rule, $path)) {
            $isAllowed = $allows;
            $longest = $length;
        }
    }

    return $isAllowed;
}

/** `*` is any text and a `$` at the end is the end; otherwise a rule covers what starts with it. */
function heyBotRobotsFit(string $rule, string $path): bool
{
    $isWhole = str_ends_with($rule, '$');
    $parts = explode('*', $isWhole ? substr($rule, 0, -1) : $rule);
    $start = array_shift($parts);
    $end = $isWhole ? array_pop($parts) : null;

    if (!str_starts_with($path, $start) || ($isWhole && $end === null && $path !== $start)) {
        return false;
    }

    $at = strlen($start);

    foreach ($parts as $part) {
        $found = strpos($path, $part, $at);

        if ($found === false) {
            return false;
        }

        $at = $found + strlen($part);
    }

    return $end === null || (strlen($path) - strlen($end) >= $at && str_ends_with($path, $end));
}

/** One spelling for `/ü`, `/%C3%BC` and `/%c3%bc`, and for `/a` and `/%61`. */
function heyBotRobotsPath(string $path): string
{
    $path = (string) preg_replace_callback('/%[0-9a-f]{2}/i', static function (array $match): string {
        $letter = rawurldecode($match[0]);

        return preg_match('/^[\w.~-]$/', $letter) === 1 ? $letter : strtoupper($match[0]);
    }, $path);

    return (string) preg_replace_callback(
        '/[^\x21-\x7e]/',
        static fn (array $match): string => rawurlencode($match[0]),
        $path
    );
}

/**
 * The key HeyBot signs with, null when this server has none.
 *
 * The server makes it, the first time its public half is asked for: nobody
 * handles a secret, and there is no second copy to lose. It is kept next to
 * the site's folder, where an upload of the site does not reach. The file is
 * PHP that prints nothing, should that folder ever be served.
 *
 * @return array{id:string, secret:string, x:string}|null
 */
function heyBotKey(bool $create = false): ?array
{
    if (!function_exists('sodium_crypto_sign_detached')) {
        return null;
    }

    $file = getenv('HEY_BOT_KEY_FILE') ?: dirname(__DIR__, 2) . '/.heybot/key.php';

    if ($create && !is_file($file)) {
        if (!is_dir(dirname($file))) {
            @mkdir(dirname($file), 0700, true);
        }

        // `x`: of two requests at once, one makes the key and the other reads it.
        $handle = @fopen($file, 'x');

        if ($handle !== false) {
            chmod($file, 0600);
            fwrite($handle, "<?php return '" . base64_encode(random_bytes(SODIUM_CRYPTO_SIGN_SEEDBYTES)) . "';\n");
            fclose($handle);
        }
    }

    $seed = is_file($file) ? base64_decode((string) (include $file), true) : false;

    if ($seed === false || strlen($seed) !== SODIUM_CRYPTO_SIGN_SEEDBYTES) {
        return null;
    }

    $pair = sodium_crypto_sign_seed_keypair($seed);
    $x = heyBotBase64Url(sodium_crypto_sign_publickey($pair));

    return [
        // The key's thumbprint: RFC 8037, appendix A.3.
        'id' => heyBotBase64Url(hash('sha256', '{"crv":"Ed25519","kty":"OKP","x":"' . $x . '"}', true)),
        'secret' => sodium_crypto_sign_secretkey($pair),
        'x' => $x
    ];
}

function heyBotBase64Url(string $bytes): string
{
    return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
}

/**
 * Signature headers (RFC 9421) over the named parts of a message.
 *
 * @param array{id:string, secret:string, x:string} $key
 * @param array<string, string> $parts
 * @return list<string>
 */
function heyBotSign(array $key, string $label, array $parts, string $tag, int $seconds): array
{
    // A clock that runs a little ahead must not date the signature in the future.
    $created = time() - 5;
    $input = '(' . implode(' ', array_keys($parts)) . ");created=$created;expires=" . ($created + $seconds)
        . ";keyid=\"{$key['id']}\";alg=\"ed25519\";nonce=\"" . base64_encode(random_bytes(64)) . "\";tag=\"$tag\"";
    $message = '';

    foreach ($parts as $name => $value) {
        $message .= "$name: $value\n";
    }

    $signature = sodium_crypto_sign_detached("$message\"@signature-params\": $input", $key['secret']);

    return ["Signature-Input: $label=$input", "Signature: $label=:" . base64_encode($signature) . ':'];
}

/**
 * Web Bot Auth, for one request to one host. Nothing until Cloudflare knows the
 * key: a site behind it turns away a signature that cannot be checked, where
 * the same request without one gets the page (8 of 190 shared sites, 2026-12).
 *
 * @return list<string>
 */
function heyBotSignature(string $url): array
{
    $key = heyBotKey();

    return $key !== null && heyBotKeyIsKnown($key) ? heyBotSignRequest($key, $url) : [];
}

/**
 * @param array{id:string, secret:string, x:string} $key
 * @return list<string>
 */
function heyBotSignRequest(array $key, string $url): array
{
    return [
        'Signature-Agent: ' . HEY_BOT_SIGNATURE_AGENT,
        ...heyBotSign($key, 'sig2', [
            '"@authority"' => strtolower((string) parse_url($url, PHP_URL_HOST)),
            '"signature-agent"' => HEY_BOT_SIGNATURE_AGENT
        ], 'web-bot-auth', 65)
    ];
}

/**
 * Whether Cloudflare has approved the key. It is asked a few times a day, once
 * the reader has the answer, so that signing starts by itself with the approval.
 *
 * @param array{id:string, secret:string, x:string} $key
 */
function heyBotKeyIsKnown(array $key): bool
{
    static $isAsking = false;
    $state = heyOgCacheReadUnfurl('signature:' . $key['id'])['payload'] ?? ['asked' => 0, 'known' => false];
    $rest = $state['known'] ? HEY_BOT_KEY_KNOWN_SECONDS : HEY_BOT_KEY_UNKNOWN_SECONDS;

    // `cli` is a test or the development server's one-off process.
    if (!$isAsking && PHP_SAPI !== 'cli' && heyOgDiskCacheNow() - $state['asked'] >= $rest) {
        // Noted before the question, so that requests at the same time do not
        // all ask. A server that cannot note it does not ask either.
        $isAsking = heyBotNoteKey($key, $state['known']);

        if ($isAsking) {
            register_shutdown_function(static function () use ($key): void {
                if (function_exists('fastcgi_finish_request')) {
                    fastcgi_finish_request();
                }

                heyBotAskAboutKey($key, heyBotSend(...));
            });
        }
    }

    return $state['known'];
}

/** @param array{id:string, secret:string, x:string} $key */
function heyBotAskAboutKey(array $key, callable $send): void
{
    $status = $send(HEY_BOT_SIGNATURE_TEST, heyBotSignRequest($key, HEY_BOT_SIGNATURE_TEST), 5000, '//')['status'];

    // Only a clear answer changes anything; a test address that is down does not.
    if (in_array($status, [200, 400, 401], true)) {
        heyBotNoteKey($key, $status === 200);
    }
}

/** @param array{id:string, secret:string, x:string} $key */
function heyBotNoteKey(array $key, bool $isKnown): bool
{
    $marker = 'signature:' . $key['id'];
    heyOgCacheWriteUnfurl($marker, 'signature', ['asked' => heyOgDiskCacheNow(), 'known' => $isKnown], 30 * 86400);

    return heyOgCacheReadUnfurl($marker) !== null;
}

/**
 * The public key, for whoever checks a signature. The answer is signed too, so
 * that nobody can show a copy of it as their own.
 *
 * @return array{body:string, headers:list<string>}|null
 */
function heyBotKeyDirectory(string $host, bool $create): ?array
{
    $key = heyBotKey($create);

    return $key === null ? null : [
        'body' => (string) json_encode(['keys' => [['crv' => 'Ed25519', 'kty' => 'OKP', 'x' => $key['x']]]]),
        'headers' => [
            'Content-Type: ' . HEY_BOT_KEY_TYPE,
            // For us: whether the requests carry the signature yet.
            'X-HeyBot-Signing: ' . (heyBotKeyIsKnown($key) ? 'on' : 'off'),
            ...heyBotSign($key, 'sig1', ['"@authority";req' => $host], 'http-message-signatures-directory', 305)
        ]
    ];
}
