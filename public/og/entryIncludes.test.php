<?php

declare(strict_types=1);

/**
 * Two entry pages once died with "Cannot redeclare": a plain `require` loaded a
 * helper that another include had already brought in. Unit tests load one helper
 * at a time and cannot see that, so this follows the includes of every file.
 */
$root = dirname(__DIR__);
$declares = static fn (string $file): bool => preg_match(
    '/^\s*(?:final\s+|abstract\s+)?(?:function\s+\w+\s*\(|class\s+\w+|const\s+\w+\s*=)/m',
    (string) file_get_contents($file)
) === 1;
$problems = [];
$checked = 0;
/** @var array<string, list<array{0:string,1:bool}>> $includes file => [target, once] */
$includes = [];

foreach ([...glob($root . '/*.php'), ...glob($root . '/og/*.php')] as $file) {
    if (str_ends_with($file, '.test.php')) {
        continue;
    }

    $includes[$file] = [];
    preg_match_all(
        '/\b(?:require|include)(_once)?\s*\(?\s*(__DIR__|dirname\(__DIR__\))\s*\.\s*\'([^\']+\.php)\'/',
        (string) file_get_contents($file),
        $matches,
        PREG_SET_ORDER
    );

    foreach ($matches as [, $once, $base, $path]) {
        $target = realpath(($base === '__DIR__' ? dirname($file) : dirname($file, 2)) . $path);
        $checked++;

        if ($target === false) {
            $problems[] = basename($file) . ' loads a missing file: ' . $path;
            continue;
        }

        $includes[$file][] = [$target, $once !== ''];
    }
}

foreach (array_keys($includes) as $entry) {
    $queue = [$entry];
    $seen = [$entry => true];
    $loads = [];

    while ($queue !== []) {
        $file = array_shift($queue);

        foreach ($includes[$file] ?? [] as [$target, $once]) {
            $loads[$target][$file] = $once;

            if (!isset($seen[$target])) {
                $seen[$target] = true;
                $queue[] = $target;
            }
        }
    }

    // The entry's very first include cannot have been loaded before it.
    $first = $includes[$entry][0][0] ?? null;

    foreach ($loads as $target => $from) {
        if ($target === $first) {
            $from[$entry] = true;
        }

        if (count($from) > 1 && in_array(false, $from, true) && $declares($target)) {
            $problems[] = basename($entry) . ': ' . basename($target) . ' is loaded by '
                . implode(' and ', array_map('basename', array_keys($from))) . '; use require_once';
        }
    }
}

if ($checked === 0) {
    $problems[] = 'no includes found: the pattern no longer matches';
}

if ($problems !== []) {
    fwrite(STDERR, implode("\n", $problems) . "\n");
    exit(1);
}

echo "entry includes: OK ({$checked} includes)\n";
