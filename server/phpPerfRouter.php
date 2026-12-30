<?php

declare(strict_types=1);

/**
 * Router for the perf baseline and local PHP preview.
 *
 * `php -S 127.0.0.1:4789 -t dist server/phpPerfRouter.php`
 * or `pnpm preview:php` after `pnpm build`.
 *
 * The document root is the production build. `/` and the other public routes
 * hit the same `og/*.php` scripts Apache rewrites to, so the measured HTML is
 * the SSR document, not the bare Vite shell.
 */

$path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?? '/';
$docroot = (string) ($_SERVER['DOCUMENT_ROOT'] ?? '');
$file = $docroot . $path;

/**
 * Production (Apache + Cloudflare) compresses text responses; `php -S` does
 * not. Uncompressed, the lab downloaded 1.7 MB of JavaScript before the first
 * paint where production sends a quarter of that, so every JS-side change was
 * measured against a network cost the real site never pays. Text assets and
 * the PHP documents are gzipped here when the browser accepts it.
 */
$acceptsGzip = str_contains((string) ($_SERVER['HTTP_ACCEPT_ENCODING'] ?? ''), 'gzip');
$compressibleTypes = [
    'css' => 'text/css; charset=utf-8',
    'js' => 'text/javascript; charset=utf-8',
    'json' => 'application/json; charset=utf-8',
    'mjs' => 'text/javascript; charset=utf-8',
    'svg' => 'image/svg+xml',
    'txt' => 'text/plain; charset=utf-8',
    'webmanifest' => 'application/manifest+json',
    'xml' => 'application/xml; charset=utf-8',
];

$compressDocument = static function () use ($acceptsGzip): void {
    if ($acceptsGzip) {
        ob_start('ob_gzhandler');
    }
};

if ($path !== '/' && is_file($file)) {
    $extension = strtolower(pathinfo($file, PATHINFO_EXTENSION));

    // Mirrors the precompressed Brotli rule in public/.htaccess.
    if (
        isset($compressibleTypes[$extension])
        && preg_match('/\bbr\b/', (string) ($_SERVER['HTTP_ACCEPT_ENCODING'] ?? '')) === 1
        && is_file($file . '.br')
    ) {
        header('Content-Type: ' . $compressibleTypes[$extension]);
        header('Content-Encoding: br');
        header('Vary: Accept-Encoding');
        header('Cache-Control: public, max-age=31536000, immutable');
        readfile($file . '.br');

        return true;
    }

    if ($acceptsGzip && isset($compressibleTypes[$extension])) {
        header('Content-Type: ' . $compressibleTypes[$extension]);
        header('Content-Encoding: gzip');
        header('Vary: Accept-Encoding');

        if (str_starts_with($path, '/assets/')) {
            header('Cache-Control: public, max-age=31536000, immutable');
        }

        echo gzencode((string) file_get_contents($file), 6);

        return true;
    }

    return false;
}

if ($path === '/unfurl' || $path === '/unfurl/') {
    $compressDocument();
    require $docroot . '/unfurl.php';

    return true;
}

if ($path === '/shared-lists.json') {
    $compressDocument();
    require $docroot . '/shared-lists.php';

    return true;
}

if ($path === '/.well-known/http-message-signatures-directory') {
    require $docroot . '/bot-keys.php';

    return true;
}

if ($path === '/vitals') {
    require $docroot . '/vitals.php';

    return true;
}

if ($path === '/' || $path === '/index.html') {
    $compressDocument();
    require $docroot . '/og/home.php';

    return true;
}

if (preg_match('#^/u/([^/]+)/?$#', $path, $matches) === 1) {
    $_GET['username'] = $matches[1];
    $compressDocument();
    require $docroot . '/og/profile.php';

    return true;
}

if (
    preg_match('#^/search/?$#', $path) === 1
    && str_contains((string) ($_SERVER['QUERY_STRING'] ?? ''), 'type=posts')
) {
    $compressDocument();
    require $docroot . '/og/stockSearch.php';

    return true;
}

if (preg_match('#^/(how-it-works|terms|privacy|guidelines|support|developer|copyright|premium|referral|user-rewards|social-payment|social-payment/leaderboard|leaderboard|embed|bot)/?$#', $path, $matches) === 1) {
    $_GET['path'] = $matches[1];
    $compressDocument();
    require $docroot . '/og/page.php';

    return true;
}

if (preg_match('#^/g/([A-Za-z0-9][A-Za-z0-9-]{0,59})/?$#', $path, $matches) === 1 && !str_starts_with($matches[1], '0x')) {
    $_GET['slug'] = $matches[1];
    $compressDocument();
    require $docroot . '/og/group.php';

    return true;
}

if (preg_match('#^/topic/([A-Za-z0-9_]{1,50})/?$#', $path, $matches) === 1) {
    $_GET['tag'] = $matches[1];
    $compressDocument();
    require $docroot . '/og/topic.php';

    return true;
}

if (preg_match('#^/community/?$#', $path) === 1) {
    $compressDocument();
    require $docroot . '/og/community.php';

    return true;
}

if (preg_match('#^/(stock|my-community)(?:/([A-Za-z0-9.]+))?/?$#', $path, $matches) === 1) {
    $_GET['route'] = $matches[1];

    if (($matches[2] ?? '') !== '') {
        $_GET['symbol'] = $matches[2];
    }

    $compressDocument();
    require $docroot . '/og/appRoute.php';

    return true;
}

if (preg_match('#^/posts/([A-Za-z0-9]+)/?$#', $path, $matches) === 1) {
    $_GET['slug'] = $matches[1];
    $compressDocument();
    require $docroot . '/og/post.php';

    return true;
}

if (preg_match('#^/g/(0x[a-fA-F0-9]{40})/?$#', $path, $matches) === 1) {
    $_GET['address'] = $matches[1];
    $compressDocument();
    require $docroot . '/og/group.php';

    return true;
}

if (str_starts_with($path, '/assets/')) {
    return false;
}

$routesFile = $docroot . '/og/routes.generated.php';

if (is_file($routesFile)) {
    require_once $routesFile;
}

$routeMatches = function_exists('heySpaRouteMatches') && heySpaRouteMatches($path);

if ($routeMatches) {
    $index = $docroot . '/index.html';

    if (is_file($index)) {
        header('Content-Type: text/html; charset=utf-8');
        $compressDocument();
        readfile($index);

        return true;
    }
}

if ($path !== '/' && !is_file($file) && is_file($docroot . '/og/spa.php')) {
    $compressDocument();
    require $docroot . '/og/spa.php';

    return true;
}

$index = $docroot . '/index.html';

if (is_file($index)) {
    header('Content-Type: text/html; charset=utf-8');
    $compressDocument();
    readfile($index);

    return true;
}

return false;
