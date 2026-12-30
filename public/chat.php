<?php

declare(strict_types=1);

/**
 * Same-origin bridge to the hosted lens-simplex inbox (`/api/chat/<action>`).
 *
 * The inbox only answers its own origin and keeps its session in a
 * `SameSite=Strict` cookie, so the browser cannot call it from hey.xyz. This
 * script makes the call server-side instead:
 *
 * - Only same-origin JSON POSTs are accepted, and only the actions Hey uses.
 *   The one exception is an attachment upload: a same-origin `PUT` of the
 *   raw file bytes to `/api/chat/attachments/<uploadId>`, at most 25 MiB,
 *   streamed through without being kept.
 * - `download-file` answers with the attachment's bytes, passed through as
 *   an opaque download.
 * - The upstream URL is pinned; requests carry fresh headers and never follow
 *   redirects.
 * - The Lens access token is forwarded for `login` only. Every other action is
 *   authorized by the inbox's own `orb_chat_<port>` session cookie, which is
 *   re-issued host-only on `/api/chat` and is the only cookie sent upstream.
 * - Nothing is cached or logged: bodies and credentials stay out of logs.
 */

ini_set('display_errors', '0');
ini_set('log_errors', '1');

const CHAT_UPSTREAM_BASE = 'https://chat.example.com/v1/web-dm/';
const CHAT_ACTIONS = [
    'accept',
    'download-file',
    'ignore',
    'login',
    'logout',
    'prepare-file',
    'receive-file',
    'send',
    'thread',
    'threads'
];
/** The raw-bytes upload that follows `prepare-file`. */
const CHAT_UPLOAD_ACTION = 'attachments';
const CHAT_UPLOAD_ID_PATTERN = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/';
const CHAT_ACCOUNT_PATTERN = '/^0x[0-9a-f]{40}$/';
/** The inbox's own attachment ceiling (`MAX_SIMPLEX_ATTACHMENT_BYTES`). */
const CHAT_MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
const CHAT_ATTACHMENT_TIMEOUT_SECONDS = 120;
const CHAT_COOKIE_PATTERN = '/^orb_chat_\d{1,5}$/';
const CHAT_COOKIE_VALUE_PATTERN = '/^[a-f0-9]{64}$/';
const CHAT_MAX_BODY_BYTES = 65536;
const CHAT_TIMEOUT_SECONDS = 30;

function chatSendJson(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

function chatFail(int $status): never
{
    chatSendJson($status, ['status' => 'FAILED']);
}

/**
 * The host the browser addressed. `php -S` sits behind the Vite dev proxy,
 * which rewrites `Host` and passes the original in `X-Forwarded-Host`; Apache
 * receives the real `Host` and never trusts the forwarded one.
 */
function chatRequestHost(): string
{
    if (PHP_SAPI === 'cli-server') {
        $forwarded = trim((string) ($_SERVER['HTTP_X_FORWARDED_HOST'] ?? ''));

        if ($forwarded !== '') {
            return strtolower($forwarded);
        }
    }

    return strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
}

function chatIsSameOrigin(): bool
{
    $fetchSite = strtolower((string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? ''));

    if ($fetchSite !== '' && $fetchSite !== 'same-origin') {
        return false;
    }

    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    $parts = parse_url($origin);

    if (!is_array($parts) || !isset($parts['scheme'], $parts['host'])) {
        return false;
    }

    $originHost = strtolower($parts['host']) . (isset($parts['port']) ? ':' . $parts['port'] : '');

    return $originHost === chatRequestHost();
}

/** The one upstream session cookie this browser holds, as [name, value]. */
function chatSessionCookie(): ?array
{
    foreach ($_COOKIE as $name => $value) {
        if (
            is_string($name) && is_string($value)
            && preg_match(CHAT_COOKIE_PATTERN, $name) === 1
            && preg_match(CHAT_COOKIE_VALUE_PATTERN, $value) === 1
        ) {
            return [$name, $value];
        }
    }

    return null;
}

/**
 * Re-issues the upstream session cookie host-only on `/api/chat`, keeping its
 * name and value. A removal (empty value, past expiry or `Max-Age=0`) clears it.
 */
function chatBridgeSetCookie(string $header): void
{
    $segments = array_map('trim', explode(';', $header));
    $pair = explode('=', (string) array_shift($segments), 2);
    $name = trim($pair[0]);
    $value = trim($pair[1] ?? '');

    if (preg_match(CHAT_COOKIE_PATTERN, $name) !== 1) {
        return;
    }

    $removal = $value === '';
    $lifetime = '';

    foreach ($segments as $segment) {
        $attribute = explode('=', $segment, 2);
        $key = strtolower(trim($attribute[0]));
        $attributeValue = trim($attribute[1] ?? '');

        if ($key === 'max-age' && preg_match('/^-?\d+$/', $attributeValue) === 1) {
            $removal = $removal || (int) $attributeValue <= 0;
            $lifetime = '; Max-Age=' . max(0, (int) $attributeValue);
        } elseif ($key === 'expires') {
            $expires = strtotime($attributeValue);
            $removal = $removal || ($expires !== false && $expires <= time());
        }
    }

    if ($removal) {
        header("Set-Cookie: {$name}=; Path=/api/chat; Max-Age=0; HttpOnly; Secure; SameSite=Strict", false);
        return;
    }

    if (preg_match(CHAT_COOKIE_VALUE_PATTERN, $value) !== 1) {
        return;
    }

    header("Set-Cookie: {$name}={$value}; Path=/api/chat{$lifetime}; HttpOnly; Secure; SameSite=Strict", false);
}

if (PHP_SAPI !== 'cli') {
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
}

/** The account the browser says it acts for; the inbox checks it against the session. */
function chatAccountHeader(): ?string
{
    $account = strtolower(trim((string) ($_SERVER['HTTP_X_ORB_ACCOUNT'] ?? '')));

    return preg_match(CHAT_ACCOUNT_PATTERN, $account) === 1 ? $account : null;
}

/** Streams an attachment's bytes to the inbox. Never returns. */
function chatUploadAttachment(): never
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'PUT') {
        header('Allow: PUT');
        chatFail(405);
    }

    $uploadId = strtolower((string) ($_GET['upload'] ?? ''));
    $contentType = strtolower(trim(explode(';', (string) ($_SERVER['CONTENT_TYPE'] ?? ''))[0]));
    $account = chatAccountHeader();
    $session = chatSessionCookie();
    $declared = (string) ($_SERVER['CONTENT_LENGTH'] ?? '');

    if (preg_match(CHAT_UPLOAD_ID_PATTERN, $uploadId) !== 1) {
        chatFail(404);
    }

    if ($contentType !== 'application/octet-stream' || !chatIsSameOrigin() || $account === null) {
        chatFail(403);
    }

    if ($session === null) {
        chatFail(401);
    }

    if (preg_match('/^[1-9]\d{0,8}$/', $declared) !== 1) {
        chatFail(411);
    }

    $size = (int) $declared;

    if ($size > CHAT_MAX_ATTACHMENT_BYTES) {
        chatFail(413);
    }

    $input = fopen('php://input', 'rb');

    if ($input === false) {
        chatFail(400);
    }

    $curl = curl_init(CHAT_UPSTREAM_BASE . CHAT_UPLOAD_ACTION . '/' . $uploadId);
    curl_setopt_array($curl, [
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/octet-stream',
            'Accept: application/json',
            'Expect:',
            'X-Orb-Account: ' . $account,
            'Cookie: ' . $session[0] . '=' . $session[1]
        ],
        CURLOPT_INFILE => $input,
        CURLOPT_INFILESIZE => $size,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => CHAT_ATTACHMENT_TIMEOUT_SECONDS,
        CURLOPT_UPLOAD => true
    ]);

    $response = curl_exec($curl);
    $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    fclose($input);

    if ($response === false || $status === 0 || ($status >= 300 && $status < 400)) {
        chatFail(502);
    }

    $decoded = json_decode((string) $response, true);
    chatSendJson($status, is_array($decoded) ? $decoded : ['status' => $status < 300 ? 'SUCCESS' : 'FAILED']);
}

$action = (string) ($_GET['action'] ?? '');

if ($action === CHAT_UPLOAD_ACTION) {
    chatUploadAttachment();
}

if (!in_array($action, CHAT_ACTIONS, true)) {
    chatFail(404);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    chatFail(405);
}

$contentType = strtolower(trim(explode(';', (string) ($_SERVER['CONTENT_TYPE'] ?? ''))[0]));

if ($contentType !== 'application/json' || !chatIsSameOrigin()) {
    chatFail(403);
}

$body = file_get_contents('php://input', false, null, 0, CHAT_MAX_BODY_BYTES + 1);

if ($body === false || strlen($body) > CHAT_MAX_BODY_BYTES) {
    chatFail(413);
}

if ($body === '') {
    $body = '{}';
}

json_decode($body);

if (json_last_error() !== JSON_ERROR_NONE) {
    chatFail(400);
}

$headers = ['Content-Type: application/json', 'Accept: application/json'];

if ($action === 'login') {
    // Apache hides `Authorization` from PHP; `.htaccess` passes it on as an
    // environment variable, which a rewrite renames with `REDIRECT_`.
    $authorization = (string) (
        $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? ''
    );

    if (preg_match('/^Bearer [A-Za-z0-9._~+\/=-]{1,16384}$/', $authorization) !== 1) {
        chatFail(401);
    }

    $headers[] = 'Authorization: ' . $authorization;
}

$session = chatSessionCookie();

// Every Hey sign-out ends the inbox session; most browsers never opened one.
if ($action === 'logout' && $session === null) {
    chatSendJson(200, ['status' => 'SUCCESS', 'data' => null]);
}

if ($session !== null) {
    $headers[] = 'Cookie: ' . $session[0] . '=' . $session[1];
}

$account = chatAccountHeader();

if ($account !== null) {
    $headers[] = 'X-Orb-Account: ' . $account;
}

$isDownload = $action === 'download-file';
$upstreamSetCookies = [];
$upstreamType = '';
$curl = curl_init(CHAT_UPSTREAM_BASE . $action);
curl_setopt_array($curl, [
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_HEADERFUNCTION => static function ($handle, string $line) use (&$upstreamSetCookies, &$upstreamType): int {
        if (stripos($line, 'set-cookie:') === 0) {
            $upstreamSetCookies[] = trim(substr($line, strlen('set-cookie:')));
        } elseif (stripos($line, 'content-type:') === 0) {
            $upstreamType = strtolower(trim(substr($line, strlen('content-type:'))));
        }

        return strlen($line);
    },
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $body,
    CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_MAXFILESIZE => CHAT_MAX_ATTACHMENT_BYTES + CHAT_MAX_BODY_BYTES,
    CURLOPT_TIMEOUT => $isDownload ? CHAT_ATTACHMENT_TIMEOUT_SECONDS : CHAT_TIMEOUT_SECONDS
]);

$response = curl_exec($curl);
$status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);

if ($response === false || $status === 0) {
    chatFail(502);
}

if ($status >= 300 && $status < 400) {
    chatFail(502);
}

foreach ($upstreamSetCookies as $setCookie) {
    chatBridgeSetCookie($setCookie);
}

// A finished download is the file itself; never let the browser sniff or
// render it as a page.
if ($isDownload && $status === 200 && !str_starts_with($upstreamType, 'application/json')) {
    http_response_code(200);
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment');
    header("Content-Security-Policy: default-src 'none'; sandbox");
    echo $response;
    exit;
}

http_response_code($status);
header('Content-Type: application/json; charset=utf-8');

$decoded = json_decode((string) $response, true);
echo is_array($decoded) ? json_encode($decoded, JSON_UNESCAPED_SLASHES) : json_encode(['status' => 'FAILED']);
