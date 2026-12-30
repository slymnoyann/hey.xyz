<?php

declare(strict_types=1);

/**
 * CLI: fill a captured template with recorded Lens data and print the
 * `#_hey_root` HTML. Used by `captureServerViewTemplates.mjs --compare`.
 *
 * php script/renderServerView.php <locale> <route> <viewport> <fixture.json> <now>
 */

require __DIR__ . '/../public/og/serverViewFill.inc.php';

[, $locale, $route, $viewport, $fixturePath, $now] = $argv;
$dir = __DIR__ . '/../tmp/server-view/' . $locale;
$template = json_decode((string) file_get_contents("$dir/$route-$viewport.json"), true);
$intl = json_decode((string) file_get_contents("$dir/intl.json"), true);
$fixture = json_decode((string) file_get_contents($fixturePath), true);
$slugsFile = __DIR__ . '/../public/group-slugs.json';
$slugs = [];

if (is_file($slugsFile)) {
    foreach (json_decode((string) file_get_contents($slugsFile), true) ?: [] as $slug => $address) {
        $slugs[strtolower((string) $address)] ??= (string) $slug;
    }
}

$first = static function (string $operation) use ($fixture): ?array {
    foreach ($fixture as $call) {
        $requests = array_is_list($call['request']) ? $call['request'] : [$call['request']];
        $responses = array_is_list($call['response']) ? $call['response'] : [$call['response']];

        foreach ($requests as $index => $request) {
            if (($request['operationName'] ?? null) === $operation) {
                return $responses[$index]['data'] ?? null;
            }
        }
    }

    return null;
};

$labels = is_file("$dir/labels.json") ? json_decode((string) file_get_contents("$dir/labels.json"), true) : [];
$context = ['labels' => is_array($labels) ? $labels : [], 'titles' => $template['actionTitles'] ?? [], 'locale' => $locale, 'intl' => $intl, 'now' => intdiv((int) $now, 1000), 'slots' => (static function () use ($labels): HeySvSlots {
    $slots = new HeySvSlots();
    $slots->showMore = (string) ($labels['showMore'] ?? '');

    return $slots;
})(), 'earningsWei' => $first('AuthorPayoutTotalRest')['totalWei'] ?? null, 'slugs' => $slugs, 'tiers' => $first('PremiumTiersRpc')['tiers'] ?? []];
$catalogFile = "$dir/groups.json";
$context['catalog'] = is_file($catalogFile) ? json_decode((string) file_get_contents($catalogFile), true) : [];

if ($route === 'profile') {
    $account = $first('Account')['account'] ?? [];
    $stats = $first('AccountStats')['accountStats'] ?? [];
    $items = $first('PostsFeedLite')['posts']['items'] ?? [];
    $pinnedId = $first('PinnedPostRpc')['pinnedPostId'] ?? null;
    $pinnedPost = null;

    if (is_string($pinnedId) && $pinnedId !== '') {
        foreach ($fixture as $call) {
            $requests = array_is_list($call['request']) ? $call['request'] : [$call['request']];
            $responses = array_is_list($call['response']) ? $call['response'] : [$call['response']];

            foreach ($requests as $index => $request) {
                if (
                    ($request['operationName'] ?? null) === 'Post'
                    && (string) ($request['variables']['request']['post'] ?? '') === $pinnedId
                ) {
                    $pinnedPost = $responses[$index]['data']['post'] ?? null;
                    break 2;
                }
            }
        }
    }

    $items = heySvPrependPinned($items, is_array($pinnedPost) ? $pinnedPost : null);
    $context['counts'] = [
        'followers' => $stats['graphFollowStats']['followers'] ?? 0,
        'following' => $stats['graphFollowStats']['following'] ?? 0,
        'posts' => $stats['feedStats']['posts'] ?? 0,
    ];
    $page = ['account' => $account];
} else {
    $page = ['post' => $first('Post')['post'] ?? []];
    $items = $first('PostReferences')['postReferences']['items'] ?? [];
}

// Accounts the page shows beside its own data, by handle (who to follow).
$accountsByHandle = [];
$collect = static function (mixed $node) use (&$collect, &$accountsByHandle): void {
    if (!is_array($node)) {
        return;
    }

    if (($node['__typename'] ?? null) === 'Account' && isset($node['username']['localName'])) {
        $accountsByHandle[$node['username']['localName']] ??= $node;
    }

    foreach ($node as $value) {
        $collect($value);
    }
};
$collect($fixture);

foreach ($template['extras'] ?? [] as $key => $handle) {
    $page['?' . $key] = $accountsByHandle[$handle] ?? null;
}

$responses = [];

foreach ($fixture as $call) {
    foreach (array_is_list($call['response']) ? $call['response'] : [$call['response']] as $response) {
        $responses[] = $response['data'] ?? null;
    }
}

$index = heySvIndexPosts($responses);
$page = heySvMergePosts($page, $index);
$items = heySvMergePosts($items, $index);
$rows = '';
$missing = [];

foreach ($items as $item) {
    $key = heySvShapeKey($item);
    $row = $template['rows'][$key] ?? null;

    if ($row === null && isset($template['rowFiles'][$key])) {
        $rowFile = "$dir/rows/$route-$viewport/" . $template['rowFiles'][$key] . '.html';
        $row = is_file($rowFile) ? (string) file_get_contents($rowFile) : null;
    }

    if ($row === null) {
        $missing[] = $key;
        break;
    }

    $filled = heySvFill($row, $item, $context + ['feedRow' => !empty($template['feedRows'])]);

    if (!empty($item['__svPinned']) && is_array($template['pinned'] ?? null)) {
        $filled = heySvApplyPinned($filled, $template['pinned'], !empty($item['feed']['group']));
    }

    $rows .= $filled;
}

fwrite(STDERR, $missing ? 'no template: ' . implode(', ', $missing) . "\n" : '');
$pageTemplate = (string) $template['page'];

if ($route === 'profile') {
    $owner = strtolower((string) ($page['account']['owner'] ?? ''));
    $siblings = array_values(array_filter(
        $first('AccountsBulk')['accountsBulk'] ?? [],
        static fn (array $other): bool => strtolower((string) ($other['address'] ?? ''))
            !== strtolower((string) ($page['account']['address'] ?? ''))
    ));
    $addr = strtolower((string) ($page['account']['address'] ?? ''));
    $tier = (int) ($context['tiers'][$addr] ?? 0);
    $earningsWei = is_string($context['earningsWei'] ?? null) ? $context['earningsWei'] : null;
    $pageTemplate = heySvProfileOptionals($pageTemplate, $page['account'], $siblings, $tier, $earningsWei);
}

$html = str_replace('<!--hey:rows-->', $rows, heySvFill($pageTemplate, $page, $context));

foreach ($template['lists'] ?? [] as $at => $list) {
    $groups = $list['source'] ? ($first($list['source'])['groups']['items'] ?? []) : [];

    if ($list['source'] === 'FounderGroups') {
        $hiddenFile = __DIR__ . '/../tmp/server-view/hidden-groups.json';
        $groups = heySvFounderGroups(
            $groups,
            (string) ($page['account']['address'] ?? ''),
            is_file($hiddenFile) ? json_decode((string) file_get_contents($hiddenFile), true) : [],
            $context['catalog'],
            $locale
        );
    }
    $out = '';

    foreach ($groups as $group) {
        $out .= heySvFill($list['html'], ['group' => $group], $context);
    }

    $html = str_replace("<!--hey:list:$at-->", $out, $html);
}

$css = isset($template['css']) && is_string($template['css'])
    ? $template['css']
    : (isset($template['cssFile']) && is_file(__DIR__ . '/../tmp/server-view/' . $template['cssFile'])
        ? (string) file_get_contents(__DIR__ . '/../tmp/server-view/' . $template['cssFile'])
        : '');

echo '<style>' . str_replace('</', '<\\/', $css) . '</style>'
    . $html . $context['slots']->script($locale);
