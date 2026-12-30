<?php

declare(strict_types=1);

/**
 * Profile handles whose page answers 404 for every reader.
 *
 * Mirror of `hiddenProfileHandles` in `src/data/hiddenProfilePages.json`. The
 * site rewrites `/u/<handle>` to `og/profile.php`, so this list is what turns
 * the page into a real 404 for a request or a crawler; the SPA enforces the
 * same list for an in-app navigation, which never reaches PHP. Keep the two
 * identical — `src/helpers/hiddenProfilePages.test.ts` fails when they drift.
 */
const HEY_HIDDEN_PROFILE_HANDLES = ['example-hidden-profile'];

function isHeyHiddenProfileUsername(string $username): bool
{
    $normalized = strtolower(ltrim(trim($username), '@'));

    return $normalized !== ''
        && in_array($normalized, HEY_HIDDEN_PROFILE_HANDLES, true);
}
