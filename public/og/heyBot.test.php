<?php

declare(strict_types=1);

$folder = sys_get_temp_dir() . '/hey-bot-test-' . bin2hex(random_bytes(6));
mkdir($folder, 0700);
putenv("HEY_OG_CACHE_DIR=$folder/cache");
putenv("HEY_BOT_KEY_FILE=$folder/keys/key.php");
putenv('HEY_OG_CACHE_NOW=1000000');

require __DIR__ . '/heyBot.inc.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if (!$ok) {
        fwrite(STDERR, "FAIL: {$message}\n");
        $failed++;
    }
};

// --- robots.txt: whose rules, and which rule ---
$reads = static fn (string $text, string $path): bool => heyBotRobotsAllow(heyBotRobotsParse($text)['rules'], 'https://a.example' . $path);

$everyone = "User-agent: *\nDisallow: /private\nAllow: /private/open\nDisallow:\n";
$assert($reads($everyone, '/') && $reads($everyone, '/private/open/1'), 'the longer rule wins');
$assert(!$reads($everyone, '/private') && !$reads($everyone, '/private-notes?x=1'), 'a rule covers what starts with it');
$assert($reads("User-agent: *\nDisallow: /a\nAllow: /a", '/a'), 'between equals the one that allows');
$assert($reads('', '/x') && $reads('<!doctype html><p>User-agent', '/x') && $reads("Disallow: /", '/x'), 'no group, no rules');

$own = "\xEF\xBB\xBFUser-Agent: Other\r\nUser-agent : HeyBot/1.0 # us\r\nDisallow: /us\r\n\r\nUser-agent: *\r\nDisallow: /\r\nUser-agent: heybot\r\nDisallow: /too";
$assert($reads($own, '/x') && !$reads($own, '/us') && !$reads($own, '/too'), 'all of its own groups, and only those');
$assert(!$reads("User-agent: HeyBotany\nAllow: /\nUser-agent: *\nDisallow: /", '/x'), 'a longer name is somebody else');
$assert(!$reads("User-agent: Slow\nCrawl-delay: 5\nUser-agent: *\nSitemap: https://a.example/s.xml\nDisallow: /", '/x'), 'a sitemap line does not end the names');
$assert(heyBotRobotsParse("User-agent: *\nCrawl-delay: 2.5\nUser-agent: Bad\nDisallow: /") === ['delay' => 3, 'rules' => []], 'a pause belongs to its own group');

$assert(!$reads("User-agent: *\nContent-Signal: search=yes, use=immediate\nAllow: /", '/x'), 'a site that lets nothing be kept has no card');
$assert($reads("User-agent: *\nContent-Signal: search=yes,ai-train=no,use=reference\nAllow: /", '/x'), 'an excerpt with a link back is what a card is');
$assert($reads("User-agent: Other\nContent-Signal: use=immediate\nUser-agent: *\nAllow: /", '/x'), 'somebody else’s signal');

$stars = "User-agent: *\nDisallow: /*.pdf$\nDisallow: /*?session=\nDisallow: /a*b*c$\nDisallow: /only$";
$assert(!$reads($stars, '/x/y.pdf') && $reads($stars, '/x/y.pdf?v=1') && $reads($stars, '/y.pdfx'), 'an end marker');
$assert(!$reads($stars, '/p?session=1') && $reads($stars, '/p?s=1'), 'a wildcard before a query');
$assert(!$reads($stars, '/a-b-c') && !$reads($stars, '/abc/bc') && $reads($stars, '/abcd') && $reads($stars, '/acb'), 'several wildcards');
$assert(!$reads($stars, '/only') && $reads($stars, '/only/x'), 'exactly one page');
$assert(!$reads("User-agent: *\nDisallow: /ü%7ea/%2f", '/%C3%BC~%61/%2F1'), 'one spelling for one address');

$started = microtime(true);
$reads("User-agent: *\nDisallow: /" . str_repeat('*a', 4000) . "b\nDisallow: /" . str_repeat(' ', 400000) . "x\n", '/' . str_repeat('a', 2000));
$assert(microtime(true) - $started < 1, 'a hostile robots.txt costs no time');

// --- addresses ---
$assert(heyBotAddress('HTTPS://A.Example/x/../b/./ü?q=1 2#top') === 'https://a.example/b/%C3%BC?q=1%202', 'an address as it goes out');
$assert(heyBotAddress('https://a.example') === 'https://a.example/' && heyBotAddress('https://') === '', 'no path, no host');
$from = 'https://a.example/x/y?z=1';
$assert(heyBotResolve($from, '/style') === 'https://a.example/style', 'a path');
$assert(heyBotResolve($from, '?q=2') === 'https://a.example/x/y?q=2', 'only a query');
$assert(heyBotResolve($from, 'k/') === 'https://a.example/x/k/' && heyBotResolve($from, '../k') === 'https://a.example/k', 'a neighbour');
$assert(heyBotResolve($from, '//b.example/k#f') === 'https://b.example/k', 'another host');
$assert(heyBotSend('http://127.0.0.1/', [], 1000)['error'] === 'address', 'this machine is not read');
$assert(heyBotSend('http://169.254.169.254/latest/', [], 1000)['error'] === 'address', 'nor the host’s own address');
$assert(heyBotSend('ftp://a.example/', [], 1000)['error'] === 'address', 'nor anything but the web');

// --- a request, on a web that is a list ---
$log = [];
$web = [];
$send = static function (string $url, array $headers, int $milliseconds, string $types) use (&$log, &$web): array {
    $log[] = ['headers' => $headers, 'url' => $url];
    $page = $web[$url] ?? ['status' => 404];
    $isMoved = isset($page['location']);

    return $page + ['body' => '', 'error' => '', 'location' => '', 'status' => $isMoved ? 301 : 200, 'type' => 'text/html'];
};
$get = static function (string $url) use (&$log, $send): array {
    $log = [];

    return heyBotGet($url, 3, send: $send) + ['asked' => array_column($log, 'url')];
};

$web = ['https://one.example/a' => ['body' => 'A']];
$first = $get('https://one.example/a');
$assert($first['body'] === 'A' && $first['asked'] === ['https://one.example/robots.txt', 'https://one.example/a'], 'robots.txt comes first');
$assert($get('https://one.example/b')['asked'] === ['https://one.example/b'], 'and is read once a day');

$web = [
    'https://shut.example/robots.txt' => ['body' => "User-agent: HeyBot\nDisallow: /"],
    'https://short.example/s' => ['location' => 'https://shut.example/page'],
    'https://shut.example/page' => ['body' => 'secret']
];
$shut = $get('https://shut.example/page');
$assert($shut['error'] === 'robots' && $shut['asked'] === ['https://shut.example/robots.txt'], 'a closed page is not opened');
$around = $get('https://short.example/s');
$assert($around['error'] === 'robots' && $around['body'] === '' && !in_array('https://shut.example/page', $around['asked'], true), 'nor through a short link');

$web = [
    'https://two.example/robots.txt' => ['location' => 'https://www.two.example/robots.txt'],
    'https://www.two.example/robots.txt' => ['body' => "User-agent: *\nDisallow: /x"],
    'https://two.example/a' => ['location' => 'https://www.two.example/a'],
    'https://www.two.example/a' => ['body' => 'A']
];
$two = $get('https://two.example/a');
$assert($two['body'] === 'A' && $two['url'] === 'https://www.two.example/a' && count($two['asked']) === 4, 'two names with one robots.txt read it once');
$assert($get('https://www.two.example/x')['error'] === 'robots' && $get('https://two.example/x')['error'] === 'robots', 'which holds for both');

foreach ([500, 503, 429] as $status) {
    $web = ["https://down$status.example/robots.txt" => ['status' => $status]];
    $down = $get("https://down$status.example/a");
    $assert($down['error'] === 'network' && count($down['asked']) === 1, "a robots.txt that answers $status is a no for now");
}

$web = ['https://slow.example/robots.txt' => ['error' => 'timeout', 'status' => 0]];
$assert($get('https://slow.example/a')['error'] === 'timeout' && $get('https://slow.example/a')['asked'] === [], 'nor is a slow one asked again at once');
$web = [];
putenv('HEY_OG_CACHE_NOW=1000200');
$assert($get('https://slow.example/a')['asked'] === ['https://slow.example/robots.txt', 'https://slow.example/a'], 'but in three minutes');
$web = ['https://none.example/robots.txt' => ['status' => 403], 'https://none.example/a' => ['body' => 'A']];
$assert($get('https://none.example/a')['body'] === 'A', 'a site without robots.txt has no rules');

$web = ['https://loop.example/a' => ['location' => '/a']];
$loop = $get('https://loop.example/a');
$assert($loop['error'] === 'redirects' && count($loop['asked']) === 7, 'five redirects are enough');
$web = ['https://odd.example/a' => ['location' => 'javascript:alert(1)']];
$odd = $get('https://odd.example/a');
$assert($odd['error'] === 'address' && count($odd['asked']) === 2 && $get('')['error'] === 'address', 'a redirect to nowhere');

$web = ['https://rest.example/robots.txt' => ['body' => "User-agent: *\nCrawl-delay: 10"], 'https://rest.example/a' => ['location' => '/b']];
$assert($get('https://rest.example/a')['error'] === '', 'a redirect belongs to the same read');
$assert($get('https://rest.example/c')['error'] === 'later', 'the next page waits for the pause');
putenv('HEY_OG_CACHE_NOW=1000211');
$assert($get('https://rest.example/c')['error'] === '', 'and is read after it');

// --- the signature ---
$assert(heyBotKey() === null && heyBotSignature('https://a.example/') === [], 'no key, no signature');
$assert(heyBotKeyDirectory('hey.xyz', false) === null && !is_dir("$folder/keys"), 'a look does not make one');

$parse = static function (array $headers): array {
    $out = [];

    foreach ($headers as $header) {
        [$name, $value] = explode(': ', $header, 2);
        $out[$name] = $value;
    }

    return $out;
};
$directory = heyBotKeyDirectory('hey.xyz', true) ?? ['body' => '', 'headers' => []];
$public = json_decode($directory['body'], true)['keys'][0] ?? [];
$x = sodium_base642bin((string) ($public['x'] ?? ''), SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING);
$checks = static function (array $headers, string $label, string $message) use ($x): bool {
    $input = substr($headers['Signature-Input'], strlen($label) + 1);
    $signature = base64_decode(substr($headers['Signature'], strlen($label) + 2, -1), true);

    return is_string($signature) && sodium_crypto_sign_verify_detached($signature, "$message\"@signature-params\": $input", $x);
};
$shown = $parse($directory['headers']);
$assert(array_keys($public) === ['crv', 'kty', 'x'] && strlen($x) === 32, 'the public half and nothing else');
$assert($shown['Content-Type'] === HEY_BOT_KEY_TYPE, 'the directory’s own type');
$assert($checks($shown, 'sig1', "\"@authority\";req: hey.xyz\n"), 'the directory is signed for its host');
$assert(str_contains($shown['Signature-Input'], ';tag="http-message-signatures-directory"'), 'as a directory');
$assert((fileperms("$folder/keys/key.php") & 0777) === 0600 && (fileperms("$folder/keys") & 0777) === 0700, 'nobody else reads the key');
$assert(shell_exec('php ' . escapeshellarg("$folder/keys/key.php")) === null, 'a served key file prints nothing');
$assert((heyBotKeyDirectory('hey.xyz', true)['body'] ?? '') === $directory['body'], 'one key, not one per question');

// An unknown signature is worse than none: Cloudflare turns it away.
$key = heyBotKey() ?? [];
$web = [HEY_BOT_SIGNATURE_TEST => ['status' => 401]];
$assert(heyBotSignature('https://a.example/') === [] && $shown['X-HeyBot-Signing'] === 'off', 'not before the key is approved');
heyBotAskAboutKey($key, $send);
$assert(count($log) > 0 && $checks($parse(end($log)['headers']), 'sig2', "\"@authority\": crawltest.com\n\"signature-agent\": \"https://hey.xyz\"\n"), 'the question itself is signed');
$assert(heyBotSignature('https://a.example/') === [], 'a no');
$web = [HEY_BOT_SIGNATURE_TEST => ['status' => 200]];
heyBotAskAboutKey($key, $send);
$assert(count(heyBotSignature('https://a.example/')) === 3, 'a yes turns signing on');
$web = [HEY_BOT_SIGNATURE_TEST => ['error' => 'timeout', 'status' => 0]];
heyBotAskAboutKey($key, $send);
$assert(count(heyBotSignature('https://a.example/')) === 3, 'no answer changes nothing');

$signed = $parse(heyBotSignature('https://www.B.example/x?y=1'));
$assert($checks($signed, 'sig2', "\"@authority\": www.b.example\n\"signature-agent\": \"https://hey.xyz\"\n"), 'a request is signed for the host it goes to');
$assert($signed['Signature-Agent'] === '"https://hey.xyz"', 'and says where the key is');
preg_match('/^sig2=\("@authority" "signature-agent"\);created=(\d+);expires=(\d+);keyid="([\w-]{43})";alg="ed25519";nonce="[\w+\/]{86}==";tag="web-bot-auth"$/', $signed['Signature-Input'], $parts);
$assert(count($parts) === 4 && $parts[1] <= time() && $parts[2] >= time() + 30 && $parts[2] <= time() + 90, 'for a minute');
$assert(($parts[3] ?? '') === (heyBotKey()['id'] ?? null), 'under the key’s own name');

$web = ['https://three.example/a' => ['location' => 'https://four.example/a']];
$get('https://three.example/a');
$hosts = array_map(static fn (array $request): bool => $checks(
    $parse($request['headers']),
    'sig2',
    '"@authority": ' . parse_url($request['url'], PHP_URL_HOST) . "\n\"signature-agent\": \"https://hey.xyz\"\n"
), $log);
$assert($hosts === [true, true, true, true], 'every hop has a signature of its own');

// RFC 8037, appendix A.3, by way of Cloudflare's documentation.
$assert(
    heyBotBase64Url(hash('sha256', '{"crv":"Ed25519","kty":"OKP","x":"JrQLj5P_89iXES9-vFgrIy29clF9CC_oPPsw3c5D0bs"}', true))
        === 'poqkLGiymh_W0uP6PZFw-dvez3QJT5SolqXBCW38r0U',
    'the published thumbprint'
);

// --- https://hey.xyz/bot shows site owners what is really sent ---
$page = (string) file_get_contents(dirname(__DIR__, 2) . '/src/components/Pages/Bot.tsx');
$copy = (string) file_get_contents(__DIR__ . '/staticPages.inc.php');

foreach ([HEY_BOT_USER_AGENT, HEY_API_USER_AGENT, '/.well-known/http-message-signatures-directory'] as $shownThere) {
    $assert(str_contains($page, $shownThere) && str_contains($copy, $shownThere), "the page names {$shownThere}");
}

file_put_contents("$folder/keys/key.php", '<?php return "broken";');
$assert(heyBotKey() === null && heyBotKey(true) === null, 'a broken key is not replaced behind anyone’s back');

foreach (new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator($folder, FilesystemIterator::SKIP_DOTS),
    RecursiveIteratorIterator::CHILD_FIRST
) as $entry) {
    $entry->isDir() ? rmdir((string) $entry) : unlink((string) $entry);
}

rmdir($folder);

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

fwrite(STDOUT, "heyBot tests passed\n");
