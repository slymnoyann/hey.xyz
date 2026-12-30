<?php

declare(strict_types=1);

/**
 * Router for `php -S` in development and preview.
 *
 * Production maps `/stocks` onto `public/stocks.php` with Apache, so the dev
 * server has to reach the same script at the same path or the two disagree
 * again. Anything else returns `false`, which hands the request back to the
 * built-in static server and leaves Vite's own middlewares untouched.
 *
 * PHP is the only implementation: the Node duplicate that used to answer this
 * route in dev drifted from the PHP one and produced a chart that only broke on
 * the deployed site.
 */

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?? '/';

if (preg_match('#^/stocks/?$#', $path) === 1) {
    require __DIR__ . '/../public/stocks.php';

    return true;
}

if (preg_match('#^/stock-logo/([A-Za-z0-9][A-Za-z0-9.-]{0,15})\.png$#', $path, $matches) === 1) {
    $_GET['symbol'] = $matches[1];
    require __DIR__ . '/../public/stock-logo.php';

    return true;
}

if (preg_match('#^/api/chat/attachments/([0-9a-f-]{36})$#', $path, $matches) === 1) {
    $_GET['action'] = 'attachments';
    $_GET['upload'] = $matches[1];
    require __DIR__ . '/../public/chat.php';

    return true;
}

if (preg_match('#^/api/chat/(accept|download-file|ignore|login|logout|prepare-file|receive-file|send|thread|threads)$#', $path, $matches) === 1) {
    $_GET['action'] = $matches[1];
    require __DIR__ . '/../public/chat.php';

    return true;
}

if (preg_match('#^/stocks-sitemap/?$#', $path) === 1) {
    require __DIR__ . '/../public/stocks-sitemap.php';

    return true;
}

return false;
