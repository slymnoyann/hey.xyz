<?php

declare(strict_types=1);

/**
 * Dev entry used by the Vite middleware. Production keeps using public/unfurl.php
 * through Apache.
 *
 * cPanel, after the files and vendor/ are in place:
 * 1. Restart PHP-FPM. opcache_reset() from the CLI does not clear FPM.
 * 2. Copy public/og/.cache/store.sqlite. Delete unfurl rows whose key contains
 *    hey.xyz (the old 404s). Leave stock rows alone:
 *    DELETE FROM entries WHERE bucket = 'unfurl' AND cache_key LIKE '%hey.xyz%';
 * 3. Live checks, cache-busting query if needed:
 *    https://hey.xyz/u/hey
 *    https://hey.xyz/posts/2ypt6example0000004
 *    https://hey.xyz/g/0x3583a213cc428a52567be1938fa6c023c6e14913
 *    TikTok, from this host, before changing timeouts again:
 *    curl -4 -o /dev/null -s -w 'connect:%{time_connect} total:%{time_total}\n' --connect-timeout 5 --max-time 8 https://www.tiktok.com/
 *    The live failure was connect 1.2s, so connect_timeout is 2 and the page
 *    budget is 3 (Embed truncates 2.5 to 2). Do not switch TikTok to oEmbed-first.
 * 4. NXDOMAIN was 0.25s on cPanel, so RES_OPTIONS was not added. Re-measure
 *    only if thisdomaindoesnotexist-hey12345.com exceeds 4s again.
 * 5. Rollback is the previous public/unfurl.php and public/og/unfurl.inc.php,
 *    without public/og/embedUnfurl.inc.php. Restart FPM again.
 *
 * composer.lock pins PHP platform 8.2.27 because this repo does not record
 * the pool version. If the pool is another 8.x, change config.platform.php,
 * regenerate the lock, and rsync vendor/ again before the first deploy.
 */

$_GET['url'] = $argv[1] ?? '';
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['REMOTE_ADDR'] = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

require dirname(__DIR__) . '/public/unfurl.php';
