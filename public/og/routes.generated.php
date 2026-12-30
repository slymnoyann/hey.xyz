<?php

declare(strict_types=1);

/**
 * Generated from src/routes.tsx by script/generateSpaRoutes.mjs.
 * Do not edit by hand.
 */

function heySpaRoutePatterns(): array
{
    return [
        '#^/embed/posts/[A-Za-z0-9]+$#',
        '#^/$#',
        '#^/explore$#',
        '#^/search$#',
        '#^/groups$#',
        '#^/my-community$#',
        '#^/community$#',
        '#^/bookmarks$#',
        '#^/connect$#',
        '#^/wallet$#',
        '#^/bridge$#',
        '#^/bridge/[a-z0-9-]+$#',
        '#^/stock/[A-Za-z0-9.]+$#',
        '#^/stock$#',
        '#^/topic/[^/]+$#',
        '#^/messages$#',
        '#^/messages/0x[a-fA-F0-9]{40}$#',
        '#^/notifications$#',
        '#^/account/0x[a-fA-F0-9]{40}$#',
        '#^/account/0x[a-fA-F0-9]{40}/followers$#',
        '#^/account/0x[a-fA-F0-9]{40}/following$#',
        '#^/u/[^/]+$#',
        '#^/u/[^/]+/followers$#',
        '#^/u/[^/]+/following$#',
        '#^/g/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})$#',
        '#^/g/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})/members$#',
        '#^/g/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})/managers$#',
        '#^/g/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})/settings$#',
        '#^/g/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})/settings/personalize$#',
        '#^/g/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})/settings/monetize$#',
        '#^/g/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})/settings/rules$#',
        '#^/posts/[A-Za-z0-9]+$#',
        '#^/posts/[A-Za-z0-9]+/quotes$#',
        '#^/settings$#',
        '#^/settings/personalize$#',
        '#^/settings/monetize$#',
        '#^/settings/blocked$#',
        '#^/settings/muted-words$#',
        '#^/settings/developer$#',
        '#^/settings/language$#',
        '#^/settings/notifications$#',
        '#^/settings/referral$#',
        '#^/settings/manager$#',
        '#^/settings/sessions$#',
        '#^/settings/username$#',
        '#^/support$#',
        '#^/how-it-works$#',
        '#^/developer$#',
        '#^/Developer$#',
        '#^/social-payment$#',
        '#^/referral$#',
        '#^/social-payment/leaderboard$#',
        '#^/leaderboard$#',
        '#^/user-rewards$#',
        '#^/premium$#',
        '#^/analytics$#',
        '#^/lens-wrapped$#',
        '#^/lens-wrapped/[^/]+$#',
        '#^/terms$#',
        '#^/privacy$#',
        '#^/guidelines$#',
        '#^/embed$#',
        '#^/bot$#',
        '#^/copyright$#'
    ];
}

function heySpaRouteMatches(string $path): bool
{
    $path = $path === '/' ? '/' : rtrim($path, '/');

    foreach (heySpaRoutePatterns() as $pattern) {
        if (preg_match($pattern, $path) === 1) {
            return true;
        }
    }

    return false;
}
