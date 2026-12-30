<?php

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/publicSidebar.inc.php';
require_once __DIR__ . '/serverViewPage.inc.php';

$failures = 0;
$check = static function (string $label, bool $ok) use (&$failures): void {
    if (!$ok) {
        $failures++;
        fwrite(STDERR, "FAIL {$label}\n");
    }
};

// Lens answers "query exceeds the maximum of 10 top-level aliases" above this.
$check('no more than 10 communities per query', count(HEY_POPULAR_COMMUNITY_ADDRESSES) <= 10);

$row = static fn (string $path, string $name): string => '<li class="x"><div style="background-image:url(&quot;https://old.test/c&quot;)">'
    . '<a href="' . $path . '" aria-label="' . $name . '"><img src="https://old.test/i">'
    . '<span class="block truncate font-bold text-white">' . $name . '</span>'
    . '<span class="block truncate text-white/80 text-xs">555 members</span></a></div></li>';
$crypto = HEY_POPULAR_COMMUNITY_ADDRESSES[0];
$other = '0x' . str_repeat('1', 40);
$rows = heySvCommunityRows(
    $row(heyGroupPath($crypto), 'Kripto') . $row('/g/gone', 'Gone'),
    [
        ['address' => $other, 'cover' => '', 'icon' => 'https://new.test/o', 'members' => 1234, 'name' => 'A & B'],
        ['address' => $crypto, 'cover' => '', 'icon' => 'https://new.test/c', 'members' => null, 'name' => 'Crypto']
    ],
    ['decimal' => ',', 'group' => '.']
);
$check('no captured count is left', !str_contains($rows, '555'));
$check('live count in the reader\'s format', str_contains($rows, '1.234 members'));
$check('new community shows its own name and link', str_contains($rows, '>A &amp; B<') && str_contains($rows, 'href="' . heyGroupPath($other) . '"'));
$check('captured name stays translated', str_contains($rows, '>Kripto<') && !str_contains($rows, 'Gone'));
$check('order follows the list', strpos($rows, 'A &amp; B') < strpos($rows, 'Kripto'));

if ($failures > 0) {
    exit(1);
}

echo "public sidebar: OK\n";
