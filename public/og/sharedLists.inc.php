<?php

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/publicSidebar.inc.php';

/**
 * The lists every visitor needs and that are the same for everyone: active
 * premium members, accounts kept out of suggestions and boards, and the
 * all-time view totals. Each browser used to read them from Postgres itself,
 * about a fifth of all database requests; now this file reads them once per TTL.
 */
const HEY_SHARED_LISTS_TTL_SECONDS = 300;
const HEY_SHARED_LISTS_PAGE_SIZE = 1000;
const HEY_SHARED_LISTS_MAX_PAGES = 10;
const HEY_SHARED_LISTS_TIMEOUT_SECONDS = 4;
/**
 * Excluded accounts travel as the tail of their address, without the name:
 * enough to match an author, a tenth of the size of the full rows.
 */
const HEY_SHARED_LISTS_KEY_LENGTH = 12;

/** Every row of a public table, or null when any page fails. */
function heySharedListsReadAll(string $table, string $query): ?array
{
    $url = rtrim(heyPublicEnv('VITE_SUPABASE_URL'), '/');
    $key = heyPublicEnv('VITE_SUPABASE_ANON_KEY');

    if ($url === '' || $key === '') {
        return null;
    }

    $rows = [];

    for ($page = 0; $page < HEY_SHARED_LISTS_MAX_PAGES; $page++) {
        $offset = $page * HEY_SHARED_LISTS_PAGE_SIZE;
        $body = heyPublicSidebarHttp(
            $url . '/rest/v1/' . $table . '?' . $query
                . '&limit=' . HEY_SHARED_LISTS_PAGE_SIZE . '&offset=' . $offset,
            'GET',
            ['Accept: application/json', 'apikey: ' . $key, 'Authorization: Bearer ' . $key],
            null,
            HEY_SHARED_LISTS_TIMEOUT_SECONDS
        );
        $decoded = $body === null ? null : json_decode($body, true);

        if (!is_array($decoded) || !array_is_list($decoded)) {
            return null;
        }

        $rows = [...$rows, ...$decoded];

        if (count($decoded) < HEY_SHARED_LISTS_PAGE_SIZE) {
            return $rows;
        }
    }

    // More rows than the walk covers: a cut list would hide members.
    return null;
}

/**
 * @param list<array<string, mixed>> $rows
 * @return list<array{0:string,1:int,2:int}> address, tier, expiry (unix seconds)
 */
function heySharedListsMembers(array $rows): array
{
    $members = [];

    foreach ($rows as $row) {
        $address = heyOgCacheNormalizeAddress((string) ($row['address'] ?? ''));
        $tier = (int) ($row['tier'] ?? 0);

        if ($address !== null && $tier > 0) {
            $members[] = [$address, $tier, (int) ($row['expiry_unix'] ?? 0)];
        }
    }

    return $members;
}

/**
 * @param list<array<string, mixed>> $rows
 * @return array{all:list<string>,some:array<string,string>} `some` maps a key
 *   to the scopes it is excluded from: c(onnect), h(p), r(ewards)
 */
function heySharedListsExcluded(array $rows): array
{
    $all = [];
    $some = [];

    foreach ($rows as $row) {
        $address = heyOgCacheNormalizeAddress((string) ($row['address'] ?? ''));

        if ($address === null) {
            continue;
        }

        $key = substr($address, -HEY_SHARED_LISTS_KEY_LENGTH);
        $scopes = (($row['exclude_connect'] ?? true) ? 'c' : '')
            . (($row['exclude_hp'] ?? true) ? 'h' : '')
            . (($row['exclude_rewards'] ?? true) ? 'r' : '');

        if ($scopes === 'chr') {
            $all[] = $key;
        } elseif ($scopes !== '') {
            $some[$key] = $scopes;
        }
    }

    return ['all' => $all, 'some' => $some];
}

/** @return array{status:string, value?:array<string, mixed>} */
function heySharedListsBuild(): array
{
    $members = heySharedListsReadAll(
        'premium_members',
        'select=address,tier,expiry_unix&is_active=eq.true&tier=gte.1'
            . '&order=tier.desc,synced_at.desc,address.asc'
    );
    $excluded = $members === null ? null : heySharedListsReadAll(
        'leaderboard_excluded_accounts',
        'select=address,exclude_connect,exclude_hp,exclude_rewards&order=address.asc'
    );

    // No members at all is a failed sync, not the truth: keep the last answer.
    if ($members === null || $members === [] || $excluded === null) {
        return ['status' => 'error'];
    }

    $excludedLists = heySharedListsExcluded($excluded);

    return [
        'status' => 'found',
        'value' => [
            'excluded' => ['all' => $excludedLists['all'], 'some' => (object) $excludedLists['some']],
            'members' => heySharedListsMembers($members),
            'views' => heyPublicSidebarFetchStats()
        ]
    ];
}

function heySharedLists(): ?array
{
    $value = heyOgCacheRemember(
        'shared_lists',
        'v1',
        HEY_SHARED_LISTS_TTL_SECONDS,
        static fn (): array => heySharedListsBuild()
    );

    return is_array($value) ? $value : null;
}
