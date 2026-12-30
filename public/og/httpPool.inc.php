<?php

declare(strict_types=1);

/**
 * The network side of one page render.
 *
 * Every question used to wait for the answer before it, each over a new TLS
 * connection: up to nine in a row for a post nobody had opened lately, two
 * seconds before the first byte. All requests of a render now share one pool.
 * A connection stays open for the next question to the same host, and a
 * question whose input is already known can be asked early (`heyOgHttpStart`):
 * it travels while the render waits for something else, and is collected where
 * it was always read (`heyOgHttpRead`).
 *
 * Asking early is never more than that. The reader still decides what an error
 * means, and a question nobody collects simply ends with the render.
 */

/** @return array{done: array<int, int>, multi: ?CurlMultiHandle, open: array<string, CurlHandle>} */
function &heyOgHttpPool(): array
{
    static $pool = ['done' => [], 'multi' => null, 'open' => []];

    return $pool;
}

/** False on a host without ext-curl, or with curl_multi switched off: nothing starts early there. */
function heyOgHttpCanOverlap(): bool
{
    return function_exists('curl_init')
        && function_exists('curl_multi_init')
        && function_exists('curl_multi_exec');
}

/** The same question gives the same key, so an early one is found again. */
function heyOgHttpKey(string $url, string $payload): string
{
    return md5($url . "\0" . $payload);
}

/** Moves every open request forward. False when none is left running. */
function heyOgHttpTurn(): bool
{
    $pool = &heyOgHttpPool();

    if (!$pool['multi'] instanceof CurlMultiHandle) {
        return false;
    }

    $running = 0;
    $status = curl_multi_exec($pool['multi'], $running);

    while (($message = curl_multi_info_read($pool['multi'])) !== false) {
        $pool['done'][spl_object_id($message['handle'])] = (int) $message['result'];
    }

    return $status === CURLM_OK && $running > 0;
}

/** @param array<int, mixed> $options curl options of the request */
function heyOgHttpStart(string $key, string $url, array $options): void
{
    $pool = &heyOgHttpPool();

    if (isset($pool['open'][$key]) || !heyOgHttpCanOverlap()) {
        return;
    }

    $handle = curl_init($url);

    if ($handle === false) {
        return;
    }

    curl_setopt_array($handle, $options);
    $pool['multi'] ??= curl_multi_init();

    if (curl_multi_add_handle($pool['multi'], $handle) !== CURLM_OK) {
        return;
    }

    $pool['open'][$key] = $handle;
    heyOgHttpTurn();
}

/**
 * @param array<int, mixed> $options curl options of the request
 * @return array{body: string|false, errno: int, error: string, status: int}
 */
function heyOgHttpReadAlone(string $url, array $options): array
{
    $handle = curl_init($url);

    if ($handle === false) {
        return ['body' => false, 'errno' => CURLE_FAILED_INIT, 'error' => 'curl_init', 'status' => 0];
    }

    curl_setopt_array($handle, $options);
    $body = curl_exec($handle);

    return [
        'body' => is_string($body) ? $body : false,
        'errno' => curl_errno($handle),
        'error' => curl_error($handle),
        'status' => (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE)
    ];
}

/**
 * The answer to a question, whether it was asked early or only now. While this
 * waits, every other open request moves forward too.
 *
 * @param array<int, mixed> $options curl options of the request
 * @return array{body: string|false, errno: int, error: string, status: int}
 */
function heyOgHttpRead(string $key, string $url, array $options): array
{
    heyOgHttpStart($key, $url, $options);
    $pool = &heyOgHttpPool();
    $handle = $pool['open'][$key] ?? null;

    if (!$handle instanceof CurlHandle) {
        return heyOgHttpReadAlone($url, $options);
    }

    $id = spl_object_id($handle);

    while (!isset($pool['done'][$id])) {
        $isRunning = heyOgHttpTurn();

        if (isset($pool['done'][$id])) {
            break;
        }

        if (!$isRunning) {
            $pool['done'][$id] = CURLE_GOT_NOTHING;
            break;
        }

        // -1: curl has no socket to wait on yet (a name lookup).
        if (curl_multi_select($pool['multi'], 0.2) === -1) {
            usleep(1000);
        }
    }

    $errno = $pool['done'][$id];
    $error = curl_error($handle);
    $body = curl_multi_getcontent($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    curl_multi_remove_handle($pool['multi'], $handle);
    unset($pool['done'][$id], $pool['open'][$key]);

    return [
        'body' => $errno === CURLE_OK && is_string($body) ? $body : false,
        'errno' => $errno,
        'error' => $errno !== CURLE_OK && $error === '' ? (string) curl_strerror($errno) : $error,
        'status' => $status
    ];
}

/**
 * A small JSON question to Supabase or the Lens RPC. GET without a `body`.
 *
 * @param array{body?: string, headers: list<string>, timeout: int, url: string} $request
 * @return array{key: string, options: array<int, mixed>}
 */
function heyOgSideRequest(array $request): array
{
    $body = $request['body'] ?? null;
    $options = [
        CURLOPT_CONNECTTIMEOUT => $request['timeout'],
        CURLOPT_ENCODING => '',
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HTTPHEADER => $request['headers'],
        // The host's IPv6 route is broken (see heyLensCurlOptions).
        CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => $request['timeout']
    ];

    if ($body !== null) {
        $options[CURLOPT_POST] = true;
        $options[CURLOPT_POSTFIELDS] = $body;
    }

    return ['key' => heyOgHttpKey($request['url'], (string) $body), 'options' => $options];
}

/** @param array{body?: string, headers: list<string>, timeout: int, url: string} $request */
function heyOgSideStart(array $request): void
{
    if (!heyOgHttpCanOverlap()) {
        return;
    }

    ['key' => $key, 'options' => $options] = heyOgSideRequest($request);
    heyOgHttpStart($key, $request['url'], $options);
}

/**
 * The body of a 2xx answer, otherwise null.
 *
 * @param array{body?: string, headers: list<string>, timeout: int, url: string} $request
 */
function heyOgSideRead(array $request): ?string
{
    heyOgSqliteReleaseAll();

    if (heyOgHttpCanOverlap()) {
        ['key' => $key, 'options' => $options] = heyOgSideRequest($request);
        $answer = heyOgHttpRead($key, $request['url'], $options);

        return is_string($answer['body']) && $answer['status'] >= 200 && $answer['status'] < 300
            ? $answer['body']
            : null;
    }

    $http = [
        'header' => implode("\r\n", $request['headers']) . "\r\n",
        'method' => isset($request['body']) ? 'POST' : 'GET',
        'timeout' => $request['timeout']
    ];

    if (isset($request['body'])) {
        $http['content'] = $request['body'];
    }

    // Without `ignore_errors` an error status reads as false.
    $raw = @file_get_contents($request['url'], false, stream_context_create(['http' => $http]));

    return is_string($raw) ? $raw : null;
}
