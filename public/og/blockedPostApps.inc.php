<?php

declare(strict_types=1);

/**
 * Lens apps whose posts answer 404 for every reader and crawler.
 *
 * Mirror of `blockedPostApps` in `src/data/blockedPostApps.json`. The site
 * rewrites `/posts/<slug>` to `og/post.php`, so this list is what turns such a
 * post into a real 404 with no image, title or JSON-LD for a crawler; the SPA
 * enforces the same list for an in-app navigation, which never reaches PHP.
 * Keep the two identical — `src/helpers/blockedPostApps.test.ts` fails when
 * they drift.
 *
 * 0x840F…37C7 is "Gallery Publisher": a bot farm posting images under hey.xyz.
 */
const HEY_BLOCKED_POST_APPS = ['0x840f9759d25ca59b025d95e43ed0aafccb1137c7'];

function isHeyBlockedPostApp(mixed $address): bool
{
    if (!is_string($address)) {
        return false;
    }

    $normalized = strtolower(trim($address));

    return $normalized !== '' && in_array($normalized, HEY_BLOCKED_POST_APPS, true);
}

/**
 * True when the post, or the post a repost points at, was published by a
 * blocked app. Expects the `app { address }` selection on both.
 *
 * @param array<string, mixed>|null $post
 */
function heyPostIsFromBlockedApp(?array $post): bool
{
    if ($post === null) {
        return false;
    }

    if (isHeyBlockedPostApp($post['app']['address'] ?? null)) {
        return true;
    }

    $repostOf = is_array($post['repostOf'] ?? null) ? $post['repostOf'] : null;

    return $repostOf !== null && isHeyBlockedPostApp($repostOf['app']['address'] ?? null);
}
