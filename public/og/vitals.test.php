<?php

declare(strict_types=1);

$dir = sys_get_temp_dir() . '/hey-vitals-' . bin2hex(random_bytes(6));
putenv('HEY_OG_CACHE_DIR=' . $dir);
require __DIR__ . '/vitals.inc.php';

$failures = 0;
$check = static function (string $label, bool $ok) use (&$failures): void {
    if (!$ok) {
        $failures++;
        fwrite(STDERR, "FAIL {$label}\n");
    }
};
$view = static fn (int $takeover, int $tap = 0): array => vitalsParse((string) json_encode([
    'device' => 'phone', 'lcp' => 2010, 'page' => 'home', 'takeover' => $takeover, 'tap' => $tap
]));

$check('rejects junk', vitalsParse('nope') === null);
$check('rejects unknown page', vitalsParse('{"page":"/u/x","device":"phone","lcp":1,"takeover":1,"tap":1}') === null);
$check('rejects long body', vitalsParse(str_repeat('a', 600)) === null);
$check('rejects huge times', vitalsParse('{"page":"home","device":"phone","lcp":999999,"takeover":1,"tap":1}') === null);

for ($i = 0; $i < 40; $i++) {
    vitalsRecord($view(3000, 90));
}

$check('too few views are not reported', vitalsReport()['pages'] === []);

for ($i = 0; $i < 40; $i++) {
    vitalsRecord($view($i < 20 ? 5000 : 0));
}

$home = vitalsReport()['pages']['home']['phone'];
$check('lcp bucket', $home['lcp'] === ['ok' => true, 'p75' => 2100]);
$check('takeover ranks leavers last', $home['takeover'] === ['ok' => false, 'p75' => 5000, 'leftBeforePercent' => 25]);
$check('views without a tap are not fast taps', !isset($home['tap']));

for ($i = 0; $i < 20; $i++) {
    vitalsRecord($view(0));
}

$check('null once over a quarter left', vitalsReport()['pages']['home']['phone']['takeover']['p75'] === null);
putenv('HEY_OG_CACHE_NOW=' . (time() + 90 * 86400));
$check('old days drop out', vitalsReport()['pages'] === []);

array_map('unlink', array_merge(glob($dir . '/*') ?: [], [$dir . '/.htaccess']));
@rmdir($dir);
echo $failures === 0 ? "vitals: OK\n" : "vitals: {$failures} failed\n";
exit($failures === 0 ? 0 : 1);
