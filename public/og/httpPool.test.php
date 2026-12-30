<?php

declare(strict_types=1);

/**
 * Runs the pool against a real local server that answers slowly, so the test
 * proves the requests travel together and not only that the code runs.
 */
putenv('HEY_OG_CACHE_DIR=' . sys_get_temp_dir() . '/hey-http-pool-' . getmypid());

require __DIR__ . '/diskCache.inc.php';
require __DIR__ . '/httpPool.inc.php';

const ANSWER_MS = 300;

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

if (!heyOgHttpCanOverlap()) {
    echo "ok httpPool (skipped: no curl_multi)\n";
    exit(0);
}

$router = tempnam(sys_get_temp_dir(), 'hey-pool-router');
file_put_contents($router, '<?php
usleep(' . (ANSWER_MS * 1000) . ');
if ($_SERVER["REQUEST_URI"] === "/broken") { http_response_code(500); echo "no"; return true; }
echo json_encode(["path" => $_SERVER["REQUEST_URI"], "body" => file_get_contents("php://input")]);
return true;');

// One server per request: the built-in one answers a single request at a time,
// and its worker processes outlive it.
$firstPort = 20000 + getmypid() % 20000;
$ports = [$firstPort, $firstPort + 1, $firstPort + 2];
$servers = [];

foreach ($ports as $port) {
    $servers[] = proc_open(
        [PHP_BINARY, '-S', "127.0.0.1:{$port}", $router],
        [1 => ['file', '/dev/null', 'w'], 2 => ['file', '/dev/null', 'w']],
        $pipes
    );

    for ($try = 0; $try < 100; $try++) {
        $socket = @fsockopen('127.0.0.1', $port, $errno, $error, 0.1);

        if ($socket !== false) {
            fclose($socket);
            break;
        }

        usleep(50_000);
    }
}

$request = static fn (int $server, string $path, ?string $body = null, int $timeout = 5): array =>
    ['headers' => ['Accept: application/json'], 'timeout' => $timeout, 'url' => "http://127.0.0.1:{$ports[$server]}{$path}"]
        + ($body === null ? [] : ['body' => $body]);
$elapsed = static fn (float $from): float => (microtime(true) - $from) * 1000;

$from = microtime(true);
heyOgSideStart($request(0, '/one'));
heyOgSideStart($request(1, '/two', '{"q":2}'));
$starting = $elapsed($from);
$three = heyOgSideRead($request(2, '/three'));
$two = heyOgSideRead($request(1, '/two', '{"q":2}'));
$one = heyOgSideRead($request(0, '/one'));
$together = $elapsed($from);

$assert($starting < ANSWER_MS / 2, "starting a request does not wait for its answer ({$starting} ms)");
$assert($together < ANSWER_MS * 2.5, "three requests take the time of one, not of three ({$together} ms)");
$assert(json_decode((string) $one, true) === ['path' => '/one', 'body' => ''], 'an early GET keeps its own answer');
$assert(json_decode((string) $two, true) === ['path' => '/two', 'body' => '{"q":2}'], 'an early POST keeps its body and answer');
$assert(json_decode((string) $three, true)['path'] === '/three', 'a request asked only now works as before');
$assert(heyOgHttpPool()['open'] === [] && heyOgHttpPool()['done'] === [], 'collected requests leave the pool');

$from = microtime(true);
$again = heyOgSideRead($request(0, '/one'));
$assert($again === $one && $elapsed($from) >= ANSWER_MS * 0.9, 'an answer is handed out once, then asked again');

$assert(heyOgSideRead($request(0, '/broken')) === null, 'an error status is no answer');

foreach ($servers as $server) {
    proc_terminate($server);
    proc_close($server);
}

$gone = $request(0, '/one', null, 1);
['key' => $key, 'options' => $options] = heyOgSideRequest($gone);
$refused = heyOgHttpRead($key, $gone['url'], $options);
$assert($refused['body'] === false && $refused['errno'] === CURLE_COULDNT_CONNECT, 'a refused connection reports its curl error');
$assert($refused['error'] !== '', 'and says why');
$assert(heyOgSideRead($gone) === null, 'and is no answer');

unlink($router);

if ($failed > 0) {
    exit(1);
}

echo "ok httpPool\n";
