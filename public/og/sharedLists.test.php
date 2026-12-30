<?php

declare(strict_types=1);

$dir = sys_get_temp_dir() . '/hey-shared-lists-' . bin2hex(random_bytes(6));
putenv('HEY_OG_CACHE_DIR=' . $dir);
require_once __DIR__ . '/sharedLists.inc.php';

$failures = 0;
$check = static function (string $label, bool $ok) use (&$failures): void {
    if (!$ok) {
        $failures++;
        fwrite(STDERR, "FAIL {$label}\n");
    }
};
$address = static fn (string $digit): string => '0x' . str_repeat($digit, 40);

$check('members keep order, lower case and drop junk', heySharedListsMembers([
    ['address' => strtoupper($address('a')), 'expiry_unix' => 9, 'tier' => 3],
    ['address' => '0X' . str_repeat('A', 40), 'expiry_unix' => 9, 'tier' => 0],
    ['address' => 'nope', 'expiry_unix' => 9, 'tier' => 1],
    ['address' => $address('b'), 'expiry_unix' => '7', 'tier' => '1']
]) === [[$address('a'), 3, 9], [$address('b'), 1, 7]]);

$excluded = heySharedListsExcluded([
    ['address' => $address('c'), 'exclude_connect' => true, 'exclude_hp' => true, 'exclude_rewards' => true],
    ['address' => $address('d'), 'exclude_connect' => false, 'exclude_hp' => false, 'exclude_rewards' => true],
    ['address' => $address('e'), 'exclude_connect' => false, 'exclude_hp' => false, 'exclude_rewards' => false],
    ['address' => $address('f')]
]);
$check('fully excluded', $excluded['all'] === [str_repeat('c', 12), str_repeat('f', 12)]);
$check('partly excluded', $excluded['some'] === [str_repeat('d', 12) => 'r']);

if ($failures > 0) {
    exit(1);
}

echo "shared lists: OK\n";
