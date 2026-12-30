<?php

declare(strict_types=1);

$cacheDir = sys_get_temp_dir() . '/hey-og-enrich-' . getmypid();
putenv('HEY_OG_CACHE_DIR=' . $cacheDir);

require __DIR__ . '/bootstrap.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$browserUa =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36';
$googlebotUa =
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
$inspectionUa =
    'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)';
$googleOtherUa =
    'Mozilla/5.0 (compatible; GoogleOther)';
$bingbotUa =
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';
$twitterUa = 'Twitterbot/1.0';
$slackUa = 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)';
$discordUa = 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)';

$assert(!function_exists('shouldFetchOgEnrichment'), 'search bots no longer skip enrichment');
$assert(!isSearchCrawler(''), 'empty UA is not a search crawler');
$assert(!isSearchCrawler($browserUa), 'browser is not a search crawler');
$assert(isSearchCrawler($googlebotUa), 'Googlebot is a search crawler');
$assert(isSearchCrawler($inspectionUa), 'Google-InspectionTool is a search crawler');
$assert(isSearchCrawler($googleOtherUa), 'GoogleOther is a search crawler');
$assert(isSearchCrawler($bingbotUa), 'Bingbot is a search crawler');
$assert(!isSearchCrawler($twitterUa), 'Twitterbot still gets the rich document');
$assert(!isSearchCrawler($slackUa), 'Slackbot still gets the rich document');
$assert(!isSearchCrawler($discordUa), 'Discordbot still gets the rich document');

foreach (['post.php', 'profile.php', 'home.php', 'group.php'] as $script) {
    $source = (string) file_get_contents(__DIR__ . '/' . $script);
    $assert(
        !str_contains($source, 'shouldFetchOgEnrichment'),
        $script . ' does not keep a thin bot path'
    );
}

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

echo "ok\n";
exit(0);
